import { addDays } from './time'
import type { DayLog, Habit, ISODate } from './types'

/** n dates ending today, oldest first. */
/** The nights shown, and editable, on the sleep tile. */
export const SLEEP_WINDOW_DAYS = 7
export const SLEEP_MAX_HOURS = 14

export function lastNDays(today: ISODate, n: number): ISODate[] {
  return Array.from({ length: n }, (_, i) => addDays(today, i - (n - 1)))
}

export function logFor(logs: readonly DayLog[], date: ISODate): DayLog | undefined {
  return logs.find((l) => l.date === date)
}

export interface SleepPoint {
  readonly date: ISODate
  readonly hours: number | null
}

export function sleepSeries(logs: readonly DayLog[], today: ISODate, days: number): SleepPoint[] {
  return lastNDays(today, days).map((date) => ({ date, hours: logFor(logs, date)?.sleepHours ?? null }))
}

export function average(values: ReadonlyArray<number | null>): number | null {
  const real = values.filter((v): v is number => v !== null)
  return real.length === 0 ? null : real.reduce((a, b) => a + b, 0) / real.length
}

/**
 * Consecutive days the habit was done, ending today — or ending yesterday
 * when today is not done yet (the streak is still alive until midnight).
 */
export function habitStreak(habit: Habit, today: ISODate): number {
  const done = new Set(habit.doneDates)
  let cursor = done.has(today) ? today : addDays(today, -1)
  let streak = 0
  while (done.has(cursor)) {
    streak += 1
    cursor = addDays(cursor, -1)
  }
  return streak
}

/** True when a running streak will break unless the habit is done today. */
export function isStreakAtRisk(habit: Habit, today: ISODate): boolean {
  return !habit.doneDates.includes(today) && habitStreak(habit, today) > 0
}

/** Streak lengths worth celebrating, in order. */
export const STREAK_MILESTONES = [3, 7, 14, 30, 50, 100, 365] as const

/** The longest run of consecutive days ever completed. */
export function bestStreak(habit: Habit): number {
  const dates = [...new Set(habit.doneDates)].sort()
  let best = 0
  let run = 0
  dates.forEach((date, i) => {
    run = i > 0 && addDays(dates[i - 1], 1) === date ? run + 1 : 1
    best = Math.max(best, run)
  })
  return best
}

/**
 * Consecutive days on which every daily task was done. Like a single streak,
 * it is still alive today until midnight.
 */
export function perfectDayStreak(habits: readonly Habit[], today: ISODate): number {
  if (habits.length === 0) return 0
  const sets = habits.map((h) => new Set(h.doneDates))
  const allDone = (date: ISODate) => sets.every((s) => s.has(date))
  let cursor = allDone(today) ? today : addDays(today, -1)
  let streak = 0
  while (allDone(cursor)) {
    streak += 1
    cursor = addDays(cursor, -1)
  }
  return streak
}

/** The next milestone above the current streak, or null past the last one. */
export function nextMilestone(streak: number): number | null {
  return STREAK_MILESTONES.find((m) => m > streak) ?? null
}
