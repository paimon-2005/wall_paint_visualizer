import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { api, setAccessToken } from './api'
import type { PublicUser } from '../types'

interface AuthContextValue {
  user: PublicUser | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (name: string, email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  applyUser: (user: PublicUser) => void
}

interface AuthResponse {
  data: { user: PublicUser; accessToken: string }
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null)
  const [loading, setLoading] = useState(true)

  // A page reload keeps the session through the httpOnly refresh cookie.
  useEffect(() => {
    let active = true

    api
      .post<AuthResponse>('/auth/refresh')
      .then((response) => {
        if (!active) return
        setAccessToken(response.data.data.accessToken)
        setUser(response.data.data.user)
      })
      .catch(() => {
        if (active) setAccessToken(null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const response = await api.post<AuthResponse>('/auth/login', { email, password })
    setAccessToken(response.data.data.accessToken)
    setUser(response.data.data.user)
  }, [])

  const register = useCallback(async (name: string, email: string, password: string) => {
    const response = await api.post<AuthResponse>('/auth/register', { name, email, password })
    setAccessToken(response.data.data.accessToken)
    setUser(response.data.data.user)
  }, [])

  const logout = useCallback(async () => {
    await api.post('/auth/logout').catch(() => undefined)
    setAccessToken(null)
    setUser(null)
  }, [])

  const applyUser = useCallback((next: PublicUser) => setUser(next), [])

  const value = useMemo<AuthContextValue>(
    () => ({ user, loading, login, register, logout, applyUser }),
    [user, loading, login, register, logout, applyUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
