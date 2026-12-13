import { toClockTime, toISODate } from '../../domain/time'
import type { Course, Task } from '../../domain/types'
import { getAllPages, type GraphGet } from './graph'

/**
 * Teams (Microsoft Graph Education) → dashboard tasks.
 * Everything from the API is untrusted: shapes are checked, links must be https,
 * and anything we can't use is counted rather than silently dropped.
 */

export const CLASSES_PATH = '/education/me/classes'
// The list endpoint returns webUrl as null; the student's own submission carries the deep link and status.
export const ASSIGNMENTS_PATH = '/education/me/assignments?$expand=submissions'

/** Statuses a student can see. Drafts and scheduled ones aren't theirs yet. */
const VISIBLE_STATUSES = new Set(['assigned', 'published'])
const DONE_SUBMISSION_STATUSES = new Set(['submitted', 'returned', 'excused'])
const MAX_TITLE_LENGTH = 200

export interface TeamsClass {
  readonly id: string
  readonly name: string
  /** Every name the class goes by, upper-cased with punctuation and spaces removed. */
  readonly searchText: string
}

export interface TeamsAssignment {
  readonly id: string
  readonly classId: string
  readonly title: string
  readonly due: Date
  readonly submissionStatus: string | null
  readonly webUrl: string | null
}

export interface TeamsSyncResult {
  readonly tasks: Task[]
  /** Student-visible assignments we couldn't import (no due date, malformed). */
  readonly skipped: number
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() !== '' ? v.trim() : null)
const normalize = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '')

function itemsOf(raw: unknown): unknown[] {
  if (Array.isArray(raw)) return raw
  return isRecord(raw) && Array.isArray(raw.value) ? raw.value : []
}

function safeHttpsUrl(v: unknown): string | null {
  const s = str(v)
  if (!s) return null
  try {
    return new URL(s).protocol === 'https:' ? s : null
  } catch {
    return null
  }
}

export function parseClasses(raw: unknown): TeamsClass[] {
  return itemsOf(raw).flatMap((c) => {
    if (!isRecord(c)) return []
    const id = str(c.id)
    const name = str(c.displayName)
    if (!id || !name) return []
    const aliases = [name, str(c.classCode), str(c.externalName), str(c.mailNickname)].filter((s): s is string => s !== null)
    return [{ id, name, searchText: aliases.map(normalize).join('|') }]
  })
}

function parseSubmission(v: unknown): { status: string | null; webUrl: string | null } {
  const first = Array.isArray(v) ? v.find(isRecord) : undefined
  return { status: str(first?.status), webUrl: safeHttpsUrl(first?.webUrl) }
}

export function parseAssignments(raw: unknown): { assignments: TeamsAssignment[]; skipped: number } {
  const assignments: TeamsAssignment[] = []
  let skipped = 0
  for (const a of itemsOf(raw)) {
    if (isRecord(a) && typeof a.status === 'string' && !VISIBLE_STATUSES.has(a.status)) continue
    const id = isRecord(a) ? str(a.id) : null
    const title = isRecord(a) ? str(a.displayName) : null
    const due = isRecord(a) && typeof a.dueDateTime === 'string' ? new Date(a.dueDateTime) : null
    if (!isRecord(a) || !id || !title || !due || Number.isNaN(due.getTime())) {
      skipped += 1
      continue
    }
    const submission = parseSubmission(a.submissions)
    assignments.push({
      id,
      classId: str(a.classId) ?? '',
      title: title.slice(0, MAX_TITLE_LENGTH),
      due,
      submissionStatus: submission.status,
      webUrl: submission.webUrl,
    })
  }
  return { assignments, skipped }
}

/** Match by course code appearing in any of the class's names ("CS 201 – Data Structures" → CS201). */
function courseFor(cls: TeamsClass | undefined, courses: readonly Course[]): Course | undefined {
  if (!cls) return undefined
  const longestFirst = [...courses].sort((a, b) => b.code.length - a.code.length)
  return longestFirst.find((c) => normalize(c.code) !== '' && cls.searchText.includes(normalize(c.code)))
}

export function assignmentsToTasks(
  assignments: readonly TeamsAssignment[],
  classes: readonly TeamsClass[],
  courses: readonly Course[],
): Task[] {
  const classById = new Map(classes.map((c) => [c.id, c]))
  return assignments.map((a) => {
    const cls = classById.get(a.classId)
    return {
      id: `teams-${a.id}`,
      title: a.title,
      courseId: courseFor(cls, courses)?.id ?? null,
      due: `${toISODate(a.due)}T${toClockTime(a.due)}`,
      kind: 'Assignment',
      done: a.submissionStatus !== null && DONE_SUBMISSION_STATUSES.has(a.submissionStatus),
      source: { provider: 'teams', externalId: a.id, className: cls?.name ?? 'Microsoft Teams', webUrl: a.webUrl },
    }
  })
}

export async function fetchTeamsTasks(get: GraphGet, courses: readonly Course[]): Promise<TeamsSyncResult> {
  const [rawClasses, rawAssignments] = await Promise.all([getAllPages(get, CLASSES_PATH), getAllPages(get, ASSIGNMENTS_PATH)])
  const { assignments, skipped } = parseAssignments(rawAssignments)
  return { tasks: assignmentsToTasks(assignments, parseClasses(rawClasses), courses), skipped }
}
