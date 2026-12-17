import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { useSettings } from '../lib/useSettings'

const swatches = ['#C26D4F', '#7C8B6F', '#3F5B73', '#D9C3A3', '#8C6A8E', '#E7DFD2', '#41564B', '#B98B5E', '#A2543C', '#93A48B', '#2F4858', '#E9C9B4']

const steps = [
  {
    title: 'Upload a photo',
    text: 'Drop in a JPG or PNG of your room. The photo stays private in your own account.',
  },
  {
    title: 'Mark each wall',
    text: 'Brush over a wall or click its corners to draw a polygon. Every wall is painted on its own.',
  },
  {
    title: 'Try colours and compare',
    text: 'Pick from the catalogue, add a pattern, set the finish, then drag the before/after divider.',
  },
  {
    title: 'Save and download',
    text: 'Save the room to come back later, or download a full size PNG to share with others.',
  },
]

const features = [
  {
    title: 'Realistic blend',
    text: 'Multiply and overlay modes keep the light, shadow and texture of your original photo.',
    icon: (
      <>
        <circle cx="9" cy="12" r="5" />
        <circle cx="15" cy="12" r="5" />
      </>
    ),
  },
  {
    title: 'Patterns and finishes',
    text: 'Add wallpaper patterns and choose matte, satin, gloss or metallic paint.',
    icon: (
      <>
        <path d="M4 6h16v4H4zM4 14h16v4H4z" />
        <path d="M8 6v4M16 14v4" />
      </>
    ),
  },
  {
    title: 'Before and after',
    text: 'Drag the divider to compare the old wall with the new colour in real time.',
    icon: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="M12 5v14M8 10l-2 2 2 2M16 10l2 2-2 2" />
      </>
    ),
  },
  {
    title: 'One colour per wall',
    text: 'Select a single wall and change only that wall, so an accent wall is easy to try.',
    icon: (
      <>
        <path d="M4 20V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v14" />
        <path d="M9 20v-7h6v7" />
      </>
    ),
  },
  {
    title: 'Download a PNG',
    text: 'Export the finished room in full size, ready to share with family or your painter.',
    icon: (
      <>
        <path d="M12 4v11M8 11l4 4 4-4" />
        <path d="M5 19h14" />
      </>
    ),
  },
  {
    title: 'Saved rooms',
    text: 'Keep your projects and favourite colours in one place and pick up where you left off.',
    icon: (
      <>
        <path d="M6 4h12a1 1 0 0 1 1 1v15l-7-4-7 4V5a1 1 0 0 1 1-1z" />
      </>
    ),
  },
]

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

export default function HomePage() {
  const { user } = useAuth()
  const settings = useSettings()

  return (
    <div>
      <section className="relative overflow-hidden rounded-[2.25rem] border border-stone-200/70 bg-white/75 px-5 py-12 shadow-[0_30px_80px_-40px_rgba(33,28,24,0.35)] backdrop-blur sm:px-10 lg:px-14 lg:py-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full opacity-50 blur-3xl"
          style={{ background: 'radial-gradient(circle, #f0c9b7, transparent 70%)' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -left-20 h-80 w-80 rounded-full opacity-40 blur-3xl"
          style={{ background: 'radial-gradient(circle, #cfd8c4, transparent 70%)' }}
        />

        <div className="relative grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="animate-fade-up">
            <p className="eyebrow">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-500" aria-hidden="true" />
              {settings?.siteName ?? 'Smart Wall Paint'} · Virtual visualiser
            </p>
            <h1 className="mt-5 font-display text-4xl font-semibold leading-[1.05] tracking-tight text-stone-900 sm:text-5xl lg:text-[3.6rem]">
              See your room in a new colour,
              <span className="block italic text-brand-600">before you buy the paint.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-stone-600">
              Upload a photo of your room, mark the walls, and try colours from the catalogue. The paint
              blends with your own lighting, patterns and finishes add texture, and a before/after
              divider shows the difference at a glance.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              {user ? (
                <Link to="/new" className="btn-primary px-6 py-3">
                  Start a room
                  <Icon>
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </Icon>
                </Link>
              ) : (
                <Link to="/register" className="btn-primary px-6 py-3">
                  Create a free account
                  <Icon>
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </Icon>
                </Link>
              )}
              <Link to="/catalogue" className="btn-secondary px-6 py-3">
                Browse colours and patterns
              </Link>
            </div>

            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4">
              {[
                { value: '48', label: 'Paint colours' },
                { value: '12', label: 'Patterns' },
                { value: '4', label: 'Finishes' },
              ].map((item) => (
                <div key={item.label} className="rounded-2xl border border-stone-200/80 bg-white/80 px-4 py-3">
                  <dt className="order-2 mt-0.5 text-xs font-medium text-stone-500">{item.label}</dt>
                  <dd className="font-display text-2xl font-semibold text-stone-900">{item.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="relative animate-fade-up" style={{ animationDelay: '120ms' }}>
            <div
              aria-hidden="true"
              className="absolute -inset-4 -z-10 rounded-[2.5rem] bg-gradient-to-br from-brand-100 via-stone-100 to-[#dfe6d6] opacity-80 blur-xl"
            />

            <div className="relative overflow-hidden rounded-[1.9rem] border border-white/60 bg-stone-900 p-2.5 shadow-2xl">
              <div className="relative aspect-[5/4] overflow-hidden rounded-[1.4rem] bg-[#e8dccd]">
                {/* Unpainted side */}
                <div className="absolute inset-0 bg-[linear-gradient(140deg,#f1e8dc_0%,#ded0be_55%,#c8b5a0_100%)]">
                  <div className="absolute left-[12%] top-[16%] h-[30%] w-[26%] rounded-md border-[5px] border-stone-700/50 bg-white/25" />
                  <div className="absolute bottom-0 right-[8%] h-[32%] w-[38%] rounded-t-2xl bg-stone-700/30" />
                </div>

                {/* Painted side */}
                <div className="absolute inset-y-0 right-0 w-1/2 overflow-hidden border-l-2 border-white/80 bg-[linear-gradient(140deg,#d98563_0%,#c26d4f_55%,#9f5239_100%)]">
                  <div className="absolute inset-0 opacity-25 [background-image:repeating-linear-gradient(45deg,rgba(255,255,255,0.35)_0px,rgba(255,255,255,0.35)_1px,transparent_1px,transparent_10px)]" />
                  <div className="absolute left-[20%] top-[16%] h-[30%] w-[48%] rounded-md border-[5px] border-stone-900/30 bg-white/15" />
                  <div className="absolute bottom-0 left-[18%] h-[32%] w-[64%] rounded-t-2xl bg-stone-900/25" />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0"
                    style={{ background: 'linear-gradient(120deg, rgba(255,255,255,0.24), transparent 42%)' }}
                  />
                </div>

                {/* Divider handle */}
                <div className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-white/90 shadow">
                  <span className="absolute left-1/2 top-1/2 grid h-9 w-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-stone-800 shadow-lg">
                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M9 7l-5 5 5 5M15 7l5 5-5 5" />
                    </svg>
                  </span>
                </div>

                <span className="absolute left-3 top-3 rounded-full bg-white/85 px-3 py-1 text-[11px] font-semibold text-stone-700 shadow backdrop-blur">
                  Before
                </span>
                <span className="absolute right-3 top-3 rounded-full bg-stone-900/70 px-3 py-1 text-[11px] font-semibold text-white shadow backdrop-blur">
                  After
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 px-3 pb-1 pt-3 text-white">
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold">Terracotta Clay · Satin finish</p>
                  <p className="text-[11px] text-stone-400">Living room · Wall 1 selected</p>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  {['#C26D4F', '#7C8B6F', '#3F5B73', '#D9C3A3'].map((hex, index) => (
                    <span
                      key={hex}
                      aria-hidden="true"
                      className={`h-5 w-5 rounded-full ring-2 ${index === 0 ? 'ring-white' : 'ring-white/20'}`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="animate-float-slow absolute -bottom-5 -left-4 hidden rounded-2xl border border-stone-200/80 bg-white/95 px-4 py-3 shadow-xl backdrop-blur sm:block">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">Compare</p>
              <p className="mt-0.5 text-sm font-semibold text-stone-900">Drag to reveal the old wall</p>
            </div>

            <div className="absolute -right-3 -top-5 hidden rotate-3 rounded-2xl border border-stone-200/80 bg-white/95 px-4 py-2.5 shadow-xl backdrop-blur sm:block">
              <p className="text-sm font-semibold text-stone-900">12 patterns</p>
              <p className="text-[11px] text-stone-500">Linen, chevron, brick and more</p>
            </div>
          </div>
        </div>
      </section>

      <section className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-3xl border border-stone-200/80 bg-white/70 px-5 py-4 backdrop-blur">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-stone-500">Explore the palette</p>
        <div className="flex flex-1 flex-wrap items-center gap-2">
          {swatches.map((hex) => (
            <span
              key={hex}
              aria-hidden="true"
              title={hex}
              className="h-8 w-8 rounded-full ring-1 ring-black/10 transition duration-200 hover:-translate-y-1 hover:scale-110"
              style={{ backgroundColor: hex }}
            />
          ))}
        </div>
        <Link to="/catalogue" className="text-sm font-semibold text-brand-700 hover:underline">
          See all colours →
        </Link>
      </section>

      <section className="mt-20">
        <div className="max-w-2xl">
          <p className="eyebrow">How it works</p>
          <h2 className="mt-4 font-display text-3xl font-semibold tracking-tight text-stone-900 sm:text-4xl">
            From photo to finished room in four simple steps.
          </h2>
        </div>

        <ol className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => (
            <li key={step.title} className="card group relative p-6 transition duration-300 hover:-translate-y-1">
              <div className="flex items-center justify-between">
                <span className="grid h-10 w-10 place-items-center rounded-2xl bg-brand-50 font-display text-lg font-semibold text-brand-700 ring-1 ring-brand-100">
                  {index + 1}
                </span>
                <span className="h-px w-10 bg-stone-200 transition group-hover:bg-brand-300" aria-hidden="true" />
              </div>
              <h3 className="mt-5 text-base font-bold text-stone-900">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-stone-600">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="eyebrow">Made for real rooms</p>
            <h2 className="mt-4 font-display text-3xl font-semibold tracking-tight text-stone-900 sm:text-4xl">
              Everything you need to choose with confidence.
            </h2>
          </div>
          <Link to="/catalogue" className="btn-secondary">
            Browse the catalogue
          </Link>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <article key={feature.title} className="card group p-6 transition duration-300 hover:-translate-y-1">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-stone-900 text-white transition duration-300 group-hover:bg-brand-600">
                <Icon>{feature.icon}</Icon>
              </span>
              <h3 className="mt-4 text-base font-bold text-stone-900">{feature.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-stone-600">{feature.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="relative mt-20 overflow-hidden rounded-[2.25rem] bg-stone-900 px-6 py-12 text-white sm:px-12 lg:px-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-24 h-80 w-80 rounded-full opacity-50 blur-3xl"
          style={{ background: 'radial-gradient(circle, #d98563, transparent 70%)' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 left-1/3 h-72 w-72 rounded-full opacity-30 blur-3xl"
          style={{ background: 'radial-gradient(circle, #7c8b6f, transparent 70%)' }}
        />

        <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-200">Free to start</p>
            <h2 className="mt-3 font-display text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
              Ready to find your next wall colour?
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-stone-300">
              Upload a room photo, try as many colours as you like, and keep your favourite ideas saved
              for later.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {user ? (
              <Link
                to="/new"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-stone-900 transition hover:-translate-y-0.5 hover:bg-brand-50"
              >
                Start a room
                <Icon>
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </Icon>
              </Link>
            ) : (
              <Link
                to="/register"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-stone-900 transition hover:-translate-y-0.5 hover:bg-brand-50"
              >
                Create a free account
                <Icon>
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </Icon>
              </Link>
            )}
            <Link
              to="/catalogue"
              className="inline-flex items-center justify-center rounded-full border border-white/25 px-6 py-3 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-white/10"
            >
              Explore colours
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
