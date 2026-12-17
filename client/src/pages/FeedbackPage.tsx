import { useEffect, useState, type FormEvent } from 'react'
import { api, errorMessage } from '../lib/api'
import type { FeedbackItem, FeedbackStatus } from '../types'

const statusStyle: Record<FeedbackStatus, string> = {
  new: 'bg-amber-100 text-amber-800',
  reviewed: 'bg-sky-100 text-sky-800',
  resolved: 'bg-emerald-100 text-emerald-800',
}

const dateFormat = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' })

export default function FeedbackPage() {
  const [message, setMessage] = useState('')
  const [rating, setRating] = useState(0)
  const [items, setItems] = useState<FeedbackItem[]>([])
  const [error, setError] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let active = true
    api
      .get<{ data: { items: FeedbackItem[] } }>('/feedback/me')
      .then((response) => {
        if (active) setItems(response.data.data.items)
      })
      .catch((caught) => {
        if (active) setError(errorMessage(caught))
      })
    return () => {
      active = false
    }
  }, [])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setError(null)
    setNote(null)
    try {
      const response = await api.post<{ data: { feedback: FeedbackItem } }>('/feedback', {
        message: message.trim(),
        rating,
      })
      setItems((current) => [response.data.data.feedback, ...current])
      setMessage('')
      setRating(0)
      setNote('Thank you. Your feedback was sent to the team.')
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="font-display text-3xl font-semibold tracking-tight text-stone-900">Feedback</h1>
      <p className="mt-2 text-sm text-stone-500">Tell us what works and what you would like to see next.</p>

      <form onSubmit={submit} className="card mt-6 space-y-4 p-6 sm:p-7">
        <div>
          <span className="mb-1.5 block text-sm font-medium text-stone-700">Rating</span>
          <div className="flex gap-1.5">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setRating(value)}
                aria-label={`${value} out of 5`}
                aria-pressed={rating === value}
                className={`grid h-9 w-9 place-items-center rounded-lg border text-base transition ${
                  value <= rating
                    ? 'border-amber-300 bg-amber-50 text-amber-500'
                    : 'border-stone-200 text-stone-300 hover:bg-stone-100'
                }`}
              >
                ★
              </button>
            ))}
          </div>
        </div>

        <label className="block text-sm">
          <span className="mb-1 block font-medium text-stone-700">Message</span>
          <textarea
            required
            minLength={10}
            maxLength={1000}
            rows={4}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            className="input-field resize-y"
            placeholder="What did you like? What was hard to use?"
          />
          <span className="mt-1 block text-right text-xs text-stone-400">{message.length}/1000</span>
        </label>

        {error && <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{error}</p>}
        {note && <p className="rounded-xl bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700">{note}</p>}

        <button
          type="submit"
          disabled={busy || rating === 0 || message.trim().length < 10}
          className="btn-primary"
        >
          {busy ? 'Sending…' : 'Send feedback'}
        </button>
      </form>

      {items.length > 0 && (
        <section className="mt-8">
          <h2 className="font-display text-2xl font-semibold text-stone-900">Your messages</h2>
          <ul className="mt-3 space-y-3">
            {items.map((item) => (
              <li key={item.id} className="card p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
                  <span aria-label={`${item.rating} out of 5`} className="text-amber-500">
                    {'★'.repeat(item.rating)}
                    <span className="text-stone-300">{'★'.repeat(5 - item.rating)}</span>
                  </span>
                  <span className="flex items-center gap-2">
                    <span className={`rounded-full px-2 py-0.5 font-medium capitalize ${statusStyle[item.status]}`}>
                      {item.status}
                    </span>
                    {dateFormat.format(new Date(item.createdAt))}
                  </span>
                </div>
                <p className="mt-2 whitespace-pre-line text-sm text-stone-700">{item.message}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
