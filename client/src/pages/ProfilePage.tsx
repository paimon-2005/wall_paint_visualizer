import { useState, type FormEvent } from 'react'
import { api, errorMessage } from '../lib/api'
import { useAuth } from '../lib/auth'
import type { PublicUser } from '../types'

export default function ProfilePage() {
  const { user, applyUser } = useAuth()
  const [name, setName] = useState(user?.name ?? '')
  const [nameNote, setNameNote] = useState<string | null>(null)
  const [nameError, setNameError] = useState<string | null>(null)
  const [nameBusy, setNameBusy] = useState(false)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [passwordNote, setPasswordNote] = useState<string | null>(null)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [passwordBusy, setPasswordBusy] = useState(false)

  if (!user) return null

  const saveName = async (event: FormEvent) => {
    event.preventDefault()
    setNameBusy(true)
    setNameError(null)
    setNameNote(null)
    try {
      const response = await api.patch<{ data: { user: PublicUser } }>('/users/me', { name: name.trim() })
      applyUser(response.data.data.user)
      setNameNote('Name saved.')
    } catch (caught) {
      setNameError(errorMessage(caught))
    } finally {
      setNameBusy(false)
    }
  }

  const savePassword = async (event: FormEvent) => {
    event.preventDefault()
    setPasswordBusy(true)
    setPasswordError(null)
    setPasswordNote(null)
    try {
      await api.patch('/users/me', { currentPassword, newPassword })
      setCurrentPassword('')
      setNewPassword('')
      setPasswordNote('Password changed. Your other sessions were signed out.')
    } catch (caught) {
      setPasswordError(errorMessage(caught))
    } finally {
      setPasswordBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="font-display text-3xl font-semibold tracking-tight text-stone-900">My profile</h1>
      <p className="mt-2 text-sm text-stone-500">
        {user.email} · {user.role === 'admin' ? 'Admin' : 'Member'}
      </p>

      <form onSubmit={saveName} className="card mt-6 space-y-4 p-6 sm:p-7">
        <h2 className="text-base font-bold text-stone-900">Name</h2>
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-stone-700">Display name</span>
          <input
            required
            minLength={2}
            maxLength={80}
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="input-field"
          />
        </label>
        {nameError && <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{nameError}</p>}
        {nameNote && <p className="rounded-xl bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700">{nameNote}</p>}
        <button type="submit" disabled={nameBusy || name.trim().length < 2} className="btn-primary">
          {nameBusy ? 'Saving…' : 'Save name'}
        </button>
      </form>

      <form onSubmit={savePassword} className="card mt-5 space-y-4 p-6 sm:p-7">
        <h2 className="text-base font-bold text-stone-900">Change password</h2>
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-stone-700">Current password</span>
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            className="input-field"
            autoComplete="current-password"
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-stone-700">New password</span>
          <input
            type="password"
            required
            minLength={8}
            maxLength={72}
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            className="input-field"
            autoComplete="new-password"
          />
          <span className="mt-1 block text-xs text-stone-500">
            8 to 72 characters, with at least one letter and one number.
          </span>
        </label>
        {passwordError && <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{passwordError}</p>}
        {passwordNote && (
          <p className="rounded-xl bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700">{passwordNote}</p>
        )}
        <button
          type="submit"
          disabled={passwordBusy || newPassword.length < 8 || currentPassword.length === 0}
          className="btn-primary"
        >
          {passwordBusy ? 'Changing…' : 'Change password'}
        </button>
      </form>
    </div>
  )
}
