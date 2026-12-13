import type { ClockTime, ISODate, ISODateTime } from './types'

export const MINUTES_PER_HOUR = 60
export const HOURS_PER_DAY = 24
export const DAYS_PER_WEEK = 7
const MS_PER_MINUTE = 60_000
const MS_PER_DAY = 86_400_000

const pad = (n: number): string => String(n).padStart(2, '0')

export function toISODate(d: Date): ISODate {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function parseISODate(iso: ISODate): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function parseDateTime(value: ISODateTime): Date {
  const [date, time = '00:00'] = value.split('T')
  const [y, m, d] = date.split('-').map(Number)
  const [hh, mm] = time.split(':').map(Number)
  return new Date(y, m - 1, d, hh, mm)
}

export function addDays(iso: ISODate, days: number): ISODate {
  const [y, m, d] = iso.split('-').map(Number)
  return toISODate(new Date(y, m - 1, d + days))
}

/** Whole calendar days from a to b (negative if b is earlier). DST-safe. */
export function daysBetween(a: ISODate, b: ISODate): number {
  const toUTC = (iso: ISODate) => {
    const [y, m, d] = iso.split('-').map(Number)
    return Date.UTC(y, m - 1, d)
  }
  return Math.round((toUTC(b) - toUTC(a)) / MS_PER_DAY)
}

export function weekdayOf(iso: ISODate): number {
  return parseISODate(iso).getDay()
}

/** The Monday that starts the week containing iso. */
export function weekStart(iso: ISODate): ISODate {
  const daysSinceMonday = (weekdayOf(iso) + 6) % DAYS_PER_WEEK
  return addDays(iso, -daysSinceMonday)
}

export function timeToMinutes(time: ClockTime): number {
  const [h, m] = time.split(':').map(Number)
  return h * MINUTES_PER_HOUR + m
}

export function minutesOfDay(d: Date): number {
  return d.getHours() * MINUTES_PER_HOUR + d.getMinutes()
}

export function toClockTime(d: Date): ClockTime {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function formatDuration(minutes: number): string {
  if (minutes < MINUTES_PER_HOUR) return `${minutes} min`
  const h = Math.floor(minutes / MINUTES_PER_HOUR)
  const m = minutes % MINUTES_PER_HOUR
  return m === 0 ? `${h}h` : `${h}h ${m}m`
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

function formatOverdue(minutesLate: number): string {
  if (minutesLate < MINUTES_PER_HOUR) return `Overdue by ${minutesLate} min`
  const hours = Math.floor(minutesLate / MINUTES_PER_HOUR)
  if (hours < HOURS_PER_DAY) return `Overdue by ${hours}h`
  return `Overdue by ${plural(Math.floor(hours / HOURS_PER_DAY), 'day')}`
}

/** Human description of a deadline relative to now, e.g. "Due in 5h". */
export function relativeDue(due: Date, now: Date): string {
  const minutes = Math.round((due.getTime() - now.getTime()) / MS_PER_MINUTE)
  if (minutes < 0) return formatOverdue(-minutes)
  if (minutes < MINUTES_PER_HOUR) return `Due in ${minutes} min`

  const dayGap = daysBetween(toISODate(now), toISODate(due))
  if (dayGap === 0) return `Due in ${Math.floor(minutes / MINUTES_PER_HOUR)}h`
  if (dayGap === 1) return `Due tomorrow, ${toClockTime(due)}`
  return `Due in ${plural(dayGap, 'day')}`
}

export function formatLongDate(d: Date): string {
  return d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })
}

export function formatShortDate(iso: ISODate): string {
  return parseISODate(iso).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })
}

export function shortWeekday(iso: ISODate): string {
  return parseISODate(iso).toLocaleDateString(undefined, { weekday: 'short' })
}
