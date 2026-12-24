import type {
  AppState,
  Assessment,
  ClassSession,
  EventSource,
  Course,
  DayLog,
  Expense,
  Habit,
  ISODate,
  LifeEvent,
  Settings,
  Task,
  TaskSource,
} from '../domain/types'

export type Action =
  | { type: 'task/add'; task: Task }
  | { type: 'task/toggle'; id: string }
  | { type: 'task/remove'; id: string }
  | { type: 'task/update'; task: Task }
  /** Replace every task imported from a provider with a fresh set. */
  | { type: 'tasks/sync'; provider: TaskSource['provider']; tasks: readonly Task[] }
  | { type: 'expense/add'; expense: Expense }
  | { type: 'expense/remove'; id: string }
  | { type: 'expense/update'; expense: Expense }
  | { type: 'event/add'; event: LifeEvent }
  | { type: 'event/remove'; id: string }
  | { type: 'event/update'; event: LifeEvent }
  /** Replace every event imported from a calendar provider with a fresh set. */
  | { type: 'events/sync'; provider: EventSource['provider']; events: readonly LifeEvent[] }
  | { type: 'class/add'; session: ClassSession }
  | { type: 'class/remove'; id: string }
  | { type: 'class/update'; session: ClassSession }
  | { type: 'course/add'; course: Course }
  | { type: 'course/update'; course: Course }
  /** Removes the course with its classes and marks; its tasks stay, without a course. */
  | { type: 'course/remove'; id: string }
  /** Undo a course delete: everything it took with it goes back. */
  | {
      type: 'course/restore'
      course: Course
      index: number
      classes: readonly ClassSession[]
      assessments: readonly Assessment[]
      taskIds: readonly string[]
    }
  | { type: 'log/upsert'; log: DayLog }
  | { type: 'log/remove'; date: ISODate }
  | { type: 'habit/add'; habit: Habit }
  | { type: 'habit/toggle'; id: string; date: ISODate }
  | { type: 'habit/rename'; id: string; name: string }
  | { type: 'habit/remove'; id: string }
  /** Undo a delete: put the habit back where it was (or last, if that spot is gone). */
  | { type: 'habit/restore'; habit: Habit; index: number }
  | { type: 'settings/update'; settings: Partial<Settings> }
  | { type: 'state/replace'; state: AppState }

const without = <T extends { id: string }>(items: readonly T[], id: string): T[] => items.filter((x) => x.id !== id)
const replace = <T extends { id: string }>(items: readonly T[], next: T): T[] => items.map((x) => (x.id === next.id ? next : x))

function removeCourse(state: AppState, id: string): AppState {
  return {
    ...state,
    courses: without(state.courses, id),
    classes: state.classes.filter((c) => c.courseId !== id),
    assessments: state.assessments.filter((a) => a.courseId !== id),
    tasks: state.tasks.map((t) => (t.courseId === id ? { ...t, courseId: null } : t)),
  }
}

function restoreCourse(state: AppState, action: Extract<Action, { type: 'course/restore' }>): AppState {
  const relinked = new Set(action.taskIds)
  return {
    ...state,
    courses: insertAt(state.courses, action.course, action.index),
    classes: [...state.classes, ...action.classes],
    assessments: [...state.assessments, ...action.assessments],
    tasks: state.tasks.map((t) => (relinked.has(t.id) ? { ...t, courseId: action.course.id } : t)),
  }
}

function upsertLog(logs: readonly DayLog[], log: DayLog): DayLog[] {
  const existing = logs.find((l) => l.date === log.date)
  if (!existing) return [...logs, log]
  return logs.map((l) => (l.date === log.date ? { ...l, ...log } : l))
}

function insertAt<T>(items: readonly T[], item: T, index: number): T[] {
  const at = Math.min(Math.max(0, index), items.length)
  return [...items.slice(0, at), item, ...items.slice(at)]
}

function toggleHabit(habit: Habit, date: ISODate): Habit {
  const doneDates = habit.doneDates.includes(date) ? habit.doneDates.filter((d) => d !== date) : [...habit.doneDates, date].sort()
  return { ...habit, doneDates }
}

/**
 * Imported tasks are owned by their provider, with one exception: if the
 * person ticked one off here, a later sync doesn't un-tick it.
 */
function syncTasks(tasks: readonly Task[], provider: TaskSource['provider'], incoming: readonly Task[]): Task[] {
  const isFromProvider = (t: Task) => t.source?.provider === provider
  const tickedHere = new Set(tasks.filter((t) => isFromProvider(t) && t.done).map((t) => t.id))
  const kept = tasks.filter((t) => !isFromProvider(t))
  const fresh = incoming.map((t) => (tickedHere.has(t.id) && !t.done ? { ...t, done: true } : t))
  return [...kept, ...fresh]
}

/** Pure state transitions — every branch returns a new object. */
export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'task/add':
      return { ...state, tasks: [...state.tasks, action.task] }
    case 'task/toggle':
      return { ...state, tasks: state.tasks.map((t) => (t.id === action.id ? { ...t, done: !t.done } : t)) }
    case 'tasks/sync':
      return { ...state, tasks: syncTasks(state.tasks, action.provider, action.tasks) }
    case 'task/remove':
      return { ...state, tasks: without(state.tasks, action.id) }
    case 'task/update':
      return { ...state, tasks: replace(state.tasks, action.task) }
    case 'expense/add':
      return { ...state, expenses: [...state.expenses, action.expense] }
    case 'expense/remove':
      return { ...state, expenses: without(state.expenses, action.id) }
    case 'expense/update':
      return { ...state, expenses: replace(state.expenses, action.expense) }
    case 'event/add':
      return { ...state, events: [...state.events, action.event] }
    case 'event/remove':
      return { ...state, events: without(state.events, action.id) }
    case 'event/update':
      return { ...state, events: replace(state.events, action.event) }
    case 'events/sync':
      return { ...state, events: [...state.events.filter((e) => e.source?.provider !== action.provider), ...action.events] }
    case 'class/add':
      return { ...state, classes: [...state.classes, action.session] }
    case 'class/remove':
      return { ...state, classes: without(state.classes, action.id) }
    case 'class/update':
      return { ...state, classes: replace(state.classes, action.session) }
    case 'course/add':
      return { ...state, courses: [...state.courses, action.course] }
    case 'course/update':
      return { ...state, courses: replace(state.courses, action.course) }
    case 'course/remove':
      return removeCourse(state, action.id)
    case 'course/restore':
      return restoreCourse(state, action)
    case 'log/upsert':
      return { ...state, logs: upsertLog(state.logs, action.log) }
    case 'log/remove':
      return { ...state, logs: state.logs.filter((l) => l.date !== action.date) }
    case 'habit/add':
      return { ...state, habits: [...state.habits, action.habit] }
    case 'habit/toggle':
      return { ...state, habits: state.habits.map((h) => (h.id === action.id ? toggleHabit(h, action.date) : h)) }
    case 'habit/rename':
      return { ...state, habits: state.habits.map((h) => (h.id === action.id ? { ...h, name: action.name } : h)) }
    case 'habit/remove':
      return { ...state, habits: without(state.habits, action.id) }
    case 'habit/restore':
      return { ...state, habits: insertAt(state.habits, action.habit, action.index) }
    case 'settings/update':
      return { ...state, settings: { ...state.settings, ...action.settings } }
    case 'state/replace':
      return action.state
  }
}
