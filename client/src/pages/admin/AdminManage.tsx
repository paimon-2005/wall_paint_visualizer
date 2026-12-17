import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { api, errorMessage } from '../../lib/api'
import type {
  AppSettings,
  ColorFinish,
  FeedbackItem,
  FeedbackStatus,
  Pagination,
  PublicUser,
} from '../../types'

interface AdminManageProps {
  mode: 'settings' | 'users' | 'feedback'
}

const secondaryButton = 'btn-secondary px-3.5 py-1.5 text-xs'
const primaryButton = 'btn-primary px-4 py-2'
const inputClass = 'input-field'

const FINISHES: ColorFinish[] = ['matte', 'satin', 'gloss', 'metallic']
const STATUSES: FeedbackStatus[] = ['new', 'reviewed', 'resolved']
const STATUS_LABELS: Record<FeedbackStatus, string> = {
  new: 'New',
  reviewed: 'Reviewed',
  resolved: 'Resolved',
}

const dateFormat = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' })

function AdminSettings() {
  const [values, setValues] = useState<AppSettings | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true
    api
      .get<{ data: { values: AppSettings } }>('/settings')
      .then((response) => {
        if (active) setValues(response.data.data.values)
      })
      .catch((caught) => {
        if (active) setError(errorMessage(caught))
      })
    return () => {
      active = false
    }
  }, [])

  const save = async (event: FormEvent) => {
    event.preventDefault()
    if (!values) return
    setSaving(true)
    setError(null)
    setNote(null)
    try {
      const response = await api.patch<{ data: { values: AppSettings } }>('/settings', values)
      setValues(response.data.data.values)
      setNote('Settings saved.')
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setSaving(false)
    }
  }

  if (!values) {
    return error ? (
      <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
    ) : (
      <p className="py-10 text-center text-sm text-stone-500">Loading settings…</p>
    )
  }

  return (
    <form onSubmit={save} className="card max-w-2xl space-y-4 p-6 sm:p-7">
      <label className="block text-sm">
        <span className="mb-1 block font-medium text-stone-700">Site name</span>
        <input
          required
          minLength={2}
          maxLength={80}
          value={values.siteName}
          onChange={(event) => setValues({ ...values, siteName: event.target.value })}
          className={inputClass}
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-stone-700">Max upload size (MB)</span>
          <select
            value={values.maxUploadSizeMb}
            onChange={(event) => setValues({ ...values, maxUploadSizeMb: Number(event.target.value) })}
            className={inputClass}
          >
            {[1, 2, 3, 4, 5].map((size) => (
              <option key={size} value={size}>
                {size} MB
              </option>
            ))}
          </select>
          <span className="mt-1 block text-xs text-stone-500">
            The API still refuses files over 5 MB.
          </span>
        </label>

        <label className="block text-sm">
          <span className="mb-1 block font-medium text-stone-700">Default finish</span>
          <select
            value={values.defaultFinish}
            onChange={(event) =>
              setValues({ ...values, defaultFinish: event.target.value as ColorFinish })
            }
            className={inputClass}
          >
            {FINISHES.map((finish) => (
              <option key={finish} value={finish}>
                {finish}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="block text-sm">
        <span className="flex justify-between font-medium text-stone-700">
          <span>Default pattern strength</span>
          <span>{Math.round(values.defaultPatternOpacity * 100)}%</span>
        </span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={values.defaultPatternOpacity}
          onChange={(event) =>
            setValues({ ...values, defaultPatternOpacity: Number(event.target.value) })
          }
          className="mt-2 w-full accent-stone-900"
        />
      </label>

      <label className="flex items-start gap-2.5 text-sm text-stone-700">
        <input
          type="checkbox"
          checked={values.allowRegistration}
          onChange={(event) => setValues({ ...values, allowRegistration: event.target.checked })}
          className="mt-0.5 h-4 w-4 accent-stone-900"
        />
        <span>
          Allow new sign ups
          <span className="block text-xs text-stone-500">
            When off, the registration form is closed and the API rejects new accounts.
          </span>
        </span>
      </label>

      <label className="flex items-start gap-2.5 text-sm text-stone-700">
        <input
          type="checkbox"
          checked={values.enableAnalytics}
          onChange={(event) => setValues({ ...values, enableAnalytics: event.target.checked })}
          className="mt-0.5 h-4 w-4 accent-stone-900"
        />
        <span>
          Record usage events
          <span className="block text-xs text-stone-500">
            Stores counts for room creates, saves, deletes and PNG downloads. Existing numbers stay.
          </span>
        </span>
      </label>

      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {note && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{note}</p>}

      <button type="submit" disabled={saving} className={primaryButton}>
        {saving ? 'Saving…' : 'Save settings'}
      </button>
    </form>
  )
}

function AdminUsers() {
  const [items, setItems] = useState<PublicUser[]>([])
  const [pagination, setPagination] = useState<Pagination | null>(null)
  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: '10' })
      if (search) params.set('search', search)
      if (role !== 'all') params.set('role', role)
      const response = await api.get<{ data: { items: PublicUser[]; pagination: Pagination } }>(
        `/users?${params.toString()}`,
      )
      setItems(response.data.data.items)
      setPagination(response.data.data.pagination)
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setLoading(false)
    }
  }, [page, search, role])

  useEffect(() => {
    void load()
  }, [load])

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
            placeholder="Search name or email"
            className="w-56 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-stone-900"
          />
          <button type="submit" className={secondaryButton}>
            Search
          </button>
        </form>
        <select
          value={role}
          onChange={(event) => {
            setPage(1)
            setRole(event.target.value)
          }}
          className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm"
          aria-label="Filter by role"
        >
          <option value="all">All roles</option>
          <option value="user">Users</option>
          <option value="admin">Admins</option>
        </select>
      </div>

      {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <div className="card mt-4 overflow-x-auto">
        <table className="w-full min-w-[520px] text-left text-sm">
          <thead className="border-b border-stone-200 text-xs uppercase tracking-wide text-stone-500">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Role</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={3} className="px-4 py-8 text-center text-stone-500">
                  Loading users…
                </td>
              </tr>
            ) : (
              items.map((user) => (
                <tr key={user.id} className="border-b border-stone-100 last:border-0">
                  <td className="px-4 py-2.5 font-medium text-stone-900">{user.name}</td>
                  <td className="px-4 py-2.5 text-stone-600">{user.email}</td>
                  <td className="px-4 py-2.5">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        user.role === 'admin'
                          ? 'bg-stone-900 text-white'
                          : 'bg-stone-100 text-stone-600'
                      }`}
                    >
                      {user.role}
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
            Page {pagination.page} of {pagination.totalPages} · {pagination.total} users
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

function AdminFeedback() {
  const [items, setItems] = useState<FeedbackItem[]>([])
  const [pagination, setPagination] = useState<Pagination | null>(null)
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: '10' })
      if (status !== 'all') params.set('status', status)
      const response = await api.get<{ data: { items: FeedbackItem[]; pagination: Pagination } }>(
        `/feedback?${params.toString()}`,
      )
      setItems(response.data.data.items)
      setPagination(response.data.data.pagination)
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setLoading(false)
    }
  }, [page, status])

  useEffect(() => {
    void load()
  }, [load])

  const changeStatus = async (item: FeedbackItem, next: FeedbackStatus) => {
    setError(null)
    try {
      await api.patch(`/feedback/${item.id}`, { status: next })
      setItems((current) =>
        current.map((row) => (row.id === item.id ? { ...row, status: next } : row)),
      )
    } catch (caught) {
      setError(errorMessage(caught))
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={status}
          onChange={(event) => {
            setPage(1)
            setStatus(event.target.value)
          }}
          className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm"
          aria-label="Filter by status"
        >
          <option value="all">All statuses</option>
          {STATUSES.map((item) => (
            <option key={item} value={item}>
              {STATUS_LABELS[item]}
            </option>
          ))}
        </select>
      </div>

      {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      {loading ? (
        <p className="py-10 text-center text-sm text-stone-500">Loading feedback…</p>
      ) : items.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-stone-500">
          No feedback matches this filter.
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {items.map((item) => {
            const author = typeof item.user === 'object' && item.user ? item.user : null
            return (
              <li key={item.id} className="card p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-sm">
                    <span className="font-medium text-stone-900">{author?.name ?? 'Unknown user'}</span>
                    <span className="text-stone-500"> · {author?.email ?? 'no email'}</span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-stone-500">
                    <span className="text-amber-500" aria-label={`${item.rating} out of 5`}>
                      {'★'.repeat(item.rating)}
                    </span>
                    {dateFormat.format(new Date(item.createdAt))}
                    <select
                      value={item.status}
                      onChange={(event) => {
                        void changeStatus(item, event.target.value as FeedbackStatus)
                      }}
                      aria-label="Feedback status"
                      className="rounded-lg border border-stone-300 bg-white px-2 py-1 text-xs text-stone-700"
                    >
                      {STATUSES.map((option) => (
                        <option key={option} value={option}>
                          {STATUS_LABELS[option]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <p className="mt-2 whitespace-pre-line text-sm text-stone-700">{item.message}</p>
              </li>
            )
          })}
        </ul>
      )}

      {pagination && pagination.totalPages > 1 && (
        <div className="mt-3 flex items-center justify-between text-sm text-stone-600">
          <span>
            Page {pagination.page} of {pagination.totalPages} · {pagination.total} messages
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

export default function AdminManage({ mode }: AdminManageProps) {
  if (mode === 'settings') return <AdminSettings />
  if (mode === 'users') return <AdminUsers />
  return <AdminFeedback />
}
