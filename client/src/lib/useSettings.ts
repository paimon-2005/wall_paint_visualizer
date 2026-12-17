import { useEffect, useState } from 'react'
import { api } from './api'
import type { AppSettings } from '../types'

/** Public application settings: site name, upload limit, defaults and feature flags. */
export function useSettings(): AppSettings | null {
  const [settings, setSettings] = useState<AppSettings | null>(null)

  useEffect(() => {
    let active = true
    api
      .get<{ data: { values: AppSettings } }>('/settings')
      .then((response) => {
        if (active) setSettings(response.data.data.values)
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [])

  return settings
}
