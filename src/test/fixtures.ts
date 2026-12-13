import { SCHEMA_VERSION, type AppState } from '../domain/types'

/** A small, deterministic state for unit tests. Override any slice as needed. */
export function makeState(overrides: Partial<AppState> = {}): AppState {
  return {
    version: SCHEMA_VERSION,
    settings: {
      name: 'Sam',
      currency: 'USD',
      weeklyBudget: 140,
      sleepGoalHours: 8,
      waterGoalGlasses: 8,
    },
    courses: [
      { id: 'c1', code: 'CS201', name: 'Data Structures', credits: 4, colorSlot: 0, targetPercent: 85 },
      { id: 'c2', code: 'MATH210', name: 'Linear Algebra', credits: 3, colorSlot: 1, targetPercent: 80 },
    ],
    classes: [],
    events: [],
    tasks: [],
    assessments: [],
    expenses: [],
    logs: [],
    habits: [],
    ...overrides,
  }
}
