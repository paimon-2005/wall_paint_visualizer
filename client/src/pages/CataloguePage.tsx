import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { api, errorMessage } from '../lib/api'
import { useAuth } from '../lib/auth'
import type { ColorCategory, ColorItem, Favourites, PatternCategory, PatternItem } from '../types'

const COLOR_CATEGORIES: ColorCategory[] = ['neutral', 'warm', 'cool']
const PATTERN_CATEGORIES: PatternCategory[] = [
  'textile',
  'geometric',
  'floral',
  'stone',
  'wood',
  'brick',
  'abstract',
]

const tabButton = (active: boolean) =>
  `rounded-full px-5 py-2 text-sm font-semibold transition duration-200 ${
    active ? 'bg-brand-600 text-white shadow-sm' : 'border border-stone-200 bg-white text-stone-700 hover:border-brand-200 hover:bg-brand-50'
  }`

const chipButton = (active: boolean) =>
  `rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition duration-200 ${
    active ? 'bg-stone-900 text-white' : 'border border-stone-200 bg-white text-stone-600 hover:border-stone-300 hover:bg-stone-100'
  }`

const titleCase = (value: string): string => value.charAt(0).toUpperCase() + value.slice(1)

export default function CataloguePage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [tab, setTab] = useState<'colours' | 'patterns'>('colours')
  const [colours, setColours] = useState<ColorItem[]>([])
  const [patterns, setPatterns] = useState<PatternItem[]>([])
  const [category, setCategory] = useState('all')
  const [query, setQuery] = useState('')
  const [favColours, setFavColours] = useState<Set<string>>(new Set())
  const [favPatterns, setFavPatterns] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    Promise.all([
      api.get<{ data: { items: ColorItem[] } }>('/colors?limit=100'),
      api.get<{ data: { items: PatternItem[] } }>('/patterns?limit=100'),
    ])
      .then(([colourResponse, patternResponse]) => {
        if (!active) return
        setColours(colourResponse.data.data.items)
        setPatterns(patternResponse.data.data.items)
      })
      .catch((caught) => {
        if (active) setError(errorMessage(caught))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!user) {
      setFavColours(new Set())
      setFavPatterns(new Set())
      return
    }
    let active = true
    api
      .get<{ data: Favourites }>('/favourites')
      .then((response) => {
        if (!active) return
        setFavColours(new Set(response.data.data.colors.map((item) => item.id)))
        setFavPatterns(new Set(response.data.data.patterns.map((item) => item.id)))
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [user])

  const toggleFavourite = async (kind: 'colors' | 'patterns', id: string) => {
    if (!user) {
      navigate('/login', { state: { from: location.pathname } })
      return
    }
    const current = kind === 'colors' ? favColours : favPatterns
    const isFavourite = current.has(id)
    setError(null)
    try {
      const response = await api.request<{ data: Favourites }>({
        url: `/favourites/${kind}/${id}`,
        method: isFavourite ? 'delete' : 'post',
      })
      setFavColours(new Set(response.data.data.colors.map((item) => item.id)))
      setFavPatterns(new Set(response.data.data.patterns.map((item) => item.id)))
    } catch (caught) {
      setError(errorMessage(caught))
    }
  }

  const visibleColours = useMemo(() => {
    const term = query.trim().toLowerCase()
    return colours.filter(
      (colour) =>
        (category === 'all' || colour.category === category) &&
        (term.length === 0 || colour.name.toLowerCase().includes(term)),
    )
  }, [colours, category, query])

  const visiblePatterns = useMemo(() => {
    const term = query.trim().toLowerCase()
    return patterns.filter(
      (pattern) =>
        (category === 'all' || pattern.category === category) &&
        (term.length === 0 || pattern.name.toLowerCase().includes(term)),
    )
  }, [patterns, category, query])

  const categories = tab === 'colours' ? COLOR_CATEGORIES : PATTERN_CATEGORIES

  if (loading) return <p className="py-16 text-center text-sm text-stone-500">Loading the catalogue…</p>

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-stone-900">Colours and patterns</h1>
          <p className="mt-2 text-sm text-stone-500">
            {colours.length} paint colours and {patterns.length} patterns. Save favourites to use them again.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            className={tabButton(tab === 'colours')}
            onClick={() => {
              setTab('colours')
              setCategory('all')
            }}
          >
            Colours
          </button>
          <button
            type="button"
            className={tabButton(tab === 'patterns')}
            onClick={() => {
              setTab('patterns')
              setCategory('all')
            }}
          >
            Patterns
          </button>
        </div>
      </div>

      {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={tab === 'colours' ? 'Search colours' : 'Search patterns'}
          className="w-full rounded-full border border-stone-300 bg-white px-4 py-2 text-sm outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15 sm:w-64"
        />
        <button type="button" className={chipButton(category === 'all')} onClick={() => setCategory('all')}>
          All
        </button>
        {categories.map((item) => (
          <button
            key={item}
            type="button"
            className={chipButton(category === item)}
            onClick={() => setCategory(item)}
          >
            {item}
          </button>
        ))}
      </div>

      {tab === 'colours' ? (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {visibleColours.map((colour) => {
            const favourite = favColours.has(colour.id)
            return (
              <li key={colour.id} className="group card overflow-hidden transition duration-300 hover:-translate-y-1">
                <div className="h-32 w-full transition duration-300 group-hover:brightness-105" style={{ backgroundColor: colour.hex }} />
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="font-medium text-stone-900">{colour.name}</h2>
                      <p className="mt-0.5 text-xs text-stone-500">
                        {colour.hex} · {titleCase(colour.category)} · {titleCase(colour.finish)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        void toggleFavourite('colors', colour.id)
                      }}
                      aria-label={favourite ? `Remove ${colour.name} from favourites` : `Add ${colour.name} to favourites`}
                      aria-pressed={favourite}
                      className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border text-base transition ${
                        favourite
                          ? 'border-red-200 bg-red-50 text-red-600'
                          : 'border-stone-200 text-stone-400 hover:bg-stone-100 hover:text-red-500'
                      }`}
                    >
                      {favourite ? '♥' : '♡'}
                    </button>
                  </div>
                  {colour.description && <p className="mt-2 text-xs text-stone-600">{colour.description}</p>}
                </div>
              </li>
            )
          })}
        </ul>
      ) : (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {visiblePatterns.map((pattern) => {
            const favourite = favPatterns.has(pattern.id)
            return (
              <li key={pattern.id} className="group card overflow-hidden transition duration-300 hover:-translate-y-1">
                <img
                  src={pattern.thumbnailUrl ?? pattern.imageUrl}
                  alt={pattern.name}
                  className="h-32 w-full bg-stone-100 object-cover transition duration-500 group-hover:scale-105"
                  crossOrigin="anonymous"
                />
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="font-medium text-stone-900">{pattern.name}</h2>
                      <p className="mt-0.5 text-xs capitalize text-stone-500">{pattern.category}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        void toggleFavourite('patterns', pattern.id)
                      }}
                      aria-label={
                        favourite ? `Remove ${pattern.name} from favourites` : `Add ${pattern.name} to favourites`
                      }
                      aria-pressed={favourite}
                      className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border text-base transition ${
                        favourite
                          ? 'border-red-200 bg-red-50 text-red-600'
                          : 'border-stone-200 text-stone-400 hover:bg-stone-100 hover:text-red-500'
                      }`}
                    >
                      {favourite ? '♥' : '♡'}
                    </button>
                  </div>
                  {pattern.description && <p className="mt-2 text-xs text-stone-600">{pattern.description}</p>}
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {((tab === 'colours' && visibleColours.length === 0) ||
        (tab === 'patterns' && visiblePatterns.length === 0)) && (
        <p className="mt-10 text-center text-sm text-stone-500">Nothing matches that filter.</p>
      )}
    </div>
  )
}
