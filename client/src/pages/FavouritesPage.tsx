import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, errorMessage } from '../lib/api'
import type { Favourites } from '../types'

const titleCase = (value: string): string => value.charAt(0).toUpperCase() + value.slice(1)

export default function FavouritesPage() {
  const [favourites, setFavourites] = useState<Favourites | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    api
      .get<{ data: Favourites }>('/favourites')
      .then((response) => {
        if (active) setFavourites(response.data.data)
      })
      .catch((caught) => {
        if (active) setError(errorMessage(caught))
      })
    return () => {
      active = false
    }
  }, [])

  const remove = async (kind: 'colors' | 'patterns', id: string) => {
    setError(null)
    try {
      const response = await api.delete<{ data: Favourites }>(`/favourites/${kind}/${id}`)
      setFavourites(response.data.data)
    } catch (caught) {
      setError(errorMessage(caught))
    }
  }

  if (!favourites && !error) {
    return <p className="py-16 text-center text-sm text-stone-500">Loading your favourites…</p>
  }

  const colours = favourites?.colors ?? []
  const patterns = favourites?.patterns ?? []
  const empty = colours.length === 0 && patterns.length === 0

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-stone-900">Favourites</h1>
          <p className="mt-2 text-sm text-stone-500">Colours and patterns you saved for later.</p>
        </div>
        <Link
          to="/catalogue"
          className="btn-secondary"
        >
          Browse catalogue
        </Link>
      </div>

      {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      {empty && (
        <div className="mt-10 rounded-3xl border-2 border-dashed border-stone-300 bg-white/70 p-12 text-center">
          <p className="font-display text-xl font-semibold text-stone-800">No favourites yet.</p>
          <p className="mt-1.5 text-sm text-stone-500">
            Open the catalogue and tap the heart on a colour or pattern.
          </p>
          <Link to="/catalogue" className="btn-secondary mt-5">
            Go to the catalogue
          </Link>
        </div>
      )}

      {colours.length > 0 && (
        <section className="mt-6">
          <h2 className="font-display text-2xl font-semibold text-stone-900">Colours</h2>
          <ul className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {colours.map((colour) => (
              <li key={colour.id} className="card overflow-hidden">
                <div className="h-28 w-full" style={{ backgroundColor: colour.hex }} />
                <div className="flex items-start justify-between gap-2 p-4">
                  <div>
                    <h3 className="font-medium text-stone-900">{colour.name}</h3>
                    <p className="mt-0.5 text-xs text-stone-500">
                      {colour.hex} · {titleCase(colour.finish)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      void remove('colors', colour.id)
                    }}
                    className="rounded-full border border-stone-200 px-3 py-1 text-xs font-medium text-stone-600 transition hover:bg-stone-100"
                  >
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {patterns.length > 0 && (
        <section className="mt-8">
          <h2 className="font-display text-2xl font-semibold text-stone-900">Patterns</h2>
          <ul className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {patterns.map((pattern) => (
              <li key={pattern.id} className="card overflow-hidden">
                <img
                  src={pattern.thumbnailUrl ?? pattern.imageUrl}
                  alt={pattern.name}
                  className="h-28 w-full bg-stone-100 object-cover"
                  crossOrigin="anonymous"
                />
                <div className="flex items-start justify-between gap-2 p-4">
                  <div>
                    <h3 className="font-medium text-stone-900">{pattern.name}</h3>
                    <p className="mt-0.5 text-xs capitalize text-stone-500">{pattern.category}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      void remove('patterns', pattern.id)
                    }}
                    className="rounded-full border border-stone-200 px-3 py-1 text-xs font-medium text-stone-600 transition hover:bg-stone-100"
                  >
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
