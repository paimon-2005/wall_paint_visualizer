import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { useSettings } from '../lib/useSettings'
import Logo from './Logo'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-full px-3.5 py-2 text-sm font-medium transition duration-200 ${
    isActive ? 'bg-stone-900 text-white shadow-sm' : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
  }`

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'U'
  const first = parts[0]?.[0] ?? ''
  const last = parts.length > 1 ? parts[parts.length - 1]?.[0] ?? '' : ''
  return `${first}${last}`.toUpperCase()
}

export default function AppShell() {
  const { user, logout } = useAuth()
  const settings = useSettings()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const siteName = settings?.siteName ?? 'Smart Wall Paint'
  const closeMenu = () => setMenuOpen(false)

  const primaryLinks = user ? (
    <>
      <NavLink to="/new" className={linkClass} onClick={closeMenu}>
        New room
      </NavLink>
      <NavLink to="/projects" className={linkClass} onClick={closeMenu}>
        My projects
      </NavLink>
      <NavLink to="/catalogue" className={linkClass} onClick={closeMenu}>
        Colours
      </NavLink>
      <NavLink to="/favourites" className={linkClass} onClick={closeMenu}>
        Favourites
      </NavLink>
      <NavLink to="/feedback" className={linkClass} onClick={closeMenu}>
        Feedback
      </NavLink>
      {user.role === 'admin' && (
        <NavLink to="/admin" className={linkClass} onClick={closeMenu}>
          Admin
        </NavLink>
      )}
    </>
  ) : (
    <NavLink to="/catalogue" className={linkClass} onClick={closeMenu}>
      Colours &amp; patterns
    </NavLink>
  )

  const accountArea = user ? (
    <>
      <NavLink
        to="/profile"
        title={`${user.name} · My profile`}
        aria-label="My profile"
        onClick={closeMenu}
        className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-100 to-brand-300 text-xs font-bold text-brand-800 ring-2 ring-white transition hover:ring-brand-300"
      >
        {initialsOf(user.name)}
      </NavLink>
      <button
        type="button"
        onClick={() => {
          closeMenu()
          void logout().then(() => navigate('/login'))
        }}
        className="rounded-full border border-stone-200 bg-white px-3.5 py-2 text-sm font-medium text-stone-600 transition hover:border-stone-300 hover:bg-stone-100 hover:text-stone-900"
      >
        Log out
      </button>
    </>
  ) : (
    <>
      <NavLink to="/login" className={linkClass} onClick={closeMenu}>
        Log in
      </NavLink>
      <Link
        to="/register"
        onClick={closeMenu}
        className="rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-brand-700"
        style={{ boxShadow: '0 8px 18px -8px rgba(171, 87, 61, 0.7)' }}
      >
        Sign up free
      </Link>
    </>
  )

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-stone-200/70 bg-stone-50/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Logo />

          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {primaryLinks}
          </nav>

          <div className="hidden items-center gap-2 md:flex">{accountArea}</div>

          <button
            type="button"
            className="grid h-10 w-10 place-items-center rounded-full border border-stone-200 bg-white text-stone-700 transition hover:bg-stone-100 md:hidden"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? (
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            )}
          </button>
        </div>

        {menuOpen && (
          <div className="border-t border-stone-200/70 bg-white/95 px-4 pb-5 pt-3 shadow-lg backdrop-blur-xl md:hidden">
            <nav className="flex flex-col gap-1" aria-label="Mobile">
              {primaryLinks}
            </nav>
            <div className="mt-3 flex items-center gap-2 border-t border-stone-100 pt-3">{accountArea}</div>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        <Outlet />
      </main>

      <footer className="mt-10 border-t border-stone-200/70 bg-white/50">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <p className="font-display text-base font-semibold text-stone-900">{siteName}</p>
            <p className="mt-1 text-xs text-stone-500">
              Visualise paint colours on your own room photos, before you buy paint.
            </p>
          </div>
          <nav className="flex flex-wrap gap-4 text-xs font-medium text-stone-500" aria-label="Footer">
            <Link to="/catalogue" className="transition hover:text-brand-700">
              Colours &amp; patterns
            </Link>
            {user ? (
              <Link to="/projects" className="transition hover:text-brand-700">
                My projects
              </Link>
            ) : (
              <Link to="/register" className="transition hover:text-brand-700">
                Create account
              </Link>
            )}
          </nav>
        </div>
      </footer>
    </div>
  )
}
