export const ADD_KINDS = ['Task', 'Expense', 'Event', 'Class', 'Grade', 'Course'] as const
export type AddKind = (typeof ADD_KINDS)[number]

/** Kinds that only make sense for someone who studies. */
export const STUDY_ONLY_KINDS: readonly AddKind[] = ['Class', 'Grade', 'Course']

export type OpenAdd = (kind: AddKind) => void
