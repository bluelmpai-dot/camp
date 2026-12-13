import { addDays, toClockTime, toISODate } from '../../domain/time'
import type { GraphGet } from '../teams/graph'

/**
 * Outlook inbox (Microsoft Graph, Mail.ReadBasic) → the newest few messages and the
 * unread count. Mail stays in memory only; nothing here is written to storage.
 * Everything from the API is untrusted: shapes are checked and links must point at
 * Outlook on the web over https.
 */

const SHOWN = 6
const FIELDS = 'id,subject,from,receivedDateTime,isRead,webLink'
export const INBOX_PATH = '/me/mailFolders/inbox?$select=unreadItemCount'
export const MESSAGES_PATH = `/me/mailFolders/inbox/messages?$top=${SHOWN}&$select=${FIELDS}&$orderby=receivedDateTime%20desc`
const MAX_TEXT = 200
const DAYS_SHOWN_AS_WEEKDAY = 6
const OUTLOOK_HOSTS = new Set(['outlook.office.com', 'outlook.office365.com', 'outlook.live.com'])

export interface MailMessage {
  readonly id: string
  readonly subject: string
  readonly from: string
  readonly received: Date
  readonly unread: boolean
  readonly webLink: string | null
}

export interface Inbox {
  readonly unread: number
  readonly messages: readonly MailMessage[]
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() !== '' ? v.trim().slice(0, MAX_TEXT) : null)

export function safeOutlookLink(v: unknown): string | null {
  if (typeof v !== 'string') return null
  try {
    const url = new URL(v)
    return url.protocol === 'https:' && OUTLOOK_HOSTS.has(url.hostname) ? v : null
  } catch {
    return null
  }
}

function senderOf(v: unknown): string {
  const address = isRecord(v) && isRecord(v.emailAddress) ? v.emailAddress : null
  return str(address?.name) ?? str(address?.address) ?? 'Unknown sender'
}

export function parseMessages(raw: unknown): MailMessage[] {
  const items = isRecord(raw) && Array.isArray(raw.value) ? raw.value : []
  return items.flatMap((m) => {
    if (!isRecord(m)) return []
    const id = str(m.id)
    const received = typeof m.receivedDateTime === 'string' ? new Date(m.receivedDateTime) : null
    if (!id || !received || Number.isNaN(received.getTime())) return []
    return [
      {
        id,
        subject: str(m.subject) ?? '(no subject)',
        from: senderOf(m.from),
        received,
        unread: m.isRead === false,
        webLink: safeOutlookLink(m.webLink),
      },
    ]
  })
}

export async function fetchInbox(get: GraphGet): Promise<Inbox> {
  const [folder, rawMessages] = await Promise.all([get(INBOX_PATH), get(MESSAGES_PATH)])
  const messages = parseMessages(rawMessages)
  const count = isRecord(folder) ? folder.unreadItemCount : undefined
  const unread = typeof count === 'number' && Number.isInteger(count) && count >= 0 ? count : messages.filter((m) => m.unread).length
  return { unread, messages }
}

/** "09:05" today, "Wed" within the last week, "2 Nov" before that. */
export function receivedLabel(received: Date, now: Date): string {
  const day = toISODate(received)
  if (day === toISODate(now)) return toClockTime(received)
  if (day >= addDays(toISODate(now), -DAYS_SHOWN_AS_WEEKDAY)) return received.toLocaleDateString(undefined, { weekday: 'short' })
  return received.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
}
