import { describe, expect, it, vi } from 'vitest'
import { toClockTime, toISODate } from '../../domain/time'
import { makeState } from '../../test/fixtures'
import { assignmentsToTasks, fetchTeamsTasks, parseAssignments, parseClasses } from './assignments'
import { teamsConfigFromEnv } from './client'
import { describeTeamsError } from './errors'
import { createGraphGet, GraphError } from './graph'

const { courses } = makeState()

const localDateTime = (utc: string) => {
  const d = new Date(utc)
  return `${toISODate(d)}T${toClockTime(d)}`
}

const rawClass = {
  id: 'cls-1',
  displayName: 'CS 201 – Data Structures (Fall)',
  classCode: null,
  externalName: null,
  mailNickname: 'cs201fall',
}
const rawAssignment = (overrides: Record<string, unknown> = {}) => ({
  id: 'a-1',
  classId: 'cls-1',
  displayName: 'Lab 7 — graphs',
  dueDateTime: '2026-12-15T04:59:00Z',
  status: 'assigned',
  submissions: [{ status: 'working', webUrl: 'https://teams.microsoft.com/l/entity/abc' }],
  ...overrides,
})

describe('parseAssignments', () => {
  it('keeps student-visible assignments and counts what it had to skip', () => {
    const { assignments, skipped } = parseAssignments({
      value: [
        rawAssignment(),
        rawAssignment({ id: 'a-2', status: 'published', submissions: undefined }),
        rawAssignment({ id: 'draft', status: 'draft' }),
        rawAssignment({ id: 'no-due', dueDateTime: null }),
        rawAssignment({ id: 'bad-date', dueDateTime: 'soon' }),
        { nonsense: true },
        'not even an object',
      ],
    })
    expect(assignments.map((a) => a.id)).toEqual(['a-1', 'a-2'])
    expect(skipped).toBe(4)
  })

  it('never trusts a non-https link from the API', () => {
    const { assignments } = parseAssignments({
      value: [rawAssignment({ submissions: [{ status: 'working', webUrl: 'javascript:alert(1)' }] })],
    })
    expect(assignments[0].webUrl).toBeNull()
  })

  it('treats a missing or malformed payload as empty', () => {
    expect(parseAssignments(null)).toEqual({ assignments: [], skipped: 0 })
    expect(parseAssignments({ value: 'nope' })).toEqual({ assignments: [], skipped: 0 })
  })
})

describe('assignmentsToTasks', () => {
  it('maps a Teams assignment to a task on the matching course, due in local time', () => {
    const { assignments } = parseAssignments({ value: [rawAssignment()] })
    const [task] = assignmentsToTasks(assignments, parseClasses({ value: [rawClass] }), courses)

    expect(task).toEqual({
      id: 'teams-a-1',
      title: 'Lab 7 — graphs',
      courseId: 'c1',
      due: localDateTime('2026-12-15T04:59:00Z'),
      kind: 'Assignment',
      done: false,
      source: {
        provider: 'teams',
        externalId: 'a-1',
        className: 'CS 201 – Data Structures (Fall)',
        webUrl: 'https://teams.microsoft.com/l/entity/abc',
      },
    })
  })

  it('marks handed-in, returned and excused work as done', () => {
    const statuses = ['submitted', 'returned', 'excused', 'working', 'reassigned']
    const { assignments } = parseAssignments({
      value: statuses.map((status, i) => rawAssignment({ id: `a-${i}`, submissions: [{ status }] })),
    })
    expect(assignmentsToTasks(assignments, [], courses).map((t) => t.done)).toEqual([true, true, true, false, false])
  })

  it('leaves the course empty when no class name contains a course code', () => {
    const { assignments } = parseAssignments({ value: [rawAssignment({ classId: 'cls-x' })] })
    const classes = parseClasses({ value: [{ id: 'cls-x', displayName: 'Homeroom 9B' }] })
    const [task] = assignmentsToTasks(assignments, classes, courses)
    expect(task.courseId).toBeNull()
    expect(task.source?.className).toBe('Homeroom 9B')
  })
})

describe('fetchTeamsTasks', () => {
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

  it('reads classes and every page of assignments with the bearer token', async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (url.includes('/education/me/classes')) return json({ value: [rawClass] })
      if (url.includes('page=2')) return json({ value: [rawAssignment({ id: 'a-2' })] })
      return json({ value: [rawAssignment()], '@odata.nextLink': 'https://graph.microsoft.com/v1.0/education/me/assignments?page=2' })
    })
    const get = createGraphGet(async () => 'token-123', fetchMock as unknown as typeof fetch)

    const result = await fetchTeamsTasks(get, courses)

    expect(result.tasks.map((t) => t.id)).toEqual(['teams-a-1', 'teams-a-2'])
    expect(result.skipped).toBe(0)
    expect(fetchMock).toHaveBeenCalledTimes(3)
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(new Headers(init.headers).get('Authorization')).toBe('Bearer token-123')
  })

  it('refuses to follow a next link to another host', async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (url.includes('/education/me/classes')) return json({ value: [] })
      return json({ value: [], '@odata.nextLink': 'https://evil.example.com/steal' })
    })
    const get = createGraphGet(async () => 't', fetchMock as unknown as typeof fetch)
    await expect(fetchTeamsTasks(get, courses)).rejects.toBeInstanceOf(GraphError)
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes('evil'))).toBe(false)
  })

  it('surfaces an HTTP failure as a GraphError carrying the status', async () => {
    const get = createGraphGet(async () => 't', (async () => json({ error: { code: 'Forbidden' } }, 403)) as unknown as typeof fetch)
    await expect(fetchTeamsTasks(get, courses)).rejects.toMatchObject({ name: 'GraphError', status: 403 })
  })
})

describe('describeTeamsError', () => {
  it('turns Graph and sign-in failures into plain next steps', () => {
    expect(describeTeamsError(new GraphError('x', 401))).toMatch(/sign in again/i)
    expect(describeTeamsError(new GraphError('x', 403))).toMatch(/school/i)
    expect(describeTeamsError(new GraphError('x', null))).toMatch(/connection/i)
    expect(describeTeamsError(Object.assign(new Error('closed'), { errorCode: 'user_cancelled' }))).toBe('Sign-in was cancelled.')
    expect(describeTeamsError(Object.assign(new Error('x'), { errorCode: 'consent_required' }))).toMatch(/consent|school/i)
    expect(describeTeamsError('weird')).toMatch(/try again/i)
  })
})

describe('teamsConfigFromEnv', () => {
  const id = '11111111-2222-3333-4444-555555555555'
  it('is off unless a valid app (client) ID is set', () => {
    expect(teamsConfigFromEnv({}, 'http://localhost:5173')).toBeNull()
    expect(teamsConfigFromEnv({ VITE_MS_CLIENT_ID: 'not-a-guid' }, 'http://localhost:5173')).toBeNull()
  })
  it('defaults to work-or-school accounts and rejects a malformed tenant', () => {
    expect(teamsConfigFromEnv({ VITE_MS_CLIENT_ID: id }, 'http://localhost:5173')).toEqual({
      clientId: id,
      authority: 'https://login.microsoftonline.com/organizations',
      redirectUri: 'http://localhost:5173',
    })
    expect(teamsConfigFromEnv({ VITE_MS_CLIENT_ID: id, VITE_MS_TENANT: 'contoso.edu' }, 'x')?.authority).toBe(
      'https://login.microsoftonline.com/contoso.edu',
    )
    expect(teamsConfigFromEnv({ VITE_MS_CLIENT_ID: id, VITE_MS_TENANT: '../evil' }, 'x')).toBeNull()
  })
})
