import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import type Konva from 'konva'
import { Circle, Group, Image as KonvaImage, Layer, Line, Stage } from 'react-konva'
import type { EditorTool, WallPaint, WallPoint, WallSelection } from '../types'
import { FINISH_HIGHLIGHT, patternScaleFor } from './finish'
import { findWallAt, resolveWallPaint } from './paint'

interface WallCanvasProps {
  imageUrl: string
  imageWidth: number
  imageHeight: number
  walls: WallSelection[]
  tool: EditorTool
  brushSize: number
  /** Paint for new shapes and for walls that have no own paint yet. */
  paint: WallPaint
  colours: Record<string, string>
  patternUrls: Record<string, string>
  selectedIndex: number | null
  compare: boolean
  comparePosition: number
  onComparePositionChange: (position: number) => void
  onSelect: (index: number | null) => void
  onCommit: (wall: WallSelection) => void
}

interface StageSize {
  width: number
  height: number
}

function useLoadedImage(url: string | null): HTMLImageElement | null {
  const [image, setImage] = useState<HTMLImageElement | null>(null)

  useEffect(() => {
    if (!url) {
      setImage(null)
      return
    }
    const element = new window.Image()
    element.crossOrigin = 'anonymous'
    const onLoad = () => setImage(element)
    const onError = () => setImage(null)
    element.addEventListener('load', onLoad)
    element.addEventListener('error', onError)
    element.src = url
    return () => {
      element.removeEventListener('load', onLoad)
      element.removeEventListener('error', onError)
    }
  }, [url])

  return image
}

/** Fits the photo in the page: full width, but never taller than the viewport allows. */
function useStageSize(aspect: number): { containerRef: React.RefObject<HTMLDivElement | null> } & StageSize {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [size, setSize] = useState<StageSize>({ width: 0, height: 0 })

  useEffect(() => {
    const element = containerRef.current
    if (!element || aspect <= 0) return

    const update = () => {
      const available = element.clientWidth
      const maxHeight = Math.max(320, window.innerHeight - 260)
      let width = Math.min(available, 1200)
      let height = width / aspect
      if (height > maxHeight) {
        height = maxHeight
        width = height * aspect
      }
      setSize({ width: Math.round(width), height: Math.round(height) })
    }

    update()
    const observer = new ResizeObserver(update)
    observer.observe(element)
    window.addEventListener('resize', update)

    return () => {
      observer.disconnect()
      window.removeEventListener('resize', update)
    }
  }, [aspect])

  return { containerRef, ...size }
}

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value))

interface WallShapeProps {
  wall: WallSelection
  fallback: WallPaint
  fallbackColour: string
  colours: Record<string, string>
  patternUrls: Record<string, string>
  width: number
  height: number
  isDraft?: boolean
  selected?: boolean
}

/** One wall with its own paint: pattern tile → colour → finish highlight. */
function WallShape({
  wall,
  fallback,
  fallbackColour,
  colours,
  patternUrls,
  width,
  height,
  isDraft = false,
  selected = false,
}: WallShapeProps) {
  const paint = isDraft ? fallback : resolveWallPaint(wall, fallback)
  const colour = (paint.colorId && colours[paint.colorId]) || fallbackColour
  const patternUrl = paint.patternId ? patternUrls[paint.patternId] ?? null : null
  const patternImage = useLoadedImage(patternUrl)

  if (width === 0 || height === 0) return null

  const patternScale = patternScaleFor(width)
  const highlight = paint.finish === 'matte' ? null : FINISH_HIGHLIGHT[paint.finish]
  const pixels = wall.points.flatMap((point) => [point.x * width, point.y * height])
  const isBrush = wall.tool === 'brush'
  const alpha = paint.opacity * (isDraft ? 0.55 : 1)
  const strokeWidth = (wall.brushSize ?? 0.035) * width
  const shapes: ReactNode[] = []

  // Pattern goes down first so the paint colour tints it, like printed wallpaper.
  if (patternImage && paint.patternOpacity > 0) {
    shapes.push(
      isBrush ? (
        <Line
          key="pattern"
          points={pixels}
          strokeWidth={strokeWidth}
          strokePatternImage={patternImage}
          lineCap="round"
          lineJoin="round"
          opacity={alpha * paint.patternOpacity}
          listening={false}
        />
      ) : (
        <Line
          key="pattern"
          points={pixels}
          closed={!isDraft}
          fillPatternImage={patternImage}
          fillPatternRepeat="repeat"
          fillPatternScaleX={patternScale}
          fillPatternScaleY={patternScale}
          opacity={alpha * paint.patternOpacity}
          dash={isDraft ? [8, 6] : undefined}
          listening={false}
        />
      ),
    )
  }

  shapes.push(
    isBrush ? (
      <Line
        key="colour"
        points={pixels}
        stroke={colour}
        strokeWidth={strokeWidth}
        lineCap="round"
        lineJoin="round"
        opacity={alpha}
        globalCompositeOperation={paint.blendMode}
        listening={false}
      />
    ) : (
      <Line
        key="colour"
        points={pixels}
        closed={!isDraft}
        fill={colour}
        stroke={colour}
        strokeWidth={isDraft ? 2 : 1}
        dash={isDraft ? [8, 6] : undefined}
        opacity={alpha}
        globalCompositeOperation={paint.blendMode}
        listening={false}
      />
    ),
  )

  if (highlight) {
    shapes.push(
      isBrush ? (
        <Line
          key="finish"
          points={pixels}
          strokeWidth={strokeWidth}
          strokeLinearGradientStartPoint={{ x: 0, y: 0 }}
          strokeLinearGradientEndPoint={{ x: width, y: height }}
          strokeLinearGradientColorStops={highlight.stops}
          lineCap="round"
          lineJoin="round"
          opacity={highlight.alpha * (isDraft ? 0.55 : 1)}
          globalCompositeOperation={highlight.composite}
          listening={false}
        />
      ) : (
        <Line
          key="finish"
          points={pixels}
          closed={!isDraft}
          fillLinearGradientStartPoint={{ x: 0, y: 0 }}
          fillLinearGradientEndPoint={{ x: width, y: height }}
          fillLinearGradientColorStops={highlight.stops}
          opacity={highlight.alpha * (isDraft ? 0.55 : 1)}
          globalCompositeOperation={highlight.composite}
          listening={false}
        />
      ),
    )
  }

  if (selected && !isDraft) {
    // Double outline (dark under light) stays visible on any wall colour.
    shapes.push(
      <Line
        key="selected-dark"
        points={pixels}
        closed={!isBrush}
        stroke="#111827"
        strokeWidth={5}
        lineCap="round"
        lineJoin="round"
        dash={[10, 7]}
        opacity={0.85}
        listening={false}
      />,
      <Line
        key="selected-light"
        points={pixels}
        closed={!isBrush}
        stroke="#ffffff"
        strokeWidth={2.5}
        lineCap="round"
        lineJoin="round"
        dash={[10, 7]}
        listening={false}
      />,
    )
  }

  return <>{shapes}</>
}

export default function WallCanvas({
  imageUrl,
  imageWidth,
  imageHeight,
  walls,
  tool,
  brushSize,
  paint,
  colours,
  patternUrls,
  selectedIndex,
  compare,
  comparePosition,
  onComparePositionChange,
  onSelect,
  onCommit,
}: WallCanvasProps) {
  const aspect = imageWidth > 0 && imageHeight > 0 ? imageWidth / imageHeight : 4 / 3
  const { containerRef, width, height } = useStageSize(aspect)
  const image = useLoadedImage(imageUrl)

  const stageRef = useRef<Konva.Stage | null>(null)
  const draftRef = useRef<WallSelection | null>(null)
  const drawingRef = useRef(false)
  const [draft, setDraft] = useState<WallSelection | null>(null)
  const [cursor, setCursor] = useState<WallPoint | null>(null)

  const tint = (paint.colorId && colours[paint.colorId]) || '#2563eb'

  const setDraftState = useCallback((next: WallSelection | null) => {
    draftRef.current = next
    setDraft(next)
  }, [])

  // Switching tool must not leave half drawn wall behind.
  useEffect(() => {
    drawingRef.current = false
    setCursor(null)
    setDraftState(null)
  }, [tool, setDraftState])

  const pointer = useCallback((): WallPoint | null => {
    const position = stageRef.current?.getPointerPosition()
    if (!position || width === 0 || height === 0) return null
    return { x: clamp01(position.x / width), y: clamp01(position.y / height) }
  }, [width, height])

  const toPixels = useCallback(
    (points: WallPoint[]): number[] => points.flatMap((point) => [point.x * width, point.y * height]),
    [width, height],
  )

  const closePolygon = useCallback(() => {
    const current = draftRef.current
    if (current && current.tool === 'polygon' && current.points.length >= 3) {
      onCommit(current)
    }
    setDraftState(null)
  }, [onCommit, setDraftState])

  // Enter closes the shape, Escape drops it. Typing in a field must not trigger either.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
      if (event.key === 'Enter') closePolygon()
      if (event.key === 'Escape') {
        setDraftState(null)
        if (tool === 'select') onSelect(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [closePolygon, setDraftState, tool, onSelect])

  const handleDown = () => {
    if (compare) return
    const point = pointer()
    if (!point) return

    if (tool === 'select') {
      onSelect(findWallAt(walls, point.x, point.y, width, height))
      return
    }

    if (tool === 'brush') {
      drawingRef.current = true
      setDraftState({ tool: 'brush', points: [point], brushSize })
      return
    }

    const current = draftRef.current
    if (!current) {
      setDraftState({ tool: 'polygon', points: [point] })
      return
    }

    const first = current.points[0]
    if (first && current.points.length >= 3) {
      const dx = (first.x - point.x) * width
      const dy = (first.y - point.y) * height
      // Clicking near the first corner is the natural way to close a polygon.
      if (Math.hypot(dx, dy) < 14) {
        closePolygon()
        return
      }
    }

    setDraftState({ ...current, points: [...current.points, point] })
  }

  const handleMove = () => {
    if (compare) return
    const point = pointer()
    if (!point) return

    if (tool === 'polygon') {
      setCursor(point)
      return
    }

    if (tool === 'select' || !drawingRef.current) return
    const current = draftRef.current
    const last = current?.points[current.points.length - 1]
    if (!current || !last) return

    // Small gap threshold keeps brush strokes light enough to store and redraw.
    if (Math.hypot((last.x - point.x) * width, (last.y - point.y) * height) < 3) return
    setDraftState({ ...current, points: [...current.points, point] })
  }

  const handleUp = () => {
    if (compare || tool !== 'brush' || !drawingRef.current) return
    drawingRef.current = false
    const current = draftRef.current
    if (current && current.points.length > 1) onCommit(current)
    setDraftState(null)
  }

  const polygonDraft = draft?.tool === 'polygon' ? draft : null
  const clipWidth = compare ? width - comparePosition * width : undefined

  const startCompareDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const target = event.currentTarget
    target.setPointerCapture(event.pointerId)

    const update = (clientX: number) => {
      const rect = target.getBoundingClientRect()
      if (rect.width === 0) return
      onComparePositionChange(clamp01((clientX - rect.left) / rect.width))
    }

    update(event.clientX)
    const onMove = (moveEvent: PointerEvent) => update(moveEvent.clientX)
    const stop = () => {
      target.removeEventListener('pointermove', onMove)
      target.removeEventListener('pointerup', stop)
      target.removeEventListener('pointercancel', stop)
    }
    target.addEventListener('pointermove', onMove)
    target.addEventListener('pointerup', stop)
    target.addEventListener('pointercancel', stop)
  }

  const stageCursor = compare
    ? 'cursor-ew-resize'
    : tool === 'polygon'
      ? 'cursor-crosshair'
      : tool === 'brush'
        ? 'cursor-copy'
        : 'cursor-pointer'

  return (
    <div>
      <div
        ref={containerRef}
        className="flex w-full justify-center overflow-hidden rounded-2xl border border-stone-200 bg-stone-100"
      >
        <div className="relative" style={{ width: width || undefined, height: height || undefined }}>
          <Stage
            ref={stageRef}
            width={width}
            height={height}
            className={stageCursor}
            onMouseDown={handleDown}
            onMouseMove={handleMove}
            onMouseUp={handleUp}
            onMouseLeave={handleUp}
            onTouchStart={handleDown}
            onTouchMove={handleMove}
            onTouchEnd={handleUp}
            onContextMenu={(event) => {
              event.evt.preventDefault()
              setDraftState(null)
            }}
          >
            {/* Photo and paint share one layer: multiply and overlay blend with what is under them. */}
            <Layer>
              {image && <KonvaImage image={image} width={width} height={height} listening={false} />}

              <Group
                listening={false}
                clipX={compare ? comparePosition * width : undefined}
                clipY={compare ? 0 : undefined}
                clipWidth={clipWidth}
                clipHeight={compare ? height : undefined}
              >
                {walls.map((wall, index) => (
                  <WallShape
                    key={`wall-${index}`}
                    wall={wall}
                    fallback={paint}
                    fallbackColour={tint}
                    colours={colours}
                    patternUrls={patternUrls}
                    width={width}
                    height={height}
                    selected={index === selectedIndex}
                  />
                ))}
                {draft && (
                  <WallShape
                    wall={draft}
                    fallback={paint}
                    fallbackColour={tint}
                    colours={colours}
                    patternUrls={patternUrls}
                    width={width}
                    height={height}
                    isDraft
                  />
                )}
              </Group>
            </Layer>

            <Layer listening={false}>
              {polygonDraft && cursor && !compare && (
                <Line
                  points={[...toPixels(polygonDraft.points), cursor.x * width, cursor.y * height]}
                  stroke={tint}
                  strokeWidth={2}
                  dash={[6, 6]}
                  listening={false}
                />
              )}

              {polygonDraft?.points.map((point, index) => (
                <Circle
                  key={`vertex-${index}`}
                  x={point.x * width}
                  y={point.y * height}
                  radius={5}
                  fill={index === 0 ? '#111827' : '#ffffff'}
                  stroke={tint}
                  strokeWidth={2}
                  listening={false}
                />
              ))}
            </Layer>
          </Stage>

          {compare && width > 0 && (
            <div
              className="absolute inset-0 touch-none select-none"
              onPointerDown={startCompareDrag}
              role="slider"
              aria-label="Before and after divider"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(comparePosition * 100)}
              tabIndex={0}
              onKeyDown={(event) => {
                if (event.key === 'ArrowLeft') onComparePositionChange(clamp01(comparePosition - 0.05))
                if (event.key === 'ArrowRight') onComparePositionChange(clamp01(comparePosition + 0.05))
              }}
            >
              <span className="absolute left-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white">
                Before
              </span>
              <span className="absolute right-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white">
                After
              </span>
              <div
                className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.3)]"
                style={{ left: `${comparePosition * 100}%` }}
              />
              <div
                className="pointer-events-none absolute top-1/2 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-xs font-bold text-stone-700 shadow-md ring-1 ring-black/15"
                style={{ left: `${comparePosition * 100}%` }}
              >
                ◂▸
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-stone-600">
        {compare ? (
          <span>Drag the divider, or use the arrow keys, to compare the original room with the painted one.</span>
        ) : tool === 'select' ? (
          <span>Click a wall to select it. Colour, pattern, blend, opacity and finish then change only that wall.</span>
        ) : tool === 'brush' ? (
          <span>Drag on the photo to paint over a wall. Use Undo to remove a stroke.</span>
        ) : (
          <>
            <span>Click each corner of the wall. Click the first corner or press Enter to close it.</span>
            <button
              type="button"
              onClick={closePolygon}
              disabled={(draft?.points.length ?? 0) < 3}
              className="rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
            >
              Close shape
            </button>
          </>
        )}
      </div>
    </div>
  )
}
