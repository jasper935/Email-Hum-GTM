'use client'

import type { ContactRecord } from '@/types/contacts'

function formatDate(iso: string): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function SignalBadge({ type }: { type: ContactRecord['signalType'] }) {
  const colors: Record<ContactRecord['signalType'], string> = {
    Meeting: 'bg-purple-100 text-purple-700',
    Email: 'bg-blue-100 text-blue-700',
    Both: 'bg-green-100 text-green-700',
  }
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${colors[type]}`}>
      {type}
    </span>
  )
}

interface Props {
  contacts: ContactRecord[]
  loading: boolean
  onRefresh: () => void
}

export function ContactTable({ contacts, loading, onRefresh }: Props) {
  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-gray-500">
          {contacts.length} external contact{contacts.length !== 1 ? 's' : ''} in the last 2 weeks
        </p>
        <button
          onClick={onRefresh}
          disabled={loading}
          className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors flex items-center gap-2"
        >
          {loading ? (
            <>
              <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Refreshing…
            </>
          ) : (
            'Refresh'
          )}
        </button>
      </div>

      {loading && contacts.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-gray-400">
          <svg className="animate-spin w-8 h-8 mb-3" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <p>Loading contacts…</p>
        </div>
      ) : contacts.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p className="text-lg">No external contacts found in the last 2 weeks.</p>
          <p className="text-sm mt-1">Try refreshing or check your Google Calendar/Gmail permissions.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-gray-200 shadow-sm">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-600 uppercase text-xs tracking-wider">
              <tr>
                <th className="px-4 py-3 text-left">Name</th>
                <th className="px-4 py-3 text-left">Email</th>
                <th className="px-4 py-3 text-left">Last Contact</th>
                <th className="px-4 py-3 text-left">Signal</th>
                <th className="px-4 py-3 text-center">Meetings</th>
                <th className="px-4 py-3 text-center">Emails</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {contacts.map((c) => (
                <tr key={c.email} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 font-medium text-gray-900">
                    {c.name ?? <span className="text-gray-400 font-normal italic">Unknown</span>}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{c.email}</td>
                  <td className="px-4 py-3 text-gray-700 font-medium">
                    {formatDate(c.lastContactDate)}
                  </td>
                  <td className="px-4 py-3">
                    <SignalBadge type={c.signalType} />
                  </td>
                  <td className="px-4 py-3 text-center">
                    {c.meetingCount > 0 ? (
                      <span className="font-semibold text-purple-700">{c.meetingCount}</span>
                    ) : (
                      <span className="text-gray-300">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center">
                    {c.emailCount > 0 ? (
                      <span className="font-semibold text-blue-700">{c.emailCount}</span>
                    ) : (
                      <span className="text-gray-300">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
