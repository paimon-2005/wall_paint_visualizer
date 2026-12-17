import { Link } from 'react-router-dom'
import { useSettings } from '../lib/useSettings'

interface LogoProps {
  inverted?: boolean
  className?: string
}

export default function Logo({ inverted = false, className = '' }: LogoProps) {
  const settings = useSettings()
  const siteName = settings?.siteName ?? 'Smart Wall Paint'

  return (
    <Link
      to="/"
      className={`group inline-flex items-center gap-2.5 whitespace-nowrap font-display text-lg font-semibold tracking-tight transition ${
        inverted ? 'text-white' : 'text-stone-900'
      } ${className}`}
    >
      <span
        className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand-400 via-brand-500 to-brand-700 text-white transition duration-300 group-hover:scale-105 group-hover:rotate-[-4deg]"
        style={{ boxShadow: '0 8px 18px -6px rgba(140, 69, 49, 0.65)' }}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-5 w-5"
          aria-hidden="true"
        >
          <rect x="3" y="4" width="12" height="6" rx="2" />
          <path d="M15 7h3a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-6a2 2 0 0 0-2 2v1" />
          <rect x="8" y="17" width="4" height="4" rx="1.2" />
        </svg>
      </span>
      {siteName}
    </Link>
  )
}
