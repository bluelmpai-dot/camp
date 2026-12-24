import type { Focus } from './focus'
/** ISO calendar date in local time, e.g. "2026-12-12". */
export type ISODate = string
/** 24-hour clock time, e.g. "09:30". */
export type ClockTime = string
/** Local date-time without zone, e.g. "2026-12-14T23:59". */
export type ISODateTime = string

export interface Course {
  readonly id: string
  readonly code: string
  readonly name: string
  /** Categorical color slot (0-7), assigned in fixed order. */
  readonly colorSlot: number
  /** No longer shown; kept so boards saved with them lose nothing. */
  readonly credits?: number
  readonly targetPercent?: number
}

export const SESSION_KINDS = ['Lecture', 'Lab', 'Tutorial', 'Seminar'] as const
export type SessionKind = (typeof SESSION_KINDS)[number]

/** A weekly recurring class. weekday: 0 = Sunday ... 6 = Saturday. */
export interface ClassSession {
  readonly id: string
  readonly courseId: string
  readonly weekday: number
  readonly start: ClockTime
  readonly end: ClockTime
  readonly location: string
  readonly kind: SessionKind
}

export const EVENT_KINDS = ['Study', 'Work', 'Social', 'Club', 'Appointment'] as const
export type EventKind = (typeof EVENT_KINDS)[number]

/** Where an imported calendar event came from. Events added here have no source. */
export interface EventSource {
  readonly provider: 'google'
  /** The provider's own event id (one occurrence of a recurring event). */
  readonly externalId: string
  /** A validated https link back to the event, if the provider gave one. */
  readonly webUrl: string | null
}

/** A one-off item on a specific date (shift, club meeting, appointment...). */
export interface LifeEvent {
  readonly id: string
  readonly title: string
  readonly date: ISODate
  readonly start: ClockTime
  readonly end: ClockTime
  readonly location: string
  readonly kind: EventKind
  readonly source?: EventSource
}

export const TASK_KINDS = ['Assignment', 'Exam', 'Reading', 'Work', 'Personal'] as const
export type TaskKind = (typeof TASK_KINDS)[number]

/** Where an imported task came from. Local tasks have no source. */
export interface TaskSource {
  readonly provider: 'teams'
  /** The provider's own id, e.g. the Teams assignment id. */
  readonly externalId: string
  /** The class it was set in, as the provider names it. */
  readonly className: string
  /** A validated https deep link back to the original, if the provider gave one. */
  readonly webUrl: string | null
}

export interface Task {
  readonly id: string
  readonly title: string
  readonly courseId: string | null
  readonly due: ISODateTime
  readonly kind: TaskKind
  readonly done: boolean
  readonly source?: TaskSource
}

/** A mark for a course. No longer shown; kept so boards saved with marks lose nothing. score is null until it is marked. */
export interface Assessment {
  readonly id: string
  readonly courseId: string
  readonly title: string
  /** Share of the final grade, in percent (0-100). */
  readonly weight: number
  /** Mark received, in percent (0-100). */
  readonly score: number | null
}

export const EXPENSE_CATEGORIES = ['Food', 'Groceries', 'Transport', 'Books', 'Social', 'Other'] as const
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number]

export interface Expense {
  readonly id: string
  readonly date: ISODate
  readonly amount: number
  readonly category: ExpenseCategory
  readonly note: string
}

/** Self-reported wellbeing for one day. Missing fields mean "not logged". */
export interface DayLog {
  readonly date: ISODate
  readonly sleepHours?: number
  readonly waterGlasses?: number
  readonly exerciseMinutes?: number
  /** 1 (rough) to 5 (great). */
  readonly mood?: number
}

export interface Habit {
  readonly id: string
  readonly name: string
  readonly doneDates: readonly ISODate[]
}

export interface Settings {
  readonly name: string
  readonly currency: string
  readonly weeklyBudget: number
  readonly sleepGoalHours: number
  readonly waterGoalGlasses: number
  /** Who the board is set up for. Missing on boards saved before it existed (treated as study). */
  readonly focus?: Focus
}

export const SCHEMA_VERSION = 1

export interface AppState {
  readonly version: typeof SCHEMA_VERSION
  readonly settings: Settings
  readonly courses: readonly Course[]
  readonly classes: readonly ClassSession[]
  readonly events: readonly LifeEvent[]
  readonly tasks: readonly Task[]
  readonly assessments: readonly Assessment[]
  readonly expenses: readonly Expense[]
  readonly logs: readonly DayLog[]
  readonly habits: readonly Habit[]
}

export type Severity = 'critical' | 'serious' | 'warning' | 'good'
/** What an alert is about — each topic has a home tile on the dashboard. */
export type Topic = 'overview' | 'tasks' | 'exams' | 'budget' | 'sleep' | 'habits'
