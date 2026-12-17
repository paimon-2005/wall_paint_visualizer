import type { ReactNode } from 'react'
import Logo from './Logo'

const PANEL_SWATCHES = ['#C26D4F', '#7C8B6F', '#3F5B73', '#D9C3A3', '#8C6A8E', '#E7DFD2']

interface AuthLayoutProps {
  children: ReactNode
}

export default function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-stone-900 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full opacity-40 blur-3xl"
          style={{ background: 'radial-gradient(circle, #d98563, transparent 70%)' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -right-20 h-[28rem] w-[28rem] rounded-full opacity-30 blur-3xl"
          style={{ background: 'radial-gradient(circle, #7c8b6f, transparent 70%)' }}
        />

        <Logo inverted className="relative" />

        <div className="relative">
          <p className="eyebrow border-white/15 bg-white/10 text-brand-100">Your room, repainted in seconds</p>
          <h2 className="mt-5 max-w-md font-display text-4xl font-semibold leading-[1.1] tracking-tight">
            Find the colour your room has been waiting for.
          </h2>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-stone-300">
            Upload a photo, mark each wall, and try colours with the real light and shadow of your own
            room. Save the rooms you love and come back to them any time.
          </p>

          <div className="mt-8 flex items-center gap-3">
            {PANEL_SWATCHES.map((hex) => (
              <span
                key={hex}
                aria-hidden="true"
                className="h-10 w-10 rounded-2xl ring-1 ring-white/20 transition hover:-translate-y-1"
                style={{ backgroundColor: hex }}
              />
            ))}
            <span className="ml-1 text-xs text-stone-300">48 colours to explore</span>
          </div>
        </div>

        <p className="relative text-xs text-stone-400">
          Realistic paint blend · Patterns · Finishes · Before / after compare
        </p>
      </aside>

      <main className="flex min-h-screen flex-col justify-center bg-stone-50/60 px-5 py-10 sm:px-10">
        <div className="mx-auto w-full max-w-md">
          <Logo className="mb-8 lg:hidden" />
          {children}
        </div>
      </main>
    </div>
  )
}
