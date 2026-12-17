import type { WallPaint, WallPoint, WallSelection } from '../types'

/** Fills the missing paint fields of a wall from the project paint settings. */
export function resolveWallPaint(wall: WallSelection, fallback: WallPaint): WallPaint {
  return {
    // null colour means "no own colour yet", so it takes the fallback colour.
    colorId: wall.colorId ?? fallback.colorId,
    patternId: wall.patternId !== undefined ? wall.patternId : fallback.patternId,
    blendMode: wall.blendMode ?? fallback.blendMode,
    opacity: wall.opacity ?? fallback.opacity,
    patternOpacity: wall.patternOpacity ?? fallback.patternOpacity,
    finish: wall.finish ?? fallback.finish,
  }
}

function pointInPolygon(points: WallPoint[], x: number, y: number): boolean {
  let inside = false
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const a = points[i]
    const b = points[j]
    if (!a || !b) continue
    const crosses = a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x
    if (crosses) inside = !inside
  }
  return inside
}

function distanceToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax
  const dy = by - ay
  const lengthSquared = dx * dx + dy * dy
  if (lengthSquared === 0) return Math.hypot(px - ax, py - ay)
  const t = Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / lengthSquared))
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy))
}

/**
 * Finds the topmost wall under a point. `x` and `y` are normalised to the image.
 * Walls are checked from the last drawn to the first, like layers on a canvas.
 */
export function findWallAt(
  walls: WallSelection[],
  x: number,
  y: number,
  width: number,
  height: number,
): number | null {
  const px = x * width
  const py = y * height
  for (let index = walls.length - 1; index >= 0; index -= 1) {
    const wall = walls[index]
    if (!wall) continue
    if (wall.tool === 'polygon') {
      if (pointInPolygon(wall.points, x, y)) return index
      continue
    }
    // Brush hits use half the stroke width plus a small tolerance for easy picking.
    const radius = ((wall.brushSize ?? 0.035) * width) / 2 + 4
    for (let i = 1; i < wall.points.length; i += 1) {
      const a = wall.points[i - 1]
      const b = wall.points[i]
      if (!a || !b) continue
      if (distanceToSegment(px, py, a.x * width, a.y * height, b.x * width, b.y * height) <= radius) {
        return index
      }
    }
  }
  return null
}
