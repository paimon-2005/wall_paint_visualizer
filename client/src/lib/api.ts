import axios, { type InternalAxiosRequestConfig } from 'axios'

// Same-origin calls in production, and the Vite dev proxy forwards /api to Express in
// development, so a relative base URL keeps the refresh cookie on one origin.
const baseURL = '/api/v1'

export const api = axios.create({ baseURL, withCredentials: true })

// The access token lives in memory only: a page reload silently refreshes it from the cookie.
let accessToken: string | null = null

export function setAccessToken(token: string | null): void {
  accessToken = token
}

export function getAccessToken(): string | null {
  return accessToken
}

api.interceptors.request.use((config) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`
  return config
})

interface RetriableRequest extends InternalAxiosRequestConfig {
  _retried?: boolean
}

let refreshing: Promise<string | null> | null = null

async function refreshAccessToken(): Promise<string | null> {
  try {
    const response = await axios.post<{ data: { accessToken: string } }>(
      `${baseURL}/auth/refresh`,
      null,
      { withCredentials: true },
    )
    accessToken = response.data.data.accessToken
    return accessToken
  } catch {
    accessToken = null
    return null
  }
}

/** One refresh at a time: parallel 401s share the same request. */
export async function ensureFreshToken(): Promise<string | null> {
  refreshing ??= refreshAccessToken().finally(() => {
    refreshing = null
  })
  return refreshing
}

api.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!axios.isAxiosError(error) || error.response?.status !== 401) throw error

    const config = error.config as RetriableRequest | undefined
    if (!config || config._retried || config.url?.includes('/auth/')) throw error

    config._retried = true
    const token = await ensureFreshToken()
    if (!token) throw error

    config.headers.Authorization = `Bearer ${token}`
    return api(config)
  },
)

export function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const body = error.response?.data as { error?: { message?: string } } | undefined
    if (body?.error?.message) return body.error.message
    if (error.code === 'ERR_NETWORK') return 'Cannot reach the server. Is the API running?'
  }
  return 'Something went wrong. Please try again.'
}
