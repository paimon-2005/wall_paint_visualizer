import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import WallCanvas from '../editor/WallCanvas'
import { exportProjectPng } from '../editor/exportPng'
import { resolveWallPaint } from '../editor/paint'
import { api, errorMessage } from '../lib/api'
import type {
  BlendMode,
  ColorFinish,
  ColorItem,
  EditorTool,
  PatternItem,
  Project,
  WallPaint,
  WallSelection,
} from '../types'

const toolButton = (active: boolean) =>
  `rounded-full px-3.5 py-1.5 text-sm font-medium transition duration-200 ${
    active ? 'bg-brand-600 text-white shadow-sm' : 'border border-stone-200 bg-white text-stone-700 hover:border-stone-300 hover:bg-stone-100'
  }`

const FINISHES: { value: ColorFinish; label: string }[] = [
  { value: 'matte', label: 'Matte' },
  { value: 'satin', label: 'Satin' },
  { value: 'gloss', label: 'Gloss' },
  { value: 'metallic', label: 'Metallic' },
]

const BLEND_MODES: { value: BlendMode; label: string; hint: string }[] = [
  { value: 'multiply', label: 'Multiply', hint: 'Keeps shadows and texture of the room photo.' },
  { value: 'overlay', label: 'Overlay', hint: 'Stronger colour with more contrast.' },
]

function exportFileName(projectName: string): string {
  const base = projectName
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
  return `${base || 'room'}.png`
}

export default function EditorPage() {
  const { id } = useParams<{ id: string }>()
  const [project, setProject] = useState<Project | null>(null)
  const [walls, setWalls] = useState<WallSelection[]>([])
  const [past, setPast] = useState<WallSelection[][]>([])
  const [future, setFuture] = useState<WallSelection[][]>([])
  const [tool, setTool] = useState<EditorTool>('brush')
  const [brushSize, setBrushSize] = useState(0.035)
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const [colours, setColours] = useState<ColorItem[]>([])
  const [patterns, setPatterns] = useState<PatternItem[]>([])
  const [colourId, setColourId] = useState<string | null>(null)
  const [patternId, setPatternId] = useState<string | null>(null)
  const [opacity, setOpacity] = useState(0.85)
  const [patternOpacity, setPatternOpacity] = useState(0.85)
  const [blendMode, setBlendMode] = useState<BlendMode>('multiply')
  const [finish, setFinish] = useState<ColorFinish>('matte')
  const [compare, setCompare] = useState(false)
  const [comparePosition, setComparePosition] = useState(0.5)
  const [saving, setSaving] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    let active = true

    api
      .get<{ data: { project: Project } }>(`/projects/${id}`)
      .then((response) => {
        if (!active) return
        const loaded = response.data.data.project
        // Old walls have no own paint. Pin them to the project paint on load so a
        // colour click on one wall never changes the other walls.
        const projectPaint: WallPaint = {
          colorId: loaded.colorId,
          patternId: loaded.patternId,
          blendMode: loaded.blendMode,
          opacity: loaded.opacity,
          patternOpacity: loaded.patternOpacity,
          finish: loaded.finish,
        }
        setProject(loaded)
        setWalls(loaded.walls.map((wall) => ({ ...wall, ...resolveWallPaint(wall, projectPaint) })))
        setColourId(loaded.colorId)
        setPatternId(loaded.patternId)
        setOpacity(loaded.opacity)
        setPatternOpacity(loaded.patternOpacity)
        setBlendMode(loaded.blendMode)
        setFinish(loaded.finish)
      })
      .catch((caught) => {
        if (active) setError(errorMessage(caught))
      })

    api
      .get<{ data: { items: ColorItem[] } }>('/colors?limit=100')
      .then((response) => {
        if (!active) return
        setColours(response.data.data.items)
      })
      .catch(() => undefined)

    api
      .get<{ data: { items: PatternItem[] } }>('/patterns?limit=100')
      .then((response) => {
        if (!active) return
        setPatterns(response.data.data.items)
      })
      .catch(() => undefined)

    return () => {
      active = false
    }
  }, [id])

  const applyWalls = useCallback(
    (next: WallSelection[]) => {
      setPast((current) => [...current, walls])
      setFuture([])
      setWalls(next)
      setDirty(true)
    },
    [walls],
  )

  const undo = useCallback(() => {
    const previous = past[past.length - 1]
    if (!previous) return
    setPast(past.slice(0, -1))
    setFuture([walls, ...future])
    setWalls(previous)
    setSelectedIndex(null)
    setDirty(true)
  }, [past, future, walls])

  const redo = useCallback(() => {
    const next = future[0]
    if (!next) return
    setPast([...past, walls])
    setFuture(future.slice(1))
    setWalls(next)
    setSelectedIndex(null)
    setDirty(true)
  }, [past, future, walls])

  const canUndo = past.length > 0
  const canRedo = future.length > 0

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return
      if (event.key.toLowerCase() !== 'z') return
      const target = event.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
      event.preventDefault()
      if (event.shiftKey) redo()
      else undo()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [undo, redo])

  const coloursById = useMemo(
    () => Object.fromEntries(colours.map((item) => [item.id, item.hex])),
    [colours],
  )
  const patternUrlsById = useMemo(
    () => Object.fromEntries(patterns.map((item) => [item.id, item.imageUrl])),
    [patterns],
  )

  // Paint used for new walls and for old walls saved before per-wall paint existed.
  const defaultPaint: WallPaint = useMemo(
    () => ({ colorId: colourId, patternId, blendMode, opacity, patternOpacity, finish }),
    [colourId, patternId, blendMode, opacity, patternOpacity, finish],
  )

  const selectedWall = selectedIndex !== null ? walls[selectedIndex] ?? null : null
  // The panel edits the selected wall, or the default paint when no wall is selected.
  const activePaint: WallPaint = selectedWall ? resolveWallPaint(selectedWall, defaultPaint) : defaultPaint

  const activeColour = activePaint.colorId ? colours.find((item) => item.id === activePaint.colorId) ?? null : null
  const activePattern = activePaint.patternId
    ? patterns.find((item) => item.id === activePaint.patternId) ?? null
    : null
  const tint = activeColour?.hex ?? '#2563eb'

  const flashNote = (message: string) => {
    setNote(message)
    window.setTimeout(() => setNote(null), 2500)
  }

  /**
   * With a selected wall, changes only that wall. With no selection, changes the
   * default paint for new walls. Slider drags skip the undo history so one drag is
   * not dozens of undo steps.
   */
  const updatePaint = (patch: Partial<WallPaint>, pushHistory = true) => {
    if (selectedIndex !== null && selectedWall) {
      const next = walls.map((wall, index) => (index === selectedIndex ? { ...wall, ...patch } : wall))
      if (pushHistory) {
        setPast((current) => [...current, walls])
        setFuture([])
      }
      setWalls(next)
    } else {
      if (patch.colorId !== undefined) setColourId(patch.colorId)
      if (patch.patternId !== undefined) setPatternId(patch.patternId)
      if (patch.blendMode !== undefined) setBlendMode(patch.blendMode)
      if (patch.opacity !== undefined) setOpacity(patch.opacity)
      if (patch.patternOpacity !== undefined) setPatternOpacity(patch.patternOpacity)
      if (patch.finish !== undefined) setFinish(patch.finish)
    }
    setDirty(true)
  }

  const commitWall = (wall: WallSelection) => {
    const painted: WallSelection = { ...wall, ...defaultPaint }
    applyWalls([...walls, painted])
    // Keep no wall selected, so the panel colour keeps setting the colour for the next new wall.
    setSelectedIndex(null)
  }

  const deleteSelected = () => {
    if (selectedIndex === null) return
    applyWalls(walls.filter((_, index) => index !== selectedIndex))
    setSelectedIndex(null)
  }

  const save = async () => {
    if (!id) return
    setSaving(true)
    setError(null)
    try {
      const response = await api.patch<{ data: { project: Project } }>(`/projects/${id}`, {
        walls,
        colorId: colourId,
        patternId,
        finish,
        opacity,
        patternOpacity,
        blendMode,
      })
      setProject(response.data.data.project)
      setDirty(false)
      flashNote('Saved')
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setSaving(false)
    }
  }

  const download = async () => {
    if (!project) return
    setExporting(true)
    setError(null)
    try {
      await exportProjectPng({
        imageUrl: project.image.url,
        width: project.image.width,
        height: project.image.height,
        walls,
        defaults: defaultPaint,
        fallbackColour: tint,
        colours: coloursById,
        patternUrls: patternUrlsById,
        fileName: exportFileName(project.name),
      })
      void api.post('/analytics/events', { type: 'image_exported' }).catch(() => undefined)
      flashNote('PNG downloaded')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not export the image')
    } finally {
      setExporting(false)
    }
  }

  if (error && !project) {
    return (
      <div className="py-16 text-center">
        <p className="text-stone-700">{error}</p>
        <Link to="/projects" className="mt-3 inline-block text-sm font-medium underline">
          Back to my projects
        </Link>
      </div>
    )
  }

  if (!project) return <p className="py-16 text-center text-sm text-stone-500">Loading the room…</p>

  const finishHint =
    activePaint.finish === 'matte'
      ? 'Flat colour, no shine.'
      : activePaint.finish === 'satin'
        ? 'Soft sheen across the wall.'
        : activePaint.finish === 'gloss'
          ? 'Bright highlight, like glossy enamel.'
          : 'Strong light and dark bands, like metallic paint.'

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/projects" className="text-xs font-medium text-stone-500 hover:underline">
            ← My projects
          </Link>
          <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight text-stone-900">{project.name}</h1>
        </div>
        <div className="flex items-center gap-3">
          <span className={`text-xs ${dirty ? 'text-amber-700' : 'text-stone-500'}`}>
            {dirty ? 'Unsaved changes' : note ?? 'All changes saved'}
          </span>
          <button
            type="button"
            onClick={() => {
              void save()
            }}
            disabled={saving || !dirty}
            className="btn-primary px-5 py-2"
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>

      {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <div className="mt-4 grid gap-5 lg:grid-cols-[1fr_300px]">
        <div>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              className={toolButton(tool === 'select' && !compare)}
              onClick={() => {
                setCompare(false)
                setTool('select')
              }}
            >
              Select
            </button>
            <button
              type="button"
              className={toolButton(tool === 'brush' && !compare)}
              onClick={() => {
                setCompare(false)
                setTool('brush')
              }}
            >
              Brush
            </button>
            <button
              type="button"
              className={toolButton(tool === 'polygon' && !compare)}
              onClick={() => {
                setCompare(false)
                setTool('polygon')
              }}
            >
              Polygon
            </button>

            <span className="mx-2 h-6 w-px bg-stone-200" />

            <button type="button" onClick={undo} disabled={!canUndo} className={toolButton(false)}>
              Undo
            </button>
            <button type="button" onClick={redo} disabled={!canRedo} className={toolButton(false)}>
              Redo
            </button>
            <button
              type="button"
              onClick={() => {
                applyWalls([])
                setSelectedIndex(null)
              }}
              disabled={walls.length === 0}
              className={toolButton(false)}
            >
              Clear
            </button>

            {tool === 'brush' && !compare && (
              <label className="ml-auto flex items-center gap-2 text-xs text-stone-600">
                Brush
                <input
                  type="range"
                  min={0.01}
                  max={0.12}
                  step={0.005}
                  value={brushSize}
                  onChange={(event) => setBrushSize(Number(event.target.value))}
                  className="w-24 accent-stone-900"
                />
              </label>
            )}
          </div>

          <WallCanvas
            imageUrl={project.image.url}
            imageWidth={project.image.width}
            imageHeight={project.image.height}
            walls={walls}
            tool={tool}
            brushSize={brushSize}
            paint={defaultPaint}
            colours={coloursById}
            patternUrls={patternUrlsById}
            selectedIndex={selectedIndex}
            compare={compare}
            comparePosition={comparePosition}
            onComparePositionChange={setComparePosition}
            onSelect={setSelectedIndex}
            onCommit={commitWall}
          />

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setCompare((current) => !current)}
              className={toolButton(compare)}
              disabled={walls.length === 0}
            >
              {compare ? 'Compare: on' : 'Compare before/after'}
            </button>
            <button
              type="button"
              onClick={() => {
                void download()
              }}
              disabled={exporting || walls.length === 0}
              className="btn-primary ml-auto px-5 py-2"
            >
              {exporting ? 'Preparing PNG…' : 'Download PNG'}
            </button>
          </div>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <section className="card p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-stone-900">Power paint</h2>
              {selectedWall && (
                <button
                  type="button"
                  onClick={deleteSelected}
                  className="text-xs font-medium text-red-600 underline"
                >
                  Delete wall
                </button>
              )}
            </div>
            <p className="mt-1 text-xs text-stone-500">
              {selectedWall && selectedIndex !== null
                ? `Wall ${selectedIndex + 1} is selected. Changes below apply to this wall only.`
                : 'No wall selected. Changes below apply to new walls. Use Select to edit one wall.'}
            </p>
          </section>

          <section className="card p-4">
            <h2 className="text-sm font-semibold text-stone-900">Paint colour</h2>
            <p className="mt-1 text-xs text-stone-500">
              {activeColour ? `${activeColour.name} · ${activeColour.hex}` : 'Pick a colour.'}
            </p>

            <div className="mt-3 grid max-h-56 grid-cols-6 gap-2 overflow-y-auto pr-1">
              {colours.map((colour) => (
                <button
                  key={colour.id}
                  type="button"
                  title={`${colour.name} ${colour.hex}`}
                  onClick={() => updatePaint({ colorId: colour.id })}
                  style={{ backgroundColor: colour.hex }}
                  className={`aspect-square rounded-lg border-2 transition ${
                    colour.id === activePaint.colorId
                      ? 'border-stone-900 ring-2 ring-stone-300'
                      : 'border-white hover:border-stone-300'
                  }`}
                  aria-label={colour.name}
                  aria-pressed={colour.id === activePaint.colorId}
                />
              ))}
            </div>
          </section>

          <section className="card p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-stone-900">Pattern</h2>
              {activePattern && (
                <button
                  type="button"
                  onClick={() => updatePaint({ patternId: null })}
                  className="text-xs font-medium text-stone-500 underline"
                >
                  Remove
                </button>
              )}
            </div>
            <p className="mt-1 text-xs text-stone-500">
              {activePattern ? activePattern.name : 'No pattern. Pick one to add texture.'}
            </p>

            <div className="mt-3 grid max-h-56 grid-cols-4 gap-2 overflow-y-auto pr-1">
              {patterns.map((pattern) => (
                <button
                  key={pattern.id}
                  type="button"
                  title={pattern.name}
                  onClick={() => updatePaint({ patternId: pattern.id })}
                  className={`aspect-square overflow-hidden rounded-lg border-2 bg-stone-100 transition ${
                    pattern.id === activePaint.patternId
                      ? 'border-stone-900 ring-2 ring-stone-300'
                      : 'border-transparent hover:border-stone-300'
                  }`}
                  aria-label={pattern.name}
                  aria-pressed={pattern.id === activePaint.patternId}
                >
                  <img
                    src={pattern.thumbnailUrl ?? pattern.imageUrl}
                    alt=""
                    className="h-full w-full object-cover"
                    crossOrigin="anonymous"
                  />
                </button>
              ))}
            </div>

            {activePattern && (
              <label className="mt-3 block text-xs text-stone-600">
                <span className="flex justify-between">
                  <span>Pattern strength</span>
                  <span>{Math.round(activePaint.patternOpacity * 100)}%</span>
                </span>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={activePaint.patternOpacity}
                  onChange={(event) => updatePaint({ patternOpacity: Number(event.target.value) }, false)}
                                      className="mt-1 w-full accent-brand-600"
                />
              </label>
            )}
          </section>

          <section className="card p-4">
            <h2 className="text-sm font-semibold text-stone-900">Blend and opacity</h2>

            <div className="mt-3 grid grid-cols-2 gap-2">
              {BLEND_MODES.map((mode) => (
                <button
                  key={mode.value}
                  type="button"
                  onClick={() => updatePaint({ blendMode: mode.value })}
                  className={toolButton(activePaint.blendMode === mode.value)}
                >
                  {mode.label}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-xs text-stone-500">
              {BLEND_MODES.find((mode) => mode.value === activePaint.blendMode)?.hint}
            </p>

            <label className="mt-3 block text-xs text-stone-600">
              <span className="flex justify-between">
                <span>Paint opacity</span>
                <span>{Math.round(activePaint.opacity * 100)}%</span>
              </span>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={activePaint.opacity}
                onChange={(event) => updatePaint({ opacity: Number(event.target.value) }, false)}
                                    className="mt-1 w-full accent-brand-600"
              />
            </label>
          </section>

          <section className="card p-4">
            <h2 className="text-sm font-semibold text-stone-900">Finish</h2>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {FINISHES.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => updatePaint({ finish: item.value })}
                  className={toolButton(activePaint.finish === item.value)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-stone-500">{finishHint}</p>
          </section>

          <section className="rounded-2xl border border-stone-100 px-1 text-xs text-stone-500">
            <p>
              {walls.length} wall{walls.length === 1 ? '' : 's'} drawn
              {selectedWall && selectedIndex !== null ? ` · wall ${selectedIndex + 1} selected` : ''}
            </p>
            <p className="mt-1">Tip: Ctrl+Z undoes the last change. Esc clears the selection.</p>
          </section>
        </aside>
      </div>
    </div>
  )
}
