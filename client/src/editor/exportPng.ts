import type { BlendMode, ColorFinish, WallPaint, WallSelection } from '../types'
import { FINISH_HIGHLIGHT, patternScaleFor } from './finish'
import { resolveWallPaint } from './paint'

export interface ExportOptions {
  imageUrl: string
  width: number
  height: number
  walls: WallSelection[]
  /** Project paint settings, used for walls without their own paint. */
  defaults: WallPaint
  /** Hex colour shown when the paint colour id cannot be resolved. */
  fallbackColour: string
  colours: Record<string, string>
  patternUrls: Record<string, string>
  fileName: string
}

interface ResolvedPaint {
  colour: string
  pattern: HTMLImageElement | null
  blendMode: BlendMode
  opacity: number
  patternOpacity: number
  finish: ColorFinish
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new window.Image()
    image.crossOrigin = 'anonymous'
    image.addEventListener('load', () => resolve(image))
    image.addEventListener('error', () => reject(new Error('Could not load the image for export')))
    image.src = url
  })
}

function tracePath(ctx: CanvasRenderingContext2D, wall: WallSelection, width: number, height: number) {
  const [first, ...rest] = wall.points
  if (!first) return
  ctx.beginPath()
  ctx.moveTo(first.x * width, first.y * height)
  for (const point of rest) ctx.lineTo(point.x * width, point.y * height)
  if (wall.tool === 'polygon') ctx.closePath()
}

function applyStyle(
  ctx: CanvasRenderingContext2D,
  wall: WallSelection,
  width: number,
  style: string | CanvasPattern | CanvasGradient,
) {
  if (wall.tool === 'brush') {
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.lineWidth = Math.max(1, (wall.brushSize ?? 0.035) * width)
    ctx.strokeStyle = style
    ctx.stroke()
  } else {
    ctx.fillStyle = style
    ctx.fill()
  }
}

/** Paints one wall the same way the editor canvas does, at the photo's full size. */
function drawWall(
  ctx: CanvasRenderingContext2D,
  wall: WallSelection,
  width: number,
  height: number,
  paint: ResolvedPaint,
) {
  if (paint.pattern && paint.patternOpacity > 0) {
    ctx.save()
    ctx.globalAlpha = paint.opacity * paint.patternOpacity
    const tile = ctx.createPattern(paint.pattern, 'repeat')
    if (tile) {
      tile.setTransform(new DOMMatrix().scale(patternScaleFor(width)))
      tracePath(ctx, wall, width, height)
      applyStyle(ctx, wall, width, tile)
    }
    ctx.restore()
  }

  ctx.save()
  ctx.globalAlpha = paint.opacity
  ctx.globalCompositeOperation = paint.blendMode
  tracePath(ctx, wall, width, height)
  applyStyle(ctx, wall, width, paint.colour)
  ctx.restore()

  if (paint.finish === 'matte') return
  const highlight = FINISH_HIGHLIGHT[paint.finish]
  const gradient = ctx.createLinearGradient(0, 0, width, height)
  for (let index = 0; index < highlight.stops.length; index += 2) {
    const offset = highlight.stops[index]
    const colour = highlight.stops[index + 1]
    if (typeof offset === 'number' && typeof colour === 'string') gradient.addColorStop(offset, colour)
  }

  ctx.save()
  ctx.globalAlpha = highlight.alpha
  ctx.globalCompositeOperation = highlight.composite
  tracePath(ctx, wall, width, height)
  applyStyle(ctx, wall, width, gradient)
  ctx.restore()
}

/** Renders the current room at full photo resolution and downloads it as a PNG file. */
export async function exportProjectPng(options: ExportOptions): Promise<void> {
  const wallPaints = options.walls.map((wall) => resolveWallPaint(wall, options.defaults))
  const patternUrlFor = (paint: WallPaint): string | null =>
    paint.patternId ? options.patternUrls[paint.patternId] ?? null : null

  const photo = await loadImage(options.imageUrl)
  const urls = [...new Set(wallPaints.map(patternUrlFor).filter((url): url is string => Boolean(url)))]
  const patternImages = new Map<string, HTMLImageElement>()
  await Promise.all(
    urls.map(async (url) => {
      patternImages.set(url, await loadImage(url))
    }),
  )

  const canvas = document.createElement('canvas')
  canvas.width = options.width
  canvas.height = options.height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('This browser cannot export the image')

  ctx.drawImage(photo, 0, 0, options.width, options.height)
  options.walls.forEach((wall, index) => {
    const paint = wallPaints[index]
    if (!paint) return
    const patternUrl = patternUrlFor(paint)
    const resolved: ResolvedPaint = {
      colour: (paint.colorId && options.colours[paint.colorId]) || options.fallbackColour,
      pattern: patternUrl ? patternImages.get(patternUrl) ?? null : null,
      blendMode: paint.blendMode,
      opacity: paint.opacity,
      patternOpacity: paint.patternOpacity,
      finish: paint.finish,
    }
    drawWall(ctx, wall, options.width, options.height, resolved)
  })

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('Could not create the PNG file')

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = options.fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
