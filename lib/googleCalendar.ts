import { google } from 'googleapis'

export interface CalendarContact {
  email: string
  name?: string
  date: string // ISO date string of the event
}

const HUM_DOMAIN = '@humcapital.com'
const NOISE_PREFIXES = ['noreply', 'no-reply', 'mailer-daemon', 'notifications@', 'support@', 'donotreply']

function isNoise(email: string): boolean {
  const lower = email.toLowerCase()
  return lower.includes(HUM_DOMAIN) || NOISE_PREFIXES.some(p => lower.startsWith(p) || lower.includes(p))
}

export async function fetchCalendarContacts(accessToken: string): Promise<CalendarContact[]> {
  const oauth2Client = new google.auth.OAuth2()
  oauth2Client.setCredentials({ access_token: accessToken })
  const calendar = google.calendar({ version: 'v3', auth: oauth2Client })

  const twoWeeksAgo = new Date()
  twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14)

  const contacts: CalendarContact[] = []
  let pageToken: string | undefined
  let pages = 0

  while (pages < 5) {
    const res = await calendar.events.list({
      calendarId: 'primary',
      timeMin: twoWeeksAgo.toISOString(),
      maxResults: 250,
      singleEvents: true,
      orderBy: 'startTime',
      pageToken,
    })

    const events = res.data.items ?? []
    for (const event of events) {
      const eventDate =
        event.start?.dateTime ?? event.start?.date ?? new Date().toISOString()
      const attendees = event.attendees ?? []
      for (const attendee of attendees) {
        const email = attendee.email?.toLowerCase()
        if (!email || isNoise(email)) continue
        contacts.push({
          email,
          name: attendee.displayName ?? undefined,
          date: eventDate,
        })
      }
    }

    pageToken = res.data.nextPageToken ?? undefined
    if (!pageToken) break
    pages++
  }

  return contacts
}
