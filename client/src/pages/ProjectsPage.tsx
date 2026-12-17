import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, errorMessage } from '../lib/api'
import type { Pagination, Project } from '../types'

const dateFormat = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' })

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([])
  const [pagination, setPagination] = useState<Pagination | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    api
      .get<{ data: { items: Project[]; pagination: Pagination } }>('/projects?limit=24')
      .then((response) => {
        if (!active) return
        setProjects(response.data.data.items)
        setPagination(response.data.data.pagination)
      })
      .catch((caught) => {
        if (active) setError(errorMessage(caught))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const remove = async (project: Project) => {
    if (!window.confirm(`Delete "${project.name}"? The photo is removed too.`)) return
    try {
      await api.delete(`/projects/${project.id}`)
      setProjects((current) => current.filter((item) => item.id !== project.id))
    } catch (caught) {
      setError(errorMessage(caught))
    }
  }

  if (loading) return <p className="py-16 text-center text-sm text-stone-500">Loading your rooms…</p>

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-stone-900">My projects</h1>
          <p className="mt-2 text-sm text-stone-500">
            {pagination ? `${pagination.total} saved room${pagination.total === 1 ? '' : 's'}` : ''}
          </p>
        </div>
        <Link to="/new" className="btn-primary">
          New room
        </Link>
      </div>

      {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      {projects.length === 0 ? (
        <div className="mt-10 rounded-3xl border-2 border-dashed border-stone-300 bg-white/70 p-12 text-center">
          <p className="font-display text-xl font-semibold text-stone-800">No rooms yet.</p>
          <p className="mt-1.5 text-sm text-stone-500">Upload a photo of a room to start your first idea.</p>
          <Link to="/new" className="btn-secondary mt-5">
            Upload your first photo
          </Link>
        </div>
      ) : (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <li
              key={project.id}
              className="group card overflow-hidden transition duration-300 hover:-translate-y-1"
            >
              <Link to={`/editor/${project.id}`} className="block overflow-hidden">
                <img
                  src={project.image.url}
                  alt={project.name}
                  className="h-44 w-full bg-stone-100 object-cover transition duration-500 group-hover:scale-105"
                />
              </Link>
              <div className="p-4">
                <Link to={`/editor/${project.id}`} className="font-medium text-stone-900 hover:underline">
                  {project.name}
                </Link>
                <p className="mt-1 text-xs text-stone-500">
                  {project.walls.length} wall{project.walls.length === 1 ? '' : 's'} · updated{' '}
                  {dateFormat.format(new Date(project.updatedAt))}
                </p>
                <div className="mt-3 flex gap-2">
                  <Link
                    to={`/editor/${project.id}`}
                    className="rounded-full border border-stone-200 px-3.5 py-1.5 text-sm font-medium transition hover:bg-stone-100"
                  >
                    Edit
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      void remove(project)
                    }}
                    className="rounded-full border border-stone-200 px-3.5 py-1.5 text-sm font-medium text-red-600 transition hover:bg-red-50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
