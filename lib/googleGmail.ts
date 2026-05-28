import { google } from 'googleapis'

export interface GmailContact {
  email: string
  name?: string
  date: string // ISO date string
}

const HUM_DOMAIN = '@humcapital.com'
const NOISE_PATTERNS = [
  'noreply',
  'no-reply',
  'mailer-daemon',
  'notifications@',
  'donotreply',
  'bounce',
  'postmaster',
]

function isNoise(email: string): boolean {
  const lower = email.toLowerCase()
  return lower.includes(HUM_DOMAIN) || NOISE_PATTERNS.some(p => lower.includes(p))
}

// Parses "Display Name <email@domain.com>" or "email@domain.com"
function parseAddresses(header: string): Array<{ email: string; name?: string }> {
  const results: Array<{ email: string; name?: string }> = []
  // Split on comma but not inside angle brackets
  const parts = header.match(/([^,<>]*<[^>]+>|[^,]+)/g) ?? []
  for (const part of parts) {
    const angleMatch = part.match(/^([^<]*)<([^>]+)>/)
    if (angleMatch) {
      const name = angleMatch[1].trim().replace(/^"|"$/g, '') || undefined
      const email = angleMatch[2].trim().toLowerCase()
      if (email) results.push({ email, name })
    } else {
      const email = part.trim().toLowerCase()
      if (email && email.includes('@')) results.push({ email })
    }
  }
  return results
}

export async function fetchGmailContacts(accessToken: string): Promise<GmailContact[]> {
  const oauth2Client = new google.auth.OAuth2()
  oauth2Client.setCredentials({ access_token: accessToken })
  const gmail = google.gmail({ version: 'v1', auth: oauth2Client })

  const contacts: GmailContact[] = []
  let pageToken: string | undefined
  let pages = 0

  while (pages < 10) {
    const listRes = await gmail.users.messages.list({
      userId: 'me',
      q: 'newer_than:14d',
      maxResults: 100,
      pageToken,
    })

    const messages = listRes.data.messages ?? []

    await Promise.all(
      messages.map(async (msg) => {
        if (!msg.id) return
        try {
          const msgRes = await gmail.users.messages.get({
            userId: 'me',
            id: msg.id,
            format: 'metadata',
            metadataHeaders: ['From', 'To', 'Cc', 'Date'],
          })

          const headers = msgRes.data.payload?.headers ?? []
          const dateHeader = headers.find(h => h.name === 'Date')?.value ?? ''
          const date = dateHeader ? new Date(dateHeader).toISOString() : new Date().toISOString()

          for (const headerName of ['From', 'To', 'Cc']) {
            const value = headers.find(h => h.name === headerName)?.value
            if (!value) continue
            for (const { email, name } of parseAddresses(value)) {
              if (!isNoise(email)) {
                contacts.push({ email, name, date })
              }
            }
          }
        } catch {
          // skip deleted or inaccessible messages
        }
      })
    )

    pageToken = listRes.data.nextPageToken ?? undefined
    if (!pageToken) break
    pages++
  }

  return contacts
}
