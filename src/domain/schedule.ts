import { timeToMinutes, weekdayOf } from './time'
import type { AppState, ClockTime, ISODate } from './types'

export interface AgendaItem {
  readonly id: string
  readonly source: 'class' | 'event'
  readonly title: string
  readonly subtitle: string
  readonly start: ClockTime
  readonly end: ClockTime
  readonly location: string
  readonly tag: string
  /** Course color slot for classes; null for life events. */
  readonly colorSlot: number | null
  /** True for events synced from Google Calendar (they're managed there, not here). */
  readonly imported: boolean
  /** A link back to the original event, when there is one. */
  readonly webUrl: string | null
}

type ScheduleSlice = Pick<AppState, 'courses' | 'classes' | 'events'>

/** Everything on the calendar for one date: weekly classes plus one-off events. */
export function agendaForDate(state: ScheduleSlice, date: ISODate): AgendaItem[] {
  const weekday = weekdayOf(date)
  const courseById = new Map(state.courses.map((c) => [c.id, c]))

  const classes: AgendaItem[] = state.classes
    .filter((s) => s.weekday === weekday)
    .map((s) => {
      const course = courseById.get(s.courseId)
      return {
        id: s.id,
        source: 'class',
        title: `${course?.code ?? 'Class'} ${s.kind}`,
        subtitle: course?.name ?? '',
        start: s.start,
        end: s.end,
        location: s.location,
        tag: s.kind,
        colorSlot: course?.colorSlot ?? null,
        imported: false,
        webUrl: null,
      }
    })

  const events: AgendaItem[] = state.events
    .filter((e) => e.date === date)
    .map((e) => ({
      id: e.id,
      source: 'event',
      title: e.title,
      subtitle: e.kind,
      start: e.start,
      end: e.end,
      location: e.location,
      tag: e.kind,
      colorSlot: null,
      imported: e.source !== undefined,
      webUrl: e.source?.webUrl ?? null,
    }))

  return [...classes, ...events].sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start))
}

export interface CurrentAndNext {
  readonly current: AgendaItem | undefined
  readonly next: AgendaItem | undefined
}

/** The item in progress at nowMinutes (if any) and the next one to start. */
export function currentAndNext(agenda: readonly AgendaItem[], nowMinutes: number): CurrentAndNext {
  const current = agenda.find((a) => timeToMinutes(a.start) <= nowMinutes && nowMinutes < timeToMinutes(a.end))
  const next = agenda.find((a) => timeToMinutes(a.start) > nowMinutes)
  return { current, next }
}
