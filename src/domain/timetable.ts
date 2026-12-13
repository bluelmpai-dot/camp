import { agendaForDate, type AgendaItem } from './schedule'
import { addDays, MINUTES_PER_HOUR, timeToMinutes, weekStart, weekdayOf } from './time'
import type { AppState, ISODate } from './types'

/** A timetable block is an agenda item with numeric minutes and its overlap lane. */
export interface TimetableBlock extends AgendaItem {
  readonly startMin: number
  readonly endMin: number
  /** 0-based column within a cluster of overlapping items. */
  readonly lane: number
  /** How many columns that cluster needs. */
  readonly lanes: number
}

export interface TimetableDay {
  readonly date: ISODate
  readonly weekday: number
  readonly blocks: readonly TimetableBlock[]
}

export interface Timetable {
  readonly days: readonly TimetableDay[]
  readonly startHour: number
  readonly endHour: number
  /** Weekly classes only: one-off events don't count as class time. */
  readonly classCount: number
  readonly classMinutes: number
}

type ScheduleSlice = Pick<AppState, 'courses' | 'classes' | 'events'>
type Timed = AgendaItem & { readonly startMin: number; readonly endMin: number }

const DEFAULT_START_HOUR = 8
const DEFAULT_END_HOUR = 18
const WEEKDAYS_SHOWN = 5
const WEEK_LENGTH = 7

/**
 * Greedy interval colouring: walk items in start order, group runs that
 * overlap into clusters, and give each item the first free lane in its cluster.
 */
function assignLanes(items: readonly Timed[]): TimetableBlock[] {
  const sorted = [...items].sort((a, b) => a.startMin - b.startMin || b.endMin - a.endMin)
  const placed: { readonly item: Timed; readonly lane: number; readonly cluster: number }[] = []
  let laneEnds: readonly number[] = []
  let cluster = -1
  let clusterEnd = -Infinity

  for (const item of sorted) {
    if (item.startMin >= clusterEnd) {
      cluster += 1
      laneEnds = []
      clusterEnd = -Infinity
    }
    const free = laneEnds.findIndex((end) => end <= item.startMin)
    const lane = free === -1 ? laneEnds.length : free
    laneEnds = free === -1 ? [...laneEnds, item.endMin] : laneEnds.map((end, i) => (i === lane ? item.endMin : end))
    clusterEnd = Math.max(clusterEnd, item.endMin)
    placed.push({ item, lane, cluster })
  }

  const lanesIn = (c: number) => Math.max(...placed.filter((p) => p.cluster === c).map((p) => p.lane + 1))
  return placed.map((p) => ({ ...p.item, lane: p.lane, lanes: lanesIn(p.cluster) }))
}

function dayOf(state: ScheduleSlice, date: ISODate): TimetableDay {
  const timed = agendaForDate(state, date).map((item) => ({
    ...item,
    startMin: timeToMinutes(item.start),
    endMin: timeToMinutes(item.end),
  }))
  return { date, weekday: weekdayOf(date), blocks: assignLanes(timed) }
}

function hourRange(days: readonly TimetableDay[]): { startHour: number; endHour: number } {
  const blocks = days.flatMap((d) => d.blocks)
  if (blocks.length === 0) return { startHour: DEFAULT_START_HOUR, endHour: DEFAULT_END_HOUR }
  return {
    startHour: Math.min(DEFAULT_START_HOUR, Math.floor(Math.min(...blocks.map((b) => b.startMin)) / MINUTES_PER_HOUR)),
    endHour: Math.max(DEFAULT_END_HOUR, Math.ceil(Math.max(...blocks.map((b) => b.endMin)) / MINUTES_PER_HOUR)),
  }
}

/** The Monday-start week containing `date`: weekdays always, weekend days only when busy. */
export function weekTimetable(state: ScheduleSlice, date: ISODate): Timetable {
  const monday = weekStart(date)
  const all = Array.from({ length: WEEK_LENGTH }, (_, i) => dayOf(state, addDays(monday, i)))
  const days = all.filter((d, i) => i < WEEKDAYS_SHOWN || d.blocks.length > 0)
  const classBlocks = days.flatMap((d) => d.blocks.filter((b) => b.source === 'class'))

  return {
    days,
    ...hourRange(days),
    classCount: classBlocks.length,
    classMinutes: classBlocks.reduce((sum, b) => sum + (b.endMin - b.startMin), 0),
  }
}
