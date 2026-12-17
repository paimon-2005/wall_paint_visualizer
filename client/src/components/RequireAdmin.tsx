import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/auth'

export default function RequireAdmin({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return <p className="py-24 text-center text-sm text-stone-500">Loading your session…</p>
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  if (user.role !== 'admin') {
    return (
      <div className="py-16 text-center">
        <h1 className="text-xl font-semibold text-stone-900">Admin access only</h1>
        <p className="mt-2 text-sm text-stone-500">Your account does not have permission to open this page.</p>
      </div>
    )
  }

  return <>{children}</>
}
