import { useEffect, useState } from 'react'
import { api, errorMessage } from '../../lib/api'
import type { AnalyticsSummary } from '../../types'

const EVENT_LABELS: Record<string, string> = {
  project_created: 'Rooms created',
  project_saved: 'Rooms saved',
  project_deleted: 'Rooms deleted',
  image_exported: 'PNGs downloaded',
}

const shortDate = (iso: string): string => {
  const [, month, day] = iso.split('-')
  return `${day}/${month}`
}

export default function AdminOverview() {
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    api
      .get<{ data: AnalyticsSummary }>('/analytics/summary')
      .then((response) => {
        if (active) setSummary(response.data.data)
      })
      .catch((caught) => {
        if (active) setError(errorMessage(caught))
      })
    return () => {
      active = false
    }
  }, [])

  if (error) return <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
  if (!summary) return <p className="py-10 text-center text-sm text-stone-500">Loading the numbers…</p>

  const cards = [
    { label: 'Users', value: summary.totals.users },
    { label: 'Saved rooms', value: summary.totals.projects },
    { label: 'Tracked events', value: summary.totals.events },
    { label: 'Colours', value: summary.totals.colours },
    { label: 'Patterns', value: summary.totals.patterns },
    { label: 'Open feedback', value: summary.totals.feedbackOpen },
  ]

  const maxDaily = Math.max(1, ...summary.daily.map((day) => day.count))

  return (
    <div className="space-y-6">
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {cards.map((card) => (
          <li key={card.label} className="card p-4">
            <p className="text-xs text-stone-500">{card.label}</p>
            <p className="mt-1 text-2xl font-semibold text-stone-900">{card.value}</p>
          </li>
        ))}
      </ul>

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <section className="card p-5">
          <h2 className="text-sm font-semibold text-stone-900">Events in the last 14 days</h2>
          <div className="mt-4 flex h-40 items-end gap-1.5">
            {summary.daily.map((day) => (
              <div key={day.date} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <span className="text-[10px] text-stone-500">{day.count > 0 ? day.count : ''}</span>
                <div
                  title={`${day.date}: ${day.count} event${day.count === 1 ? '' : 's'}`}
                  className={`w-full rounded-t ${day.count > 0 ? 'bg-brand-500' : 'bg-stone-200'}`}
                  style={{ height: `${Math.max(4, Math.round((day.count / maxDaily) * 100))}%` }}
                />
                <span className="text-[10px] text-stone-400">{shortDate(day.date)}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="card p-5">
          <h2 className="text-sm font-semibold text-stone-900">Events by type</h2>
          {summary.eventsByType.length === 0 ? (
            <p className="mt-3 text-sm text-stone-500">No events recorded yet.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {summary.eventsByType.map((row) => (
                <li key={row.type} className="flex items-center justify-between text-sm">
                  <span className="text-stone-600">{EVENT_LABELS[row.type] ?? row.type}</span>
                  <span className="font-semibold text-stone-900">{row.count}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card p-5">
        <h2 className="text-sm font-semibold text-stone-900">Most used colours in saved rooms</h2>
        {summary.topColours.length === 0 ? (
          <p className="mt-3 text-sm text-stone-500">No rooms have a colour saved yet.</p>
        ) : (
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {summary.topColours.map((colour) => (
              <li key={colour.colorId} className="flex items-center gap-3 rounded-xl border border-stone-100 p-3">
                <span
                  className="h-9 w-9 shrink-0 rounded-lg ring-1 ring-black/10"
                  style={{ backgroundColor: colour.hex }}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-stone-900">{colour.name}</p>
                  <p className="text-xs text-stone-500">{colour.hex}</p>
                </div>
                <span className="text-sm font-semibold text-stone-900">{colour.count}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
