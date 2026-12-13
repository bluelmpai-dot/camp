import { isFocus } from '../domain/focus'
import { SCHEMA_VERSION, type AppState } from '../domain/types'

export const STORAGE_KEY = 'student-dashboard:v1'

/** The subset of the Web Storage API we use — injectable for tests. */
export interface KeyValueStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

const LIST_KEYS = ['courses', 'classes', 'events', 'tasks', 'assessments', 'expenses', 'habits'] as const

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

const hasStringId = (v: unknown): boolean => isRecord(v) && typeof v.id === 'string'

function isValidSettings(v: unknown): boolean {
  return (
    isRecord(v) &&
    typeof v.name === 'string' &&
    typeof v.currency === 'string' &&
    typeof v.weeklyBudget === 'number' &&
    typeof v.sleepGoalHours === 'number' &&
    typeof v.waterGoalGlasses === 'number' &&
    (v.focus === undefined || isFocus(v.focus))
  )
}

/** Optional on tasks; when present it must be a well-formed provider link. */
function isValidTaskSource(v: unknown): boolean {
  if (v === undefined) return true
  return (
    isRecord(v) &&
    v.provider === 'teams' &&
    typeof v.externalId === 'string' &&
    typeof v.className === 'string' &&
    (v.webUrl === null || (typeof v.webUrl === 'string' && v.webUrl.startsWith('https://')))
  )
}

const isHttpsOrNull = (v: unknown) => v === null || (typeof v === 'string' && v.startsWith('https://'))

/** Optional on events; when present it must be a well-formed calendar link. */
function isValidEventSource(v: unknown): boolean {
  if (v === undefined) return true
  return isRecord(v) && v.provider === 'google' && typeof v.externalId === 'string' && isHttpsOrNull(v.webUrl)
}

/** Structural check of untrusted stored data before we let it into the app. */
export function isAppState(v: unknown): v is AppState {
  if (!isRecord(v) || v.version !== SCHEMA_VERSION || !isValidSettings(v.settings)) return false
  const listsOk = LIST_KEYS.every((key) => Array.isArray(v[key]) && (v[key] as unknown[]).every(hasStringId))
  const logsOk = Array.isArray(v.logs) && v.logs.every((l) => isRecord(l) && typeof l.date === 'string')
  const sourcesOk =
    listsOk &&
    (v.tasks as Record<string, unknown>[]).every((t) => isValidTaskSource(t.source)) &&
    (v.events as Record<string, unknown>[]).every((e) => isValidEventSource(e.source))
  return listsOk && logsOk && sourcesOk
}

export function loadState(storage: KeyValueStorage): AppState | null {
  const raw = storage.getItem(STORAGE_KEY)
  if (raw === null) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    if (isAppState(parsed)) return parsed
    console.warn('[student-dashboard] Stored data did not match the expected shape; starting fresh.')
    return null
  } catch (error) {
    console.warn('[student-dashboard] Could not parse stored data; starting fresh.', error)
    return null
  }
}

/** Returns false (instead of throwing) when storage is full or unavailable. */
export function saveState(storage: KeyValueStorage, state: AppState): boolean {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state))
    return true
  } catch (error) {
    console.warn('[student-dashboard] Could not save data.', error)
    return false
  }
}
