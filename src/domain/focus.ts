import type { Settings, TaskKind } from './types'

/**
 * Who CAMP is set up for. It changes words and hides what doesn't apply
 * (grades and courses are only for people who study); the board stays the same.
 */
export const FOCUSES = ['study', 'work', 'both', 'life'] as const
export type Focus = (typeof FOCUSES)[number]

export const FOCUS_OPTIONS: readonly { readonly id: Focus; readonly label: string }[] = [
  { id: 'study', label: 'Studying' },
  { id: 'work', label: 'Work' },
  { id: 'both', label: 'Work and study' },
  { id: 'life', label: 'Everyday life' },
]

/** Boards saved before this setting existed were all made by students. */
export const LEGACY_FOCUS: Focus = 'study'

export const isFocus = (v: unknown): v is Focus => FOCUSES.includes(v as Focus)

export const focusOf = (settings: Settings): Focus => settings.focus ?? LEGACY_FOCUS

/** Courses, grades and the class wording only show for people who study. */
export const studies = (focus: Focus): boolean => focus === 'study' || focus === 'both'

/** The second nav group: what you spend the day on. */
export const WORK_GROUP_LABEL: Readonly<Record<Focus, string>> = {
  study: 'Study',
  work: 'Work',
  both: 'Work & study',
  life: 'Plans',
}

export const TASKS_LABEL: Readonly<Record<Focus, string>> = {
  study: 'Assignments',
  work: 'Tasks',
  both: 'Tasks',
  life: 'To-dos',
}

export const TASKS_TITLE: Readonly<Record<Focus, string>> = {
  study: 'Assignments & to-dos',
  work: 'Tasks & to-dos',
  both: 'Tasks & assignments',
  life: 'To-dos',
}

export const timetableTitle = (focus: Focus) => (focus === 'study' ? 'Class timetable' : 'Weekly timetable')

/** The task types offered when adding one; study types only for people who study. */
export const taskKindsFor = (focus: Focus): readonly TaskKind[] =>
  focus === 'study'
    ? ['Assignment', 'Exam', 'Reading', 'Personal']
    : focus === 'both'
      ? ['Work', 'Assignment', 'Exam', 'Reading', 'Personal']
      : ['Work', 'Personal']

export const defaultTaskKind = (focus: Focus): TaskKind => (focus === 'study' ? 'Assignment' : focus === 'life' ? 'Personal' : 'Work')

export const TASK_PLACEHOLDER: Readonly<Record<Focus, string>> = {
  study: 'e.g. Problem set 10',
  work: 'e.g. Send the weekly report',
  both: 'e.g. Send the weekly report',
  life: 'e.g. Renew passport',
}
