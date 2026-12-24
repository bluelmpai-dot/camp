import { daysBetween, parseDateTime, toISODate } from './time'
import type { Task } from './types'

export const DUE_SOON_HOURS = 48
const MS_PER_HOUR = 3_600_000

export type Urgency = 'overdue' | 'today' | 'soon' | 'later' | 'done'

export function taskUrgency(task: Task, now: Date): Urgency {
  if (task.done) return 'done'
  const due = parseDateTime(task.due)
  if (due < now) return 'overdue'
  if (daysBetween(toISODate(now), toISODate(due)) === 0) return 'today'
  const hoursLeft = (due.getTime() - now.getTime()) / MS_PER_HOUR
  return hoursLeft <= DUE_SOON_HOURS ? 'soon' : 'later'
}

/** Open tasks by deadline, then completed tasks. Returns a new array. */
export function sortTasks(tasks: readonly Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1
    return a.due.localeCompare(b.due)
  })
}

const WEEK_DAYS = 7

export interface TaskGroup {
  readonly label: 'Today' | 'Next 7 days' | 'Later' | 'Done'
  readonly tasks: readonly Task[]
}

/** Tasks split by how soon they matter; overdue work counts as today's. Empty groups are left out. */
export function groupTasks(tasks: readonly Task[], now: Date): TaskGroup[] {
  const today = toISODate(now)
  const labelOf = (t: Task): TaskGroup['label'] => {
    if (t.done) return 'Done'
    const days = daysBetween(today, toISODate(parseDateTime(t.due)))
    return days <= 0 ? 'Today' : days <= WEEK_DAYS ? 'Next 7 days' : 'Later'
  }
  const sorted = sortTasks(tasks)
  return (['Today', 'Next 7 days', 'Later', 'Done'] as const)
    .map((label) => ({ label, tasks: sorted.filter((t) => labelOf(t) === label) }))
    .filter((g) => g.tasks.length > 0)
}

export function dueWithin(tasks: readonly Task[], now: Date, hours: number): Task[] {
  const limit = now.getTime() + hours * MS_PER_HOUR
  return sortTasks(tasks).filter((t) => {
    if (t.done) return false
    const due = parseDateTime(t.due).getTime()
    return due >= now.getTime() && due <= limit
  })
}

export function overdueTasks(tasks: readonly Task[], now: Date): Task[] {
  return sortTasks(tasks).filter((t) => !t.done && parseDateTime(t.due) < now)
}
