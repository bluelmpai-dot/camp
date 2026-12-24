export const ADD_KINDS = ['Task', 'Expense', 'Event', 'Class', 'Course'] as const
export type AddKind = (typeof ADD_KINDS)[number]

/** Kinds that only make sense for someone who studies. */
export const STUDY_ONLY_KINDS: readonly AddKind[] = ['Class', 'Course']

export type OpenAdd = (kind: AddKind) => void
