import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import { errorMessage } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useSettings } from '../lib/useSettings'

export default function RegisterPage() {
  const { user, register } = useAuth()
  const settings = useSettings()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to="/" replace />

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await register(name, email, password)
      navigate('/', { replace: true })
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout>
      <div className="animate-fade-up">
        <p className="eyebrow">Start free</p>
        <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight text-stone-900">
          Create an account
        </h1>
        <p className="mt-2 text-sm text-stone-500">Save your rooms and try colours as often as you like.</p>

        <div className="card mt-6 p-6 sm:p-7">
          {settings && !settings.allowRegistration ? (
            <p className="rounded-xl border border-amber-100 bg-amber-50 px-3.5 py-3 text-sm text-amber-800">
              New sign ups are closed at the moment. Please try again later.
            </p>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <label className="block text-sm">
                <span className="mb-1.5 block font-semibold text-stone-700">Name</span>
                <input
                  required
                  minLength={2}
                  maxLength={80}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className="input-field"
                  placeholder="Your name"
                  autoComplete="name"
                />
              </label>

              <label className="block text-sm">
                <span className="mb-1.5 block font-semibold text-stone-700">Email</span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="input-field"
                  placeholder="you@example.com"
                  autoComplete="email"
                />
              </label>

              <label className="block text-sm">
                <span className="mb-1.5 block font-semibold text-stone-700">Password</span>
                <input
                  type="password"
                  required
                  minLength={8}
                  maxLength={72}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="input-field"
                  placeholder="At least 8 characters"
                  autoComplete="new-password"
                />
                <span className="mt-1.5 block text-xs text-stone-500">
                  8 to 72 characters, with at least one letter and one number.
                </span>
              </label>

              {error && (
                <p className="rounded-xl border border-red-100 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                  {error}
                </p>
              )}

              <button type="submit" disabled={busy} className="btn-primary w-full py-3">
                {busy ? 'Creating…' : 'Create account'}
              </button>
            </form>
          )}
        </div>

        <p className="mt-5 text-center text-sm text-stone-500">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-brand-700 hover:underline">
            Log in
          </Link>
        </p>

        <p className="mt-3 text-center text-xs text-stone-400">
          <Link to="/" className="hover:text-stone-600 hover:underline">
            ← Back to home
          </Link>
        </p>
      </div>
    </AuthLayout>
  )
}
