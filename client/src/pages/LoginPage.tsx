import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import { errorMessage } from '../lib/api'
import { useAuth } from '../lib/auth'

export default function LoginPage() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const from = (location.state as { from?: string } | null)?.from ?? '/'

  if (user) return <Navigate to={from} replace />

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await login(email, password)
      navigate(from, { replace: true })
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout>
      <div className="animate-fade-up">
        <p className="eyebrow">Welcome back</p>
        <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight text-stone-900">Log in</h1>
        <p className="mt-2 text-sm text-stone-500">Your saved rooms and favourite colours live here.</p>

        <form onSubmit={submit} className="card mt-6 space-y-4 p-6 sm:p-7">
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
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="input-field"
              placeholder="Your password"
              autoComplete="current-password"
            />
          </label>

          {error && (
            <p className="rounded-xl border border-red-100 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </p>
          )}

          <button type="submit" disabled={busy} className="btn-primary w-full py-3">
            {busy ? 'Logging in…' : 'Log in'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-stone-500">
          No account?{' '}
          <Link to="/register" className="font-semibold text-brand-700 hover:underline">
            Create one free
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
