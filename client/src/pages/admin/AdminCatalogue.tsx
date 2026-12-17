import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { api, errorMessage } from '../../lib/api'
import type {
  ColorCategory,
  ColorFinish,
  ColorItem,
  Pagination,
  PatternCategory,
  PatternItem,
} from '../../types'

interface AdminCatalogueProps {
  mode: 'colours' | 'patterns'
}

const inputClass = 'input-field'
const labelClass = 'block text-xs font-semibold text-stone-600'
const primaryButton = 'btn-primary px-4 py-2'
const secondaryButton = 'btn-secondary px-3.5 py-1.5 text-xs'

const COLOR_CATEGORIES: ColorCategory[] = ['neutral', 'warm', 'cool']
const COLOR_FINISHES: ColorFinish[] = ['matte', 'satin', 'gloss', 'metallic']
const PATTERN_CATEGORIES: PatternCategory[] = [
  'textile',
  'geometric',
  'floral',
  'stone',
  'wood',
  'brick',
  'abstract',
]

interface ColourForm {
  name: string
  hex: string
  category: ColorCategory
  finish: ColorFinish
  code: string
  description: string
  sortOrder: string
  isActive: boolean
}

const emptyColourForm: ColourForm = {
  name: '',
  hex: '#C26D4F',
  category: 'neutral',
  finish: 'matte',
  code: '',
  description: '',
  sortOrder: '0',
  isActive: true,
}

function AdminColours() {
  const [items, setItems] = useState<ColorItem[]>([])
  const [pagination, setPagination] = useState<Pagination | null>(null)
  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<ColourForm>(emptyColourForm)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '20',
        includeInactive: 'true',
        sort: 'name',
      })
      if (search) params.set('search', search)
      if (category !== 'all') params.set('category', category)
      const response = await api.get<{ data: { items: ColorItem[]; pagination: Pagination } }>(
        `/colors?${params.toString()}`,
      )
      setItems(response.data.data.items)
      setPagination(response.data.data.pagination)
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setLoading(false)
    }
  }, [page, search, category])

  useEffect(() => {
    void load()
  }, [load])

  const openCreate = () => {
    setEditingId(null)
    setForm(emptyColourForm)
    setFormOpen(true)
    setError(null)
    setNote(null)
  }

  const openEdit = (colour: ColorItem) => {
    setEditingId(colour.id)
    setForm({
      name: colour.name,
      hex: colour.hex,
      category: colour.category,
      finish: colour.finish,
      code: colour.code ?? '',
      description: colour.description ?? '',
      sortOrder: String(colour.sortOrder ?? 0),
      isActive: colour.isActive ?? true,
    })
    setFormOpen(true)
    setError(null)
    setNote(null)
  }

  const save = async (event: FormEvent) => {
    event.preventDefault()
    setSaving(true)
    setError(null)
    setNote(null)
    try {
      const payload: Record<string, unknown> = {
        name: form.name.trim(),
        hex: form.hex.trim(),
        category: form.category,
        finish: form.finish,
        sortOrder: Math.max(0, Math.trunc(Number(form.sortOrder) || 0)),
        isActive: form.isActive,
      }
      if (form.code.trim()) payload.code = form.code.trim()
      if (form.description.trim()) payload.description = form.description.trim()

      if (editingId) {
        await api.patch(`/colors/${editingId}`, payload)
        setNote('Colour updated.')
      } else {
        await api.post('/colors', payload)
        setNote('Colour created.')
      }
      setFormOpen(false)
      await load()
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setSaving(false)
    }
  }

  const toggleActive = async (colour: ColorItem) => {
    setError(null)
    try {
      await api.patch(`/colors/${colour.id}`, { isActive: !(colour.isActive ?? true) })
      await load()
    } catch (caught) {
      setError(errorMessage(caught))
    }
  }

  const remove = async (colour: ColorItem) => {
    if (!window.confirm(`Delete "${colour.name}"? This also removes it from user favourites.`)) return
    setError(null)
    try {
      await api.delete(`/colors/${colour.id}`)
      setNote('Colour deleted.')
      await load()
    } catch (caught) {
      setError(errorMessage(caught))
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <form
          onSubmit={(event) => {
            event.preventDefault()
            setPage(1)
            setSearch(searchInput.trim())
          }}
          className="flex gap-2"
        >
          <input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search colours"
            className="w-48 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-stone-900"
          />
          <button type="submit" className={secondaryButton}>
            Search
          </button>
        </form>
        <select
          value={category}
          onChange={(event) => {
            setPage(1)
            setCategory(event.target.value)
          }}
          className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm"
          aria-label="Filter by category"
        >
          <option value="all">All categories</option>
          {COLOR_CATEGORIES.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <button type="button" onClick={openCreate} className={`${primaryButton} ml-auto`}>
          New colour
        </button>
      </div>

      {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {note && <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{note}</p>}

      {formOpen && (
        <form onSubmit={save} className="card mt-4 p-5">
          <h2 className="text-sm font-semibold text-stone-900">
            {editingId ? 'Edit colour' : 'New colour'}
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className={labelClass}>
              Name
              <input
                required
                minLength={2}
                maxLength={60}
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                className={`mt-1 ${inputClass}`}
              />
            </label>
            <label className={labelClass}>
              Hex colour
              <span className="mt-1 flex gap-2">
                <input
                  type="color"
                  value={/^#[0-9a-fA-F]{6}$/.test(form.hex) ? form.hex : '#000000'}
                  onChange={(event) => setForm({ ...form, hex: event.target.value.toUpperCase() })}
                  className="h-9 w-10 cursor-pointer rounded border border-stone-300 bg-white"
                  aria-label="Pick colour"
                />
                <input
                  required
                  pattern="^#[0-9a-fA-F]{6}$"
                  title="Looks like #A1B2C3"
                  value={form.hex}
                  onChange={(event) => setForm({ ...form, hex: event.target.value })}
                  className={inputClass}
                />
              </span>
            </label>
            <label className={labelClass}>
              Category
              <select
                value={form.category}
                onChange={(event) =>
                  setForm({ ...form, category: event.target.value as ColorCategory })
                }
                className={`mt-1 ${inputClass}`}
              >
                {COLOR_CATEGORIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <label className={labelClass}>
              Finish
              <select
                value={form.finish}
                onChange={(event) => setForm({ ...form, finish: event.target.value as ColorFinish })}
                className={`mt-1 ${inputClass}`}
              >
                {COLOR_FINISHES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <label className={labelClass}>
              Code (optional)
              <input
                maxLength={20}
                value={form.code}
                onChange={(event) => setForm({ ...form, code: event.target.value })}
                className={`mt-1 ${inputClass}`}
              />
            </label>
            <label className={labelClass}>
              Sort order
              <input
                type="number"
                min={0}
                max={9999}
                value={form.sortOrder}
                onChange={(event) => setForm({ ...form, sortOrder: event.target.value })}
                className={`mt-1 ${inputClass}`}
              />
            </label>
            <label className={`${labelClass} sm:col-span-2`}>
              Description (optional)
              <input
                maxLength={280}
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
                className={`mt-1 ${inputClass}`}
              />
            </label>
            <label className="flex items-center gap-2 self-end text-sm text-stone-700">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(event) => setForm({ ...form, isActive: event.target.checked })}
                className="h-4 w-4 accent-stone-900"
              />
              Active (visible to users)
            </label>
          </div>
          <div className="mt-4 flex gap-2">
            <button type="submit" disabled={saving} className={primaryButton}>
              {saving ? 'Saving…' : editingId ? 'Save changes' : 'Create colour'}
            </button>
            <button type="button" onClick={() => setFormOpen(false)} className={secondaryButton}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="card mt-4 overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-stone-200 text-xs uppercase tracking-wide text-stone-500">
            <tr>
              <th className="px-4 py-3">Colour</th>
              <th className="px-4 py-3">Hex</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Finish</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-stone-500">
                  Loading colours…
                </td>
              </tr>
            ) : (
              items.map((colour) => (
                <tr key={colour.id} className="border-b border-stone-100 last:border-0">
                  <td className="px-4 py-2.5">
                    <span className="flex items-center gap-2.5">
                      <span
                        className="h-6 w-6 shrink-0 rounded-md ring-1 ring-black/10"
                        style={{ backgroundColor: colour.hex }}
                      />
                      <span className="font-medium text-stone-900">{colour.name}</span>
                    </span>
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs text-stone-600">{colour.hex}</td>
                  <td className="px-4 py-2.5 capitalize text-stone-600">{colour.category}</td>
                  <td className="px-4 py-2.5 capitalize text-stone-600">{colour.finish}</td>
                  <td className="px-4 py-2.5">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        colour.isActive ?? true
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-stone-200 text-stone-600'
                      }`}
                    >
                      {colour.isActive ?? true ? 'Active' : 'Hidden'}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="flex justify-end gap-1.5">
                      <button type="button" onClick={() => openEdit(colour)} className={secondaryButton}>
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          void toggleActive(colour)
                        }}
                        className={secondaryButton}
                      >
                        {colour.isActive ?? true ? 'Hide' : 'Show'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          void remove(colour)
                        }}
                        className="rounded-lg border border-stone-200 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50"
                      >
                        Delete
                      </button>
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {pagination && pagination.totalPages > 1 && (
        <div className="mt-3 flex items-center justify-between text-sm text-stone-600">
          <span>
            Page {pagination.page} of {pagination.totalPages} · {pagination.total} colours
          </span>
          <span className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((current) => current - 1)}
              className={secondaryButton}
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((current) => current + 1)}
              className={secondaryButton}
            >
              Next
            </button>
          </span>
        </div>
      )}
    </div>
  )
}

interface PatternForm {
  name: string
  slug: string
  category: PatternCategory
  description: string
  imageUrl: string
  thumbnailUrl: string
  sortOrder: string
  isActive: boolean
}

const emptyPatternForm: PatternForm = {
  name: '',
  slug: '',
  category: 'geometric',
  description: '',
  imageUrl: '/static/patterns/chevron.svg',
  thumbnailUrl: '',
  sortOrder: '0',
  isActive: true,
}

function AdminPatterns() {
  const [items, setItems] = useState<PatternItem[]>([])
  const [pagination, setPagination] = useState<Pagination | null>(null)
  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<PatternForm>(emptyPatternForm)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '20',
        includeInactive: 'true',
        sort: 'name',
      })
      if (search) params.set('search', search)
      if (category !== 'all') params.set('category', category)
      const response = await api.get<{ data: { items: PatternItem[]; pagination: Pagination } }>(
        `/patterns?${params.toString()}`,
      )
      setItems(response.data.data.items)
      setPagination(response.data.data.pagination)
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setLoading(false)
    }
  }, [page, search, category])

  useEffect(() => {
    void load()
  }, [load])

  const openCreate = () => {
    setEditingId(null)
    setForm(emptyPatternForm)
    setFormOpen(true)
    setError(null)
    setNote(null)
  }

  const openEdit = (pattern: PatternItem) => {
    setEditingId(pattern.id)
    setForm({
      name: pattern.name,
      slug: pattern.slug,
      category: pattern.category,
      description: pattern.description ?? '',
      imageUrl: pattern.imageUrl,
      thumbnailUrl: pattern.thumbnailUrl ?? '',
      sortOrder: String(pattern.sortOrder ?? 0),
      isActive: pattern.isActive ?? true,
    })
    setFormOpen(true)
    setError(null)
    setNote(null)
  }

  const save = async (event: FormEvent) => {
    event.preventDefault()
    setSaving(true)
    setError(null)
    setNote(null)
    try {
      const payload: Record<string, unknown> = {
        name: form.name.trim(),
        category: form.category,
        imageUrl: form.imageUrl.trim(),
        sortOrder: Math.max(0, Math.trunc(Number(form.sortOrder) || 0)),
        isActive: form.isActive,
      }
      if (form.slug.trim()) payload.slug = form.slug.trim()
      if (form.description.trim()) payload.description = form.description.trim()
      if (form.thumbnailUrl.trim()) payload.thumbnailUrl = form.thumbnailUrl.trim()

      if (editingId) {
        await api.patch(`/patterns/${editingId}`, payload)
        setNote('Pattern updated.')
      } else {
        await api.post('/patterns', payload)
        setNote('Pattern created.')
      }
      setFormOpen(false)
      await load()
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setSaving(false)
    }
  }

  const toggleActive = async (pattern: PatternItem) => {
    setError(null)
    try {
      await api.patch(`/patterns/${pattern.id}`, { isActive: !(pattern.isActive ?? true) })
      await load()
    } catch (caught) {
      setError(errorMessage(caught))
    }
  }

  const remove = async (pattern: PatternItem) => {
    if (!window.confirm(`Delete "${pattern.name}"? This also removes it from user favourites.`)) return
    setError(null)
    try {
      await api.delete(`/patterns/${pattern.id}`)
      setNote('Pattern deleted.')
      await load()
    } catch (caught) {
      setError(errorMessage(caught))
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <form
          onSubmit={(event) => {
            event.preventDefault()
            setPage(1)
            setSearch(searchInput.trim())
          }}
          className="flex gap-2"
        >
          <input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search patterns"
            className="w-48 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-stone-900"
          />
          <button type="submit" className={secondaryButton}>
            Search
          </button>
        </form>
        <select
          value={category}
          onChange={(event) => {
            setPage(1)
            setCategory(event.target.value)
          }}
          className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm"
          aria-label="Filter by category"
        >
          <option value="all">All categories</option>
          {PATTERN_CATEGORIES.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <button type="button" onClick={openCreate} className={`${primaryButton} ml-auto`}>
          New pattern
        </button>
      </div>

      {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {note && <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{note}</p>}

      {formOpen && (
        <form onSubmit={save} className="card mt-4 p-5">
          <h2 className="text-sm font-semibold text-stone-900">
            {editingId ? 'Edit pattern' : 'New pattern'}
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className={labelClass}>
              Name
              <input
                required
                minLength={2}
                maxLength={60}
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                className={`mt-1 ${inputClass}`}
              />
            </label>
            <label className={labelClass}>
              Slug (optional)
              <input
                maxLength={60}
                pattern="[a-z0-9-]*"
                title="Lowercase letters, digits and dashes"
                value={form.slug}
                onChange={(event) => setForm({ ...form, slug: event.target.value.toLowerCase() })}
                placeholder="made from the name when empty"
                className={`mt-1 ${inputClass}`}
              />
            </label>
            <label className={labelClass}>
              Category
              <select
                value={form.category}
                onChange={(event) =>
                  setForm({ ...form, category: event.target.value as PatternCategory })
                }
                className={`mt-1 ${inputClass}`}
              >
                {PATTERN_CATEGORIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <label className={`${labelClass} sm:col-span-2`}>
              Tile image URL
              <input
                required
                maxLength={500}
                value={form.imageUrl}
                onChange={(event) => setForm({ ...form, imageUrl: event.target.value })}
                placeholder="/static/patterns/linen-weave.svg"
                className={`mt-1 ${inputClass}`}
              />
              <span className="mt-1 block text-[11px] font-normal text-stone-400">
                Must start with http://, https:// or /. Tiles live at /static/patterns/&lt;name&gt;.svg
              </span>
            </label>
            <label className={labelClass}>
              Thumbnail URL (optional)
              <input
                maxLength={500}
                value={form.thumbnailUrl}
                onChange={(event) => setForm({ ...form, thumbnailUrl: event.target.value })}
                className={`mt-1 ${inputClass}`}
              />
            </label>
            <label className={labelClass}>
              Sort order
              <input
                type="number"
                min={0}
                max={9999}
                value={form.sortOrder}
                onChange={(event) => setForm({ ...form, sortOrder: event.target.value })}
                className={`mt-1 ${inputClass}`}
              />
            </label>
            <label className={`${labelClass} sm:col-span-2`}>
              Description (optional)
              <input
                maxLength={280}
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
                className={`mt-1 ${inputClass}`}
              />
            </label>
            <label className="flex items-center gap-2 self-end text-sm text-stone-700">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(event) => setForm({ ...form, isActive: event.target.checked })}
                className="h-4 w-4 accent-stone-900"
              />
              Active (visible to users)
            </label>
          </div>
          <div className="mt-4 flex gap-2">
            <button type="submit" disabled={saving} className={primaryButton}>
              {saving ? 'Saving…' : editingId ? 'Save changes' : 'Create pattern'}
            </button>
            <button type="button" onClick={() => setFormOpen(false)} className={secondaryButton}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="card mt-4 overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-stone-200 text-xs uppercase tracking-wide text-stone-500">
            <tr>
              <th className="px-4 py-3">Pattern</th>
              <th className="px-4 py-3">Slug</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-stone-500">
                  Loading patterns…
                </td>
              </tr>
            ) : (
              items.map((pattern) => (
                <tr key={pattern.id} className="border-b border-stone-100 last:border-0">
                  <td className="px-4 py-2.5">
                    <span className="flex items-center gap-2.5">
                      <img
                        src={pattern.thumbnailUrl ?? pattern.imageUrl}
                        alt=""
                        crossOrigin="anonymous"
                        className="h-8 w-8 shrink-0 rounded-md bg-stone-100 object-cover ring-1 ring-black/10"
                      />
                      <span className="font-medium text-stone-900">{pattern.name}</span>
                    </span>
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs text-stone-600">{pattern.slug}</td>
                  <td className="px-4 py-2.5 capitalize text-stone-600">{pattern.category}</td>
                  <td className="px-4 py-2.5">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        pattern.isActive ?? true
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-stone-200 text-stone-600'
                      }`}
                    >
                      {pattern.isActive ?? true ? 'Active' : 'Hidden'}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="flex justify-end gap-1.5">
                      <button type="button" onClick={() => openEdit(pattern)} className={secondaryButton}>
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          void toggleActive(pattern)
                        }}
                        className={secondaryButton}
                      >
                        {pattern.isActive ?? true ? 'Hide' : 'Show'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          void remove(pattern)
                        }}
                        className="rounded-lg border border-stone-200 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50"
                      >
                        Delete
                      </button>
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {pagination && pagination.totalPages > 1 && (
        <div className="mt-3 flex items-center justify-between text-sm text-stone-600">
          <span>
            Page {pagination.page} of {pagination.totalPages} · {pagination.total} patterns
          </span>
          <span className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((current) => current - 1)}
              className={secondaryButton}
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((current) => current + 1)}
              className={secondaryButton}
            >
              Next
            </button>
          </span>
        </div>
      )}
    </div>
  )
}

export default function AdminCatalogue({ mode }: AdminCatalogueProps) {
  return mode === 'colours' ? <AdminColours /> : <AdminPatterns />
}
