import { useEffect, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, errorMessage } from '../lib/api'
import { useSettings } from '../lib/useSettings'
import type { Project, UploadResult } from '../types'

const ALLOWED = ['image/jpeg', 'image/png']

function nameFromFile(fileName: string): string {
  return fileName.replace(/\.[^.]+$/, '').slice(0, 80) || 'My room'
}

export default function NewProjectPage() {
  const navigate = useNavigate()
  const settings = useSettings()
  const maxMb = settings?.maxUploadSizeMb ?? 5
  const maxBytes = maxMb * 1024 * 1024
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    if (!file) {
      setPreview(null)
      return
    }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  const acceptFile = (candidate: File | undefined) => {
    setError(null)
    if (!candidate) return
    if (!ALLOWED.includes(candidate.type)) {
      setError('Choose a JPG or PNG photo.')
      return
    }
    if (candidate.size > maxBytes) {
      setError(`The photo must be ${maxMb} MB or smaller.`)
      return
    }
    setFile(candidate)
    setName(nameFromFile(candidate.name))
  }

  const onDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault()
    acceptFile(event.dataTransfer.files[0])
  }

  const onPick = (event: ChangeEvent<HTMLInputElement>) => {
    acceptFile(event.target.files?.[0])
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!file) return

    setBusy(true)
    setError(null)
    setProgress(0)

    try {
      const form = new FormData()
      form.append('image', file)
      const uploaded = await api.post<{ data: { upload: UploadResult } }>('/uploads', form, {
        onUploadProgress: (event) => {
          if (!event.total) return
          setProgress(Math.round((event.loaded / event.total) * 100))
        },
      })

      const created = await api.post<{ data: { project: Project } }>('/projects', {
        name: name.trim(),
        imageUrl: uploaded.data.data.upload.url,
      })

      navigate(`/editor/${created.data.data.project.id}`)
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-display text-3xl font-semibold tracking-tight text-stone-900">Start a room</h1>
      <p className="mt-2 text-sm text-stone-500">
        Upload a photo of your room, then select the walls you want to paint.
      </p>

      <form onSubmit={submit} className="mt-6 space-y-5">
        <label
          onDragOver={(event) => event.preventDefault()}
          onDrop={onDrop}
          className="flex min-h-72 cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-dashed border-stone-300 bg-white/80 p-8 text-center transition duration-200 hover:border-brand-400 hover:bg-brand-50/40"
        >
          <input ref={inputRef} type="file" accept="image/jpeg,image/png" className="hidden" onChange={onPick} />

          {preview ? (
            <img src={preview} alt="Your room" className="max-h-72 rounded-lg object-contain" />
          ) : (
            <>
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-600 ring-1 ring-brand-100">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-7 w-7" aria-hidden="true">
                  <path d="M12 16V4M7 9l5-5 5 5M5 20h14" />
                </svg>
              </span>
              <span className="mt-4 text-base font-semibold text-stone-800">Drop a photo here, or click to choose</span>
              <span className="mt-1 text-sm text-stone-500">JPG or PNG, up to {maxMb} MB</span>
            </>
          )}
        </label>

        {file && (
          <div className="flex items-center justify-between text-sm text-stone-600">
            <span className="truncate">
              {file.name} · {(file.size / 1024 / 1024).toFixed(1)} MB
            </span>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="rounded-full border border-stone-200 px-3.5 py-1.5 transition hover:bg-stone-100"
            >
              Change photo
            </button>
          </div>
        )}

        <label className="block text-sm">
          <span className="mb-1 block font-medium text-stone-700">Project name</span>
          <input
            required
            minLength={2}
            maxLength={80}
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="input-field"
            placeholder="Living room"
          />
        </label>

        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        {busy && progress > 0 && progress < 100 && (
          <div className="h-2 overflow-hidden rounded-full bg-stone-200">
            <div className="h-full bg-brand-500 transition-all" style={{ width: `${progress}%` }} />
          </div>
        )}

        <button
          type="submit"
          disabled={!file || busy || name.trim().length < 2}
          className="btn-primary w-full py-3"
        >
          {busy ? 'Uploading…' : 'Open in editor'}
        </button>
      </form>
    </div>
  )
}
