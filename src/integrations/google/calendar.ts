import { addDays, minutesOfDay, parseISODate, timeToMinutes, toClockTime, toISODate, weekdayOf } from '../../domain/time'
import type { AppState, EventKind, ISODate, LifeEvent } from '../../domain/types'
import { GOOGLE_API_ORIGIN, type GoogleGet } from './googleApi'

/**
 * Google Calendar → schedule events. Everything from the API is untrusted:
 * each event is checked field by field and anything odd is skipped, not guessed.
 */

export const EVENTS_URL = `${GOOGLE_API_ORIGIN}/calendar/v3/calendars/primary/events`
const DAYS_BACK = 7
const DAYS_AHEAD = 42
const PAGE_SIZE = 250
/** Six weeks of even a busy calendar fit in a few pages; a runaway token loop does not. */
const MAX_PAGES = 10
const MAX_TITLE = 200
const MAX_LOCATION = 120
const END_OF_DAY = '23:59'
/** A calendar copy of a class may start a few minutes off the timetable. */
const CLASS_MATCH_TOLERANCE_MIN = 15
const SKIPPED_TYPES = new Set(['workingLocation', 'outOfOffice'])

const KIND_HINTS: readonly (readonly [RegExp, EventKind])[] = [
  [/\b(shift|work|job)\b/i, 'Work'],
  [/\b(club|society|practice|rehearsal|team)\b/i, 'Club'],
  [/\b(study|revision|revise|library|office hours)\b/i, 'Study'],
  [/\b(party|dinner|lunch|drinks|birthday|movie|coffee)\b/i, 'Social'],
]

type ScheduleSlice = Pick<AppState, 'courses' | 'classes'>

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')

export interface GoogleSyncResult {
  readonly events: readonly LifeEvent[]
  readonly skipped: number
}

/** Local-midnight bounds: last week (for the timetable) through six weeks ahead. */
export function syncWindow(today: ISODate): { timeMin: string; timeMax: string } {
  return {
    timeMin: parseISODate(addDays(today, -DAYS_BACK)).toISOString(),
    timeMax: parseISODate(addDays(today, DAYS_AHEAD)).toISOString(),
  }
}

function readDateTime(v: unknown): Date | null {
  if (!isRecord(v) || typeof v.dateTime !== 'string') return null // all-day events have only `date`
  const d = new Date(v.dateTime)
  return Number.isNaN(d.getTime()) ? null : d
}

function safeGoogleLink(v: unknown): string | null {
  if (typeof v !== 'string') return null
  try {
    const url = new URL(v)
    const host = url.hostname
    return url.protocol === 'https:' && (host === 'google.com' || host.endsWith('.google.com')) ? url.href : null
  } catch {
    return null
  }
}

const declinedBySelf = (attendees: unknown) =>
  Array.isArray(attendees) && attendees.some((a) => isRecord(a) && a.self === true && a.responseStatus === 'declined')

const kindFor = (title: string): EventKind => KIND_HINTS.find(([pattern]) => pattern.test(title))?.[1] ?? 'Appointment'

/** True when the event looks like a copy of a class already on the weekly timetable. */
function duplicatesClass(event: LifeEvent, schedule: ScheduleSlice): boolean {
  const title = normalize(event.title)
  const weekday = weekdayOf(event.date)
  return schedule.classes.some((session) => {
    const course = schedule.courses.find((c) => c.id === session.courseId)
    if (!course || session.weekday !== weekday || !title.includes(normalize(course.code))) return false
    return Math.abs(timeToMinutes(session.start) - timeToMinutes(event.start)) <= CLASS_MATCH_TOLERANCE_MIN
  })
}

function toLifeEvent(raw: unknown): LifeEvent | null {
  if (!isRecord(raw) || typeof raw.id !== 'string' || raw.id === '') return null
  if (raw.status === 'cancelled' || SKIPPED_TYPES.has(String(raw.eventType)) || declinedBySelf(raw.attendees)) return null
  const start = readDateTime(raw.start)
  const end = readDateTime(raw.end)
  if (!start || !end || end <= start) return null

  const date = toISODate(start)
  // The schedule is per-day: an overnight event ends at midnight on its first day.
  const endTime = toISODate(end) === date ? toClockTime(end) : END_OF_DAY
  if (timeToMinutes(endTime) <= minutesOfDay(start)) return null
  const title = (typeof raw.summary === 'string' ? raw.summary.trim() : '').slice(0, MAX_TITLE) || 'Busy'

  return {
    id: `google-${raw.id}`,
    title,
    date,
    start: toClockTime(start),
    end: endTime,
    location: typeof raw.location === 'string' ? raw.location.trim().slice(0, MAX_LOCATION) : '',
    kind: kindFor(title),
    source: { provider: 'google', externalId: raw.id, webUrl: safeGoogleLink(raw.htmlLink) },
  }
}

export function parseGoogleEvents(items: readonly unknown[], schedule: ScheduleSlice): GoogleSyncResult {
  const parsed = items.map(toLifeEvent)
  const events = parsed.filter((e): e is LifeEvent => e !== null && !duplicatesClass(e, schedule))
  return { events, skipped: items.length - events.length }
}

function pageUrl(today: ISODate, pageToken: string | null): string {
  const { timeMin, timeMax } = syncWindow(today)
  const params = new URLSearchParams({ singleEvents: 'true', orderBy: 'startTime', timeMin, timeMax, maxResults: String(PAGE_SIZE) })
  if (pageToken) params.set('pageToken', pageToken)
  return `${EVENTS_URL}?${params}`
}

/** Read the primary calendar for the sync window, following nextPageToken. */
export async function fetchGoogleEvents(get: GoogleGet, schedule: ScheduleSlice, today: ISODate): Promise<GoogleSyncResult> {
  const items: unknown[] = []
  let pageToken: string | null = null
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const body: unknown = await get(pageUrl(today, pageToken))
    if (!isRecord(body)) break
    if (Array.isArray(body.items)) items.push(...body.items)
    pageToken = typeof body.nextPageToken === 'string' && body.nextPageToken !== '' ? body.nextPageToken : null
    if (!pageToken) break
  }
  return parseGoogleEvents(items, schedule)
}
