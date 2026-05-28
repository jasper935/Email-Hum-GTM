import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/authOptions'
import { fetchCalendarContacts } from '@/lib/googleCalendar'
import { fetchGmailContacts } from '@/lib/googleGmail'
import type { ContactRecord } from '@/types/contacts'

export type { ContactRecord }

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.accessToken) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const [calendarContacts, gmailContacts] = await Promise.all([
    fetchCalendarContacts(session.accessToken),
    fetchGmailContacts(session.accessToken),
  ])

  const map = new Map<string, ContactRecord>()

  function getOrCreate(email: string, name?: string): ContactRecord {
    if (!map.has(email)) {
      map.set(email, {
        email,
        name,
        lastContactDate: '',
        meetingCount: 0,
        emailCount: 0,
        signalType: 'Email',
      })
    }
    const record = map.get(email)!
    if (name && !record.name) record.name = name
    return record
  }

  for (const c of calendarContacts) {
    const record = getOrCreate(c.email, c.name)
    record.meetingCount++
    if (!record.lastMeetingDate || c.date > record.lastMeetingDate) {
      record.lastMeetingDate = c.date
    }
  }

  for (const c of gmailContacts) {
    const record = getOrCreate(c.email, c.name)
    record.emailCount++
    if (!record.lastEmailDate || c.date > record.lastEmailDate) {
      record.lastEmailDate = c.date
    }
  }

  for (const record of map.values()) {
    const dates = [record.lastMeetingDate, record.lastEmailDate].filter(Boolean) as string[]
    record.lastContactDate = dates.sort().at(-1) ?? ''

    if (record.meetingCount > 0 && record.emailCount > 0) {
      record.signalType = 'Both'
    } else if (record.meetingCount > 0) {
      record.signalType = 'Meeting'
    } else {
      record.signalType = 'Email'
    }
  }

  const sorted = [...map.values()].sort((a, b) =>
    b.lastContactDate.localeCompare(a.lastContactDate)
  )

  return NextResponse.json(sorted)
}
