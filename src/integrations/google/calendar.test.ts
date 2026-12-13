import { afterEach, describe, expect, it, vi } from 'vitest'
import { toClockTime, toISODate } from '../../domain/time'
import { makeState } from '../../test/fixtures'
import { fetchGoogleEvents, parseGoogleEvents, syncWindow } from './calendar'
import { createGoogleCalendarClient, googleConfigFromEnv } from './client'
import { describeGoogleError } from './errors'
import { createGoogleGet, GoogleApiError } from './googleApi'

const local = (iso: string) => {
  const d = new Date(iso)
  return { date: toISODate(d), time: toClockTime(d) }
}
/** Local wall-clock time in December 2026 (the 14th is a Monday). */
const at = (day: number, hour: number, minute = 0) => new Date(2026, 11, day, hour, minute).toISOString()

const event = (overrides: Record<string, unknown> = {}) => ({
  id: 'g1',
  status: 'confirmed',
  summary: 'Dentist',
  location: '12 Main St',
  start: { dateTime: at(14, 15) },
  end: { dateTime: at(14, 16) },
  htmlLink: 'https://www.google.com/calendar/event?eid=abc',
  ...overrides,
})

const schedule = makeState()

describe('parseGoogleEvents', () => {
  it('maps a timed event to a schedule event in local time, linked back to Google', () => {
    const { events, skipped } = parseGoogleEvents([event()], schedule)
    const start = local(at(14, 15))
    expect(skipped).toBe(0)
    expect(events).toEqual([
      {
        id: 'google-g1',
        title: 'Dentist',
        date: start.date,
        start: start.time,
        end: local(at(14, 16)).time,
        location: '12 Main St',
        kind: 'Appointment',
        source: { provider: 'google', externalId: 'g1', webUrl: 'https://www.google.com/calendar/event?eid=abc' },
      },
    ])
  })

  it('skips all-day, cancelled, declined, working-location and malformed events', () => {
    const { events, skipped } = parseGoogleEvents(
      [
        event({ id: 'all-day', start: { date: '2026-12-14' }, end: { date: '2026-12-15' } }),
        event({ id: 'cancelled', status: 'cancelled' }),
        event({ id: 'declined', attendees: [{ self: true, responseStatus: 'declined' }] }),
        event({ id: 'wfh', eventType: 'workingLocation' }),
        event({ id: 'zero', end: { dateTime: at(14, 15) } }),
        event({ id: 'garbage', start: { dateTime: 'whenever' } }),
        { summary: 'no id' },
        42,
        event({ id: 'keeper', attendees: [{ self: true, responseStatus: 'accepted' }] }),
      ],
      schedule,
    )
    expect(events.map((e) => e.id)).toEqual(['google-keeper'])
    expect(skipped).toBe(8)
  })

  it('ends an event that runs past midnight at the end of its first day', () => {
    const { events } = parseGoogleEvents([event({ start: { dateTime: at(14, 22) }, end: { dateTime: at(15, 2) } })], schedule)
    expect(events[0]).toMatchObject({ date: '2026-12-14', start: '22:00', end: '23:59' })
  })

  it("doesn't duplicate a class that's already on the weekly timetable", () => {
    const withClass = makeState({
      classes: [{ id: 'k', courseId: 'c1', weekday: 1, start: '09:00', end: '10:30', location: '', kind: 'Lecture' }],
    })
    const { events, skipped } = parseGoogleEvents(
      [
        event({ id: 'dup', summary: 'CS 201 lecture', start: { dateTime: at(14, 9) }, end: { dateTime: at(14, 10, 30) } }),
        event({ id: 'other' }),
      ],
      withClass,
    )
    expect(events.map((e) => e.id)).toEqual(['google-other'])
    expect(skipped).toBe(1)
  })

  it('drops links that are not https Google links and names untitled events', () => {
    const { events } = parseGoogleEvents([event({ summary: '  ', htmlLink: 'javascript:alert(1)' })], schedule)
    expect(events[0].title).toBe('Busy')
    expect(events[0].source?.webUrl).toBeNull()
  })
})

describe('syncWindow', () => {
  it('covers the previous week through six weeks ahead', () => {
    const { timeMin, timeMax } = syncWindow('2026-12-12')
    expect(new Date(timeMin).getTime()).toBe(new Date(2026, 11, 5).getTime())
    expect(new Date(timeMax).getTime()).toBe(new Date(2027, 0, 23).getTime())
  })
})

describe('fetchGoogleEvents', () => {
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

  it('reads every page of the primary calendar for the sync window with the bearer token', async () => {
    const fetchMock = vi.fn(async (url: string) =>
      url.includes('pageToken=p2') ? json({ items: [event({ id: 'g2' })] }) : json({ items: [event()], nextPageToken: 'p2' }),
    )
    const get = createGoogleGet(async () => 'tok', fetchMock as unknown as typeof fetch)

    const result = await fetchGoogleEvents(get, schedule, '2026-12-12')

    expect(result.events.map((e) => e.id)).toEqual(['google-g1', 'google-g2'])
    const [firstUrl, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    const url = new URL(firstUrl)
    expect(url.origin + url.pathname).toBe('https://www.googleapis.com/calendar/v3/calendars/primary/events')
    expect(url.searchParams.get('singleEvents')).toBe('true')
    expect(url.searchParams.get('orderBy')).toBe('startTime')
    expect(url.searchParams.get('timeMin')).toBe(syncWindow('2026-12-12').timeMin)
    expect(new Headers(init.headers).get('Authorization')).toBe('Bearer tok')
  })

  it('surfaces an HTTP failure as a GoogleApiError with its status', async () => {
    const get = createGoogleGet(async () => 't', (async () => json({}, 403)) as unknown as typeof fetch)
    await expect(fetchGoogleEvents(get, schedule, '2026-12-12')).rejects.toMatchObject({ name: 'GoogleApiError', status: 403 })
  })

  it('never sends the token anywhere but googleapis.com', async () => {
    const fetchMock = vi.fn()
    const get = createGoogleGet(async () => 't', fetchMock as unknown as typeof fetch)
    await expect(get('https://evil.example.com/x')).rejects.toBeInstanceOf(GoogleApiError)
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

describe('googleConfigFromEnv', () => {
  it('needs a well-formed OAuth web client ID', () => {
    expect(googleConfigFromEnv({})).toBeNull()
    expect(googleConfigFromEnv({ VITE_GOOGLE_CLIENT_ID: 'nope' })).toBeNull()
    expect(googleConfigFromEnv({ VITE_GOOGLE_CLIENT_ID: '1234-abc.apps.googleusercontent.com' })).toEqual({
      clientId: '1234-abc.apps.googleusercontent.com',
    })
  })
})

describe('describeGoogleError', () => {
  it('explains failures in plain language', () => {
    expect(describeGoogleError(new GoogleApiError('x', 401))).toMatch(/sign in again/i)
    expect(describeGoogleError(new GoogleApiError('x', 403))).toMatch(/access/i)
    expect(describeGoogleError(new GoogleApiError('x', null))).toMatch(/connection/i)
    expect(describeGoogleError(Object.assign(new Error('x'), { type: 'popup_closed' }))).toBe('Sign-in was cancelled.')
    expect(describeGoogleError(Object.assign(new Error('x'), { type: 'popup_failed_to_open' }))).toMatch(/pop-ups/i)
    expect(describeGoogleError(Object.assign(new Error('x'), { code: 'scope_not_granted' }))).toMatch(/calendar access/i)
    expect(describeGoogleError(null)).toMatch(/try again/i)
  })
})

describe('createGoogleCalendarClient', () => {
  const clientId = '1234-abc.apps.googleusercontent.com'

  function fakeGis(granted = true) {
    const requests: string[] = []
    const revoke = vi.fn()
    const oauth2 = {
      initTokenClient: (config: { callback: (r: object) => void }) => ({
        requestAccessToken: ({ prompt }: { prompt: string }) => {
          requests.push(prompt)
          config.callback({ access_token: `tok-${requests.length}`, expires_in: 3599 })
        },
      }),
      hasGrantedAllScopes: () => granted,
      revoke,
    }
    window.google = { accounts: { oauth2: oauth2 as never } }
    return { requests, revoke }
  }

  afterEach(() => {
    delete window.google
    window.localStorage.clear()
    vi.unstubAllGlobals()
  })

  it('signs in with consent, remembers the account, reuses the token, and revokes it on sign-out', async () => {
    const gis = fakeGis()
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ summary: 'alex@gmail.com' }), { status: 200 })),
    )
    const client = createGoogleCalendarClient({ clientId })

    expect(await client.signIn()).toEqual({ name: 'Google Calendar', username: 'alex@gmail.com' })
    expect(await client.getToken()).toBe('tok-1')
    expect(gis.requests).toEqual(['consent'])
    expect(await createGoogleCalendarClient({ clientId }).restore()).toEqual({ name: 'Google Calendar', username: 'alex@gmail.com' })

    await client.signOut()
    expect(gis.revoke).toHaveBeenCalledWith('tok-1')
    expect(await client.restore()).toBeNull()
  })

  it('refuses a token without calendar access', async () => {
    fakeGis(false)
    await expect(createGoogleCalendarClient({ clientId }).getToken()).rejects.toMatchObject({ code: 'scope_not_granted' })
  })

  it('ignores a tampered stored account', async () => {
    window.localStorage.setItem('student-dashboard:google-account', '{"name": 5}')
    expect(await createGoogleCalendarClient({ clientId }).restore()).toBeNull()
  })
})
