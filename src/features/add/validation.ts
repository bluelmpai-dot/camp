import { makeId } from '../../domain/ids'
import { SERIES_SLOTS } from '../../components/charts/seriesColor'
import { timeToMinutes } from '../../domain/time'
import {
  EVENT_KINDS,
  EXPENSE_CATEGORIES,
  SESSION_KINDS,
  TASK_KINDS,
  type AppState,
  type Assessment,
  type ClassSession,
  type Course,
  type Expense,
  type LifeEvent,
  type Task,
} from '../../domain/types'

export type Errors<K extends string> = Partial<Record<K, string>>
export type Result<T, K extends string> = { ok: true; value: T } | { ok: false; errors: Errors<K> }

const MAX_TEXT = 120
const MAX_AMOUNT = 100_000
const MAX_CREDITS = 12
const FULL_WEIGHT = 100
const DEFAULT_DUE_TIME = '23:59'
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/

const isDate = (s: string) => DATE_RE.test(s)
const isTime = (s: string) => TIME_RE.test(s)
const clean = (s: string) => s.trim().slice(0, MAX_TEXT)
const oneOf = <T extends string>(options: readonly T[], value: string): value is T => (options as readonly string[]).includes(value)

function parseNumber(raw: string): number | null {
  if (raw.trim() === '') return null
  const n = Number(raw)
  return Number.isFinite(n) ? n : null
}

function finish<T, K extends string>(errors: Errors<K>, build: () => T): Result<T, K> {
  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true, value: build() }
}

function timeRangeErrors(start: string, end: string): Errors<'start' | 'end'> {
  if (!isTime(start)) return { start: 'Pick a start time' }
  if (!isTime(end)) return { end: 'Pick an end time' }
  return timeToMinutes(end) > timeToMinutes(start) ? {} : { end: 'Must finish after it starts' }
}

/* ---------- Task ---------- */
export interface TaskInput {
  title: string
  courseId: string
  kind: string
  date: string
  time: string
}

export function validateTask(input: TaskInput): Result<Task, keyof TaskInput> {
  const errors: Errors<keyof TaskInput> = {}
  const title = clean(input.title)
  if (!title) errors.title = 'Give it a name'
  if (!isDate(input.date)) errors.date = 'Pick a due date'
  if (!oneOf(TASK_KINDS, input.kind)) errors.kind = 'Choose a type'
  const time = isTime(input.time) ? input.time : DEFAULT_DUE_TIME
  return finish(errors, () => ({
    id: makeId(),
    title,
    courseId: input.courseId || null,
    due: `${input.date}T${time}`,
    kind: input.kind as Task['kind'],
    done: false,
  }))
}

/* ---------- Expense ---------- */
export interface ExpenseInput {
  amount: string
  category: string
  note: string
  date: string
}

export function validateExpense(input: ExpenseInput): Result<Expense, keyof ExpenseInput> {
  const errors: Errors<keyof ExpenseInput> = {}
  const amount = parseNumber(input.amount)
  if (amount === null || amount <= 0) errors.amount = 'Enter an amount above zero'
  else if (amount > MAX_AMOUNT) errors.amount = 'That looks too large'
  if (!oneOf(EXPENSE_CATEGORIES, input.category)) errors.category = 'Choose a category'
  if (!isDate(input.date)) errors.date = 'Pick a date'
  return finish(errors, () => ({
    id: makeId(),
    amount: Math.round((amount ?? 0) * 100) / 100,
    category: input.category as Expense['category'],
    note: clean(input.note),
    date: input.date,
  }))
}

/* ---------- One-off event ---------- */
export interface EventInput {
  title: string
  date: string
  start: string
  end: string
  location: string
  kind: string
}

export function validateEvent(input: EventInput): Result<LifeEvent, keyof EventInput> {
  const errors: Errors<keyof EventInput> = { ...timeRangeErrors(input.start, input.end) }
  const title = clean(input.title)
  if (!title) errors.title = 'Give it a name'
  if (!isDate(input.date)) errors.date = 'Pick a date'
  if (!oneOf(EVENT_KINDS, input.kind)) errors.kind = 'Choose a type'
  return finish(errors, () => ({
    id: makeId(),
    title,
    date: input.date,
    start: input.start,
    end: input.end,
    location: clean(input.location),
    kind: input.kind as LifeEvent['kind'],
  }))
}

/* ---------- Weekly class ---------- */
export interface ClassInput {
  courseId: string
  weekday: string
  start: string
  end: string
  location: string
  kind: string
}

export function validateClass(input: ClassInput, courses: readonly Course[]): Result<ClassSession, keyof ClassInput> {
  const errors: Errors<keyof ClassInput> = { ...timeRangeErrors(input.start, input.end) }
  const weekday = Number(input.weekday)
  if (!courses.some((c) => c.id === input.courseId)) errors.courseId = 'Choose a course'
  if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) errors.weekday = 'Choose a day'
  if (!oneOf(SESSION_KINDS, input.kind)) errors.kind = 'Choose a type'
  return finish(errors, () => ({
    id: makeId(),
    courseId: input.courseId,
    weekday,
    start: input.start,
    end: input.end,
    location: clean(input.location),
    kind: input.kind as ClassSession['kind'],
  }))
}

/* ---------- Graded assessment ---------- */
export interface AssessmentInput {
  courseId: string
  title: string
  weight: string
  score: string
}

export function validateAssessment(
  input: AssessmentInput,
  state: Pick<AppState, 'courses' | 'assessments'>,
): Result<Assessment, keyof AssessmentInput> {
  const errors: Errors<keyof AssessmentInput> = {}
  const title = clean(input.title)
  const weight = parseNumber(input.weight)
  const score = parseNumber(input.score)
  const usedWeight = state.assessments.filter((a) => a.courseId === input.courseId).reduce((sum, a) => sum + a.weight, 0)
  const available = FULL_WEIGHT - usedWeight

  if (!state.courses.some((c) => c.id === input.courseId)) errors.courseId = 'Choose a course'
  if (!title) errors.title = 'Name it (e.g. "Quiz 3")'
  if (weight === null || weight <= 0) errors.weight = 'Enter a weight above 0%'
  else if (weight > available) errors.weight = `Only ${available}% of this course is left to assign`
  if (input.score.trim() !== '' && (score === null || score < 0 || score > FULL_WEIGHT)) errors.score = 'Score is a percentage, 0–100'

  return finish(errors, () => ({ id: makeId(), courseId: input.courseId, title, weight: weight ?? 0, score }))
}

/* ---------- Course ---------- */
export interface CourseInput {
  code: string
  name: string
  credits: string
  target: string
}

/** First unused categorical slot, in fixed order. Past the palette, a neutral slot (never cycled). */
export function nextColorSlot(courses: readonly Course[]): number {
  const used = new Set(courses.map((c) => c.colorSlot))
  const free = Array.from({ length: SERIES_SLOTS }, (_, i) => i).find((i) => !used.has(i))
  return free ?? SERIES_SLOTS
}

export function validateCourse(input: CourseInput, courses: readonly Course[]): Result<Course, keyof CourseInput> {
  const errors: Errors<keyof CourseInput> = {}
  const code = clean(input.code).toUpperCase()
  const name = clean(input.name)
  const credits = parseNumber(input.credits)
  const target = parseNumber(input.target)

  if (!code) errors.code = 'Enter a course code'
  else if (courses.some((c) => c.code.toUpperCase() === code)) errors.code = 'You already have this course'
  if (!name) errors.name = 'Enter the course name'
  if (credits === null || credits <= 0 || credits > MAX_CREDITS) errors.credits = `Credits between 0 and ${MAX_CREDITS}`
  if (target === null || target <= 0 || target > FULL_WEIGHT) errors.target = 'Target is a percentage, 1–100'

  return finish(errors, () => ({
    id: makeId(),
    code,
    name,
    credits: credits ?? 0,
    colorSlot: nextColorSlot(courses),
    targetPercent: target ?? 0,
  }))
}
