import { useState } from 'react'
import AdminCatalogue from './admin/AdminCatalogue'
import AdminManage from './admin/AdminManage'
import AdminOverview from './admin/AdminOverview'

type Tab = 'overview' | 'colours' | 'patterns' | 'settings' | 'users' | 'feedback'

const TABS: { value: Tab; label: string }[] = [
  { value: 'overview', label: 'Overview' },
  { value: 'colours', label: 'Colours' },
  { value: 'patterns', label: 'Patterns' },
  { value: 'settings', label: 'Settings' },
  { value: 'users', label: 'Users' },
  { value: 'feedback', label: 'Feedback' },
]

const tabButton = (active: boolean) =>
  `rounded-full px-4 py-2 text-sm font-semibold transition duration-200 ${
    active ? 'bg-brand-600 text-white shadow-sm' : 'border border-stone-200 bg-white text-stone-700 hover:border-brand-200 hover:bg-brand-50'
  }`

export default function AdminPage() {
  const [tab, setTab] = useState<Tab>('overview')

  return (
    <div>
      <h1 className="font-display text-3xl font-semibold tracking-tight text-stone-900">Admin</h1>
      <p className="mt-2 text-sm text-stone-500">
        Manage the colour catalogue, patterns, settings, users, feedback and usage numbers.
      </p>

      <div className="mt-5 flex flex-wrap gap-2">
        {TABS.map((item) => (
          <button
            key={item.value}
            type="button"
            className={tabButton(tab === item.value)}
            onClick={() => setTab(item.value)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {tab === 'overview' && <AdminOverview />}
        {tab === 'colours' && <AdminCatalogue mode="colours" />}
        {tab === 'patterns' && <AdminCatalogue mode="patterns" />}
        {tab === 'settings' && <AdminManage mode="settings" />}
        {tab === 'users' && <AdminManage mode="users" />}
        {tab === 'feedback' && <AdminManage mode="feedback" />}
      </div>
    </div>
  )
}
