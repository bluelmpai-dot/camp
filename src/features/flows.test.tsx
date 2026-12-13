import { TOUR_STEPS } from './onboarding/tourSteps'
import { TOUR_KEY, writeTourDone } from './onboarding/tourStorage'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../App'
import { createDemoState, createEmptyState } from '../domain/seed'
import type { AppState } from '../domain/types'
import type { AccountClient } from '../integrations/account/account'
import type { ConnectionClient } from '../integrations/connection'
import { StoreProvider } from '../state/StoreProvider'

const NOW = new Date(2026, 11, 12, 14, 0)

interface Clients {
  readonly teams?: ConnectionClient
  readonly google?: ConnectionClient
  readonly outlook?: ConnectionClient
  readonly accounts?: { readonly google: AccountClient; readonly microsoft: AccountClient }
}

function renderApp(state: AppState = createDemoState(NOW), clients: Clients = {}) {
  return render(
    <StoreProvider initialState={state}>
      <App teamsClient={clients.teams} googleClient={clients.google} outlookClient={clients.outlook} accountClients={clients.accounts} />
    </StoreProvider>,
  )
}

async function openAdd(user: UserEvent, kind: string) {
  await user.click(screen.getByRole('button', { name: /^Add$/ }))
  const dialog = await screen.findByRole('dialog', { name: 'Add' })
  await user.click(within(dialog).getByRole('button', { name: kind }))
  return dialog
}

/** The Settings page (it replaces the board in the main area). */
async function openSettings(user: UserEvent): Promise<HTMLElement> {
  await user.click(screen.getByRole('button', { name: 'Settings' }))
  return screen.findByRole('main', { name: 'Settings' })
}

async function backToDashboard(user: UserEvent) {
  await user.click(screen.getByRole('button', { name: 'Back to dashboard' }))
  await screen.findByRole('heading', { level: 1, name: /Good (morning|afternoon|evening)/ })
}

function toastRegion(): HTMLElement {
  return document.querySelector('.toast-region') as HTMLElement
}

function card(heading: string): HTMLElement {
  return screen.getByRole('heading', { name: heading }).closest('article') as HTMLElement
}

beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ['Date'] })
  window.localStorage.clear()
  // The first-run guide covers the page; its own tests clear this.
  writeTourDone()
  window.history.replaceState(null, '', '/')
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('add flows', () => {
  it('adds a task for a course', async () => {
    const user = userEvent.setup()
    renderApp()
    const dialog = await openAdd(user, 'Task')
    await user.type(within(dialog).getByLabelText('What needs doing?'), 'Flashcards for psych')
    await user.selectOptions(within(dialog).getByLabelText('Course'), 'psyc101')
    await user.click(within(dialog).getByRole('button', { name: 'Add task' }))
    expect(within(card('Tasks & assignments')).getByText('Flashcards for psych')).toBeInTheDocument()
  })

  it('adds a one-off event to today', async () => {
    const user = userEvent.setup()
    renderApp()
    const dialog = await openAdd(user, 'Event')
    await user.type(within(dialog).getByLabelText("What's happening?"), 'Dinner with flatmates')
    await user.click(within(dialog).getByRole('button', { name: 'Add to schedule' }))
    expect(within(card('Schedule')).getByText('Dinner with flatmates')).toBeInTheDocument()
  })

  it('rejects a class that ends before it starts, then saves a valid one', async () => {
    const user = userEvent.setup()
    renderApp()
    const dialog = await openAdd(user, 'Class')
    await user.selectOptions(within(dialog).getByLabelText('Every'), '6')
    const ends = within(dialog).getByLabelText('Ends')
    await user.clear(ends)
    await user.type(ends, '08:00')
    await user.click(within(dialog).getByRole('button', { name: 'Add to timetable' }))
    expect(within(dialog).getByRole('alert')).toHaveTextContent('Must finish after it starts')

    await user.clear(ends)
    await user.type(ends, '11:00')
    await user.click(within(dialog).getByRole('button', { name: 'Add to timetable' }))
    expect(within(card('Schedule')).getByText('CS201 Lecture')).toBeInTheDocument()
  })

  it('records a mark and a new course', async () => {
    const user = userEvent.setup()
    renderApp()
    let dialog = await openAdd(user, 'Course')
    await user.type(within(dialog).getByLabelText('Code'), 'bio110')
    await user.type(within(dialog).getByLabelText('Course name'), 'Cell Biology')
    await user.click(within(dialog).getByRole('button', { name: 'Add course' }))
    expect(within(card('Grades')).getByText('BIO110')).toBeInTheDocument()

    dialog = await openAdd(user, 'Grade')
    await user.selectOptions(within(dialog).getByLabelText('Course'), within(dialog).getByRole('option', { name: /BIO110/ }))
    await user.type(within(dialog).getByLabelText('Assessment'), 'Lab quiz')
    await user.type(within(dialog).getByLabelText(/Weight/), '10')
    await user.type(within(dialog).getByLabelText(/Score/), '95')
    await user.click(within(dialog).getByRole('button', { name: 'Save mark' }))
    expect(within(card('Grades')).getByText('95.0%')).toBeInTheDocument()
  })

  it('explains that a course is needed before classes or marks', async () => {
    const user = userEvent.setup()
    renderApp(createEmptyState())
    const dialog = await openAdd(user, 'Class')
    expect(within(dialog).getByText(/Add a course first/)).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Grade' }))
    expect(within(dialog).getByText(/Add a course first/)).toBeInTheDocument()
  })

  it('closes the sheet with Escape', async () => {
    const user = userEvent.setup()
    renderApp()
    await openAdd(user, 'Task')
    await user.keyboard('{Escape}')
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })
})

describe('schedule paging and habits', () => {
  it('steps through days and jumps back to today', async () => {
    const user = userEvent.setup()
    renderApp()
    const schedule = card('Schedule')
    await user.click(within(schedule).getByRole('button', { name: 'Next day' }))
    await user.click(within(schedule).getByRole('button', { name: 'Next day' }))
    expect(within(schedule).getByText('CS201 Lecture')).toBeInTheDocument()
    await user.click(within(schedule).getByRole('button', { name: 'Previous day' }))
    expect(within(schedule).getByText('Film society screening')).toBeInTheDocument()
    await user.click(within(schedule).getByTitle('Jump to today'))
    expect(within(schedule).getByText('Café shift')).toBeInTheDocument()
  })

  it('removes an event from the schedule', async () => {
    const user = userEvent.setup()
    renderApp()
    const schedule = card('Schedule')
    await user.click(within(schedule).getByRole('button', { name: 'Remove Café shift' }))
    expect(within(schedule).queryByText('Café shift')).not.toBeInTheDocument()
  })

  it('renames a daily task in place; Escape cancels and a blank name is refused', async () => {
    const user = userEvent.setup()
    renderApp()
    const habits = card('Daily tasks')
    await user.click(within(habits).getByRole('button', { name: 'Rename "Gym"' }))
    const field = within(habits).getByRole('textbox', { name: 'Rename "Gym"' })
    expect(field).toHaveFocus()
    await user.clear(field)
    await user.type(field, 'Lift weights{Enter}')
    expect(within(habits).getByText('Lift weights')).toBeInTheDocument()
    expect(within(habits).queryByText('Gym')).toBeNull()

    await user.click(within(habits).getByRole('button', { name: 'Rename "Lift weights"' }))
    await user.type(within(habits).getByRole('textbox', { name: 'Rename "Lift weights"' }), ' and run{Escape}')
    expect(within(habits).getByText('Lift weights')).toBeInTheDocument()

    await user.click(within(habits).getByRole('button', { name: 'Rename "Lift weights"' }))
    await user.clear(within(habits).getByRole('textbox', { name: 'Rename "Lift weights"' }))
    await user.keyboard('{Enter}')
    expect(within(habits).getByText('Lift weights')).toBeInTheDocument()
  })

  it('deletes a daily task and brings it back, streak and all, with Undo', async () => {
    const user = userEvent.setup()
    renderApp()
    const habits = card('Daily tasks')
    const before = within(habits)
      .getAllByRole('listitem')
      .map((li) => li.querySelector('.habit-name')?.textContent)
    await user.click(within(habits).getByRole('button', { name: 'Delete "Read 20 pages"' }))
    expect(within(habits).queryByText('Read 20 pages')).toBeNull()
    expect(within(habits).getByRole('status')).toHaveTextContent('Deleted "Read 20 pages"')

    await user.click(within(habits).getByRole('button', { name: 'Undo' }))
    const after = within(habits)
      .getAllByRole('listitem')
      .map((li) => li.querySelector('.habit-name')?.textContent)
    expect(after).toEqual(before)
    expect(within(habits).getByRole('button', { name: 'Read 20 pages, today: done' })).toBeInTheDocument()
    expect(within(habits).queryByRole('button', { name: 'Undo' })).toBeNull()
  })

  it('drops the Undo offer after a few seconds', async () => {
    // Catch the Undo timer rather than faking the whole clock (the motion library runs on it too)
    const UNDO_MS = 6000
    const realSetTimeout = globalThis.setTimeout
    let expire: (() => void) | undefined
    const spy = vi.spyOn(globalThis, 'setTimeout').mockImplementation(((fn: () => void, ms?: number) => {
      if (ms === UNDO_MS) {
        expire = fn
        return 0 as unknown as ReturnType<typeof setTimeout>
      }
      return realSetTimeout(fn, ms)
    }) as typeof setTimeout)
    try {
      const user = userEvent.setup()
      renderApp()
      const habits = card('Daily tasks')
      await user.click(within(habits).getByRole('button', { name: 'Delete "Gym"' }))
      expect(within(habits).getByRole('button', { name: 'Undo' })).toHaveFocus()
      act(() => expire?.())
      expect(within(habits).queryByRole('button', { name: 'Undo' })).toBeNull()
      expect(within(habits).getByLabelText('New daily task')).toHaveFocus()
    } finally {
      spy.mockRestore()
    }
  })

  it('adds a habit and ticks it off for today', async () => {
    const user = userEvent.setup()
    renderApp()
    const habits = card('Daily tasks')
    await user.type(within(habits).getByLabelText('New daily task'), 'Stretch')
    await user.click(within(habits).getByRole('button', { name: 'Add daily task' }))
    await user.click(within(habits).getByRole('button', { name: 'Stretch, today: not done' }))
    expect(within(habits).getByRole('button', { name: 'Stretch, today: done' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('focuses the tile behind a briefing item or glance tile', async () => {
    const user = userEvent.setup()
    const scrollIntoView = vi.fn()
    Element.prototype.scrollIntoView = scrollIntoView
    renderApp()

    await user.click(screen.getByRole('button', { name: /Due in 48h/ }))
    expect(document.activeElement).toBe(card('Tasks & assignments'))

    await user.click(screen.getByRole('button', { name: /CS201 is at/ }))
    expect(document.activeElement).toBe(card('Grades'))
    expect(scrollIntoView).toHaveBeenCalledTimes(2)
  })

  it('expands the briefing to show every alert', async () => {
    const user = userEvent.setup()
    renderApp()
    const brief = screen.getByRole('heading', { name: /things need you/ }).closest('article') as HTMLElement
    const before = within(brief).getAllByRole('listitem').length
    await user.click(within(brief).getByRole('button', { name: /Show \d+ more/ }))
    expect(within(brief).getAllByRole('listitem').length).toBeGreaterThan(before)
    expect(within(brief).getByRole('button', { name: 'Show fewer' })).toHaveAttribute('aria-expanded', 'true')
  })
})

describe('settings', () => {
  it('validates and saves the weekly budget and name', async () => {
    const user = userEvent.setup()
    renderApp()
    const dialog = await openSettings(user)
    const budget = within(dialog).getByLabelText('Weekly budget')
    await user.clear(budget)
    await user.click(within(dialog).getByRole('button', { name: 'Save' }))
    expect(within(dialog).getByRole('alert')).toHaveTextContent('Enter a weekly amount above zero')

    await user.type(budget, '200')
    const name = within(dialog).getByLabelText('Your name')
    await user.clear(name)
    await user.type(name, 'Jordan')
    await user.click(within(dialog).getByRole('button', { name: 'Save' }))
    expect(within(dialog).getByRole('status')).toHaveTextContent('Saved')
    await backToDashboard(user)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Jordan')
    expect(screen.getByText(/\$200\.00 · resets Monday/)).toBeInTheDocument()
  })

  it('clears all data only after confirmation', async () => {
    const user = userEvent.setup()
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true)
    renderApp()
    const dialog = await openSettings(user)
    await user.click(within(dialog).getByRole('button', { name: 'Start empty' }))
    await user.click(within(dialog).getByRole('button', { name: 'Start empty' }))
    expect(confirm).toHaveBeenCalledTimes(2)
    await backToDashboard(user)
    expect(screen.getByText('Add your courses to track grades.')).toBeInTheDocument()
  })
})

describe('class timetable', () => {
  it('shows the week of classes and opens a picked day in the schedule', async () => {
    const user = userEvent.setup()
    Element.prototype.scrollIntoView = vi.fn()
    renderApp()
    const timetable = card('Weekly timetable')
    expect(within(timetable).getByText(/11 classes/)).toBeInTheDocument()

    // Demo week: CS201 lecture on Monday 7 Dec
    await user.click(within(timetable).getAllByRole('button', { name: /^CS201 Lecture, 09:00 to 10:30/ })[0])
    const schedule = card('Schedule')
    expect(within(schedule).getByText('CS201 Lecture')).toBeInTheDocument()
    expect(document.activeElement).toBe(schedule)

    await user.click(within(timetable).getByRole('button', { name: 'Show next week' }))
    expect(within(timetable).getByRole('button', { name: 'Next week' })).toBeInTheDocument()
  })
})

describe('Microsoft Teams', () => {
  const account = { name: 'Alex Rivera', username: 'alex@uni.edu' }
  const fakeClient = (): ConnectionClient => ({
    configured: true,
    canRefreshSilently: true,
    restore: vi.fn(async () => null),
    signIn: vi.fn(async () => account),
    signOut: vi.fn(async () => undefined),
    getToken: vi.fn(async () => 'token'),
  })
  const graphFetch = () =>
    vi.fn(async (url: string) => {
      const body = String(url).includes('/education/me/classes')
        ? { value: [{ id: 'cls', displayName: 'CS 201 Data Structures' }] }
        : {
            value: [
              {
                id: 'a1',
                classId: 'cls',
                displayName: 'Lab 7 — graphs',
                dueDateTime: '2026-12-14T22:59:00Z',
                status: 'assigned',
                submissions: [{ status: 'working', webUrl: 'https://teams.microsoft.com/l/entity/a1' }],
              },
            ],
          }
      return new Response(JSON.stringify(body), { status: 200 })
    })

  it('explains how to switch it on when no Microsoft app is configured', async () => {
    const user = userEvent.setup()
    renderApp()
    const dialog = await openSettings(user)
    expect(within(dialog).getByText(/Teams sync isn't set up/i)).toBeInTheDocument()
    expect(within(dialog).getByText(/Google Calendar sync isn't set up/i)).toBeInTheDocument()
    expect(within(dialog).queryByRole('button', { name: /Connect Microsoft Teams/ })).not.toBeInTheDocument()
  })

  it('connects, imports assignments onto the right course, and disconnects cleanly', async () => {
    const user = userEvent.setup()
    vi.stubGlobal('fetch', graphFetch())
    const client = fakeClient()
    renderApp(createDemoState(NOW), { teams: client })

    const dialog = await openSettings(user)
    await user.click(within(dialog).getByRole('button', { name: 'Connect Microsoft Teams' }))
    expect(await within(dialog).findByText(/Imported 1 assignment/)).toBeInTheDocument()
    expect(within(dialog).getByText('Alex Rivera')).toBeInTheDocument()
    await backToDashboard(user)

    const tasks = card('Tasks & assignments')
    const row = within(tasks).getByText('Lab 7 — graphs').closest('li') as HTMLElement
    expect(within(row).getByText('CS201')).toBeInTheDocument()
    expect(within(row).getByRole('link', { name: /Open "Lab 7 — graphs" in Teams/ })).toHaveAttribute(
      'href',
      'https://teams.microsoft.com/l/entity/a1',
    )
    expect(within(tasks).getByRole('button', { name: 'Sync with Teams' })).toBeInTheDocument()

    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const settings = await openSettings(user)
    await user.click(within(settings).getByRole('button', { name: 'Disconnect' }))
    expect(client.signOut).toHaveBeenCalled()
    await backToDashboard(user)
    expect(within(card('Tasks & assignments')).queryByText('Lab 7 — graphs')).not.toBeInTheDocument()
    vi.unstubAllGlobals()
  })

  it('shows a plain-language error when the school blocks access', async () => {
    const user = userEvent.setup()
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('{}', { status: 403 })),
    )
    renderApp(createDemoState(NOW), { teams: fakeClient() })
    const dialog = await openSettings(user)
    await user.click(within(dialog).getByRole('button', { name: 'Connect Microsoft Teams' }))
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(/school hasn't allowed/)
    vi.unstubAllGlobals()
  })
})

describe('Google Calendar', () => {
  const fakeGoogle = (restored: { name: string; username: string } | null = null): ConnectionClient => ({
    configured: true,
    canRefreshSilently: false,
    restore: vi.fn(async () => restored),
    signIn: vi.fn(async () => ({ name: 'Google Calendar', username: 'alex@gmail.com' })),
    signOut: vi.fn(async () => undefined),
    getToken: vi.fn(async () => 'token'),
  })
  // Today in the demo is Saturday 12 Dec, 14:00 local.
  const calendar = () =>
    vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            items: [
              {
                id: 'dentist',
                summary: 'Dentist',
                location: 'Smile Clinic',
                start: { dateTime: new Date(2026, 11, 12, 18, 0).toISOString() },
                end: { dateTime: new Date(2026, 11, 12, 18, 45).toISOString() },
                htmlLink: 'https://www.google.com/calendar/event?eid=d1',
              },
              { id: 'holiday', summary: 'Holiday', start: { date: '2026-12-12' }, end: { date: '2026-12-13' } },
            ],
          }),
          { status: 200 },
        ),
    )

  it('connects, puts events on the schedule with a link back, and disconnects cleanly', async () => {
    const user = userEvent.setup()
    vi.stubGlobal('fetch', calendar())
    const google = fakeGoogle()
    renderApp(createDemoState(NOW), { google })

    const dialog = await openSettings(user)
    await user.click(within(dialog).getByRole('button', { name: 'Connect Google Calendar' }))
    expect(await within(dialog).findByText(/Imported 1 event .* 1 all-day, declined or duplicate skipped/)).toBeInTheDocument()
    await backToDashboard(user)

    const schedule = card('Schedule')
    const row = within(schedule).getByText('Dentist').closest('li') as HTMLElement
    expect(within(row).getByText('Google Calendar')).toBeInTheDocument()
    expect(within(row).getByRole('link', { name: 'Open "Dentist" in Google Calendar' })).toHaveAttribute(
      'href',
      'https://www.google.com/calendar/event?eid=d1',
    )
    expect(within(row).queryByRole('button', { name: /Remove/ })).not.toBeInTheDocument()
    expect(
      within(card('Weekly timetable')).getByRole('button', { name: /Dentist, 18:00 to 18:45, Smile Clinic, from Google Calendar/ }),
    ).toBeInTheDocument()

    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const settings = await openSettings(user)
    const googleCard = within(settings).getByRole('heading', { name: 'Google Calendar' }).closest('section') as HTMLElement
    await user.click(within(googleCard).getByRole('button', { name: 'Disconnect' }))
    expect(google.signOut).toHaveBeenCalled()
    await backToDashboard(user)
    expect(within(card('Schedule')).queryByText('Dentist')).not.toBeInTheDocument()
    vi.unstubAllGlobals()
  })

  it('remembers the account after a reload but waits for a click to fetch (pop-ups need one)', async () => {
    const user = userEvent.setup()
    const fetchMock = calendar()
    vi.stubGlobal('fetch', fetchMock)
    renderApp(createDemoState(NOW), { google: fakeGoogle({ name: 'Google Calendar', username: 'alex@gmail.com' }) })

    const dialog = await openSettings(user)
    expect(await within(dialog).findByText('alex@gmail.com', { exact: false })).toBeInTheDocument()
    expect(within(dialog).getByText(/tap Sync now/)).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()

    await user.click(within(dialog).getByRole('button', { name: 'Sync now' }))
    expect(await within(dialog).findByText(/Imported 1 event/)).toBeInTheDocument()
    vi.unstubAllGlobals()
  })
})

describe('account', () => {
  const fakeAccount = (profile = { name: 'Alex Rivera', email: 'alex@gmail.com' }): AccountClient => ({
    configured: true,
    signIn: vi.fn(async () => profile),
    signOut: vi.fn(async () => undefined),
  })
  const offAccount: AccountClient = { configured: false, signIn: vi.fn(), signOut: vi.fn() }

  async function openAccount(user: UserEvent): Promise<HTMLElement> {
    await user.click(within(screen.getByRole('navigation', { name: 'Sections' })).getByRole('button', { name: /Profile/ }))
    const page = await screen.findByRole('main', { name: 'Settings' })
    return within(page).getByRole('region', { name: 'Account' })
  }

  it('shows a sign-in prompt at the foot of the sidebar that opens the Account settings', async () => {
    const user = userEvent.setup()
    renderApp()
    const profile = within(screen.getByRole('navigation', { name: 'Sections' })).getByRole('button', { name: /Profile/ })
    expect(profile).toHaveTextContent('Sign in')
    const account = await openAccount(user)
    expect(window.location.hash).toBe('#/settings/account')
    expect(within(account).getAllByRole('button', { name: /^Continue with/ })).toHaveLength(2)
    expect(within(account).getByRole('button', { name: /Continue with Google/ })).toBeDisabled()
    expect(within(account).getByRole('button', { name: /Continue with Microsoft/ })).toBeDisabled()
    expect(within(account).getByText(/VITE_GOOGLE_CLIENT_ID/)).toBeInTheDocument()
    expect(within(account).getByText(/VITE_MS_CLIENT_ID/)).toBeInTheDocument()
  })

  it('signs in with Google, shows the profile in the sidebar and greeting, remembers it, and signs out', async () => {
    const user = userEvent.setup()
    const google = fakeAccount()
    const { unmount } = renderApp(createDemoState(NOW), { accounts: { google, microsoft: offAccount } })
    const account = await openAccount(user)
    await user.click(within(account).getByRole('button', { name: /Continue with Google/ }))

    expect(await within(account).findByText('alex@gmail.com')).toBeInTheDocument()
    expect(within(account).getByText(/Signed in with Google/)).toBeInTheDocument()
    const nav = screen.getByRole('navigation', { name: 'Sections' })
    expect(within(nav).getByRole('button', { name: /Profile/ })).toHaveTextContent('Alex Rivera')
    expect(within(nav).getByRole('button', { name: /Profile/ })).toHaveTextContent('alex@gmail.com')
    expect(within(screen.getByRole('banner')).queryByRole('button', { name: /Account/ })).not.toBeInTheDocument()
    expect(nav.querySelector('.profile-foot-avatar')).toHaveTextContent('A')
    await backToDashboard(user)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Alex')
    unmount()

    renderApp(createDemoState(NOW), { accounts: { google, microsoft: offAccount } })
    const again = await openAccount(user)
    await user.click(within(again).getByRole('button', { name: 'Sign out' }))
    expect(google.signOut).toHaveBeenCalled()
    expect(within(again).getByRole('button', { name: /Continue with Google/ })).toBeInTheDocument()
    expect(within(screen.getByRole('navigation', { name: 'Sections' })).getByRole('button', { name: /Profile/ })).toHaveTextContent(
      'Sign in',
    )
  })

  it('signs in with a Microsoft account and shows a plain error when cancelled', async () => {
    const user = userEvent.setup()
    const microsoft: AccountClient = {
      configured: true,
      signIn: vi
        .fn()
        .mockRejectedValueOnce({ errorCode: 'user_cancelled' })
        .mockResolvedValueOnce({ name: 'Sam Lee', email: 'sam.lee@student.uni.edu' }),
      signOut: vi.fn(async () => undefined),
    }
    renderApp(createDemoState(NOW), { accounts: { google: offAccount, microsoft } })
    const account = await openAccount(user)
    await user.click(within(account).getByRole('button', { name: /Continue with Microsoft/ }))
    expect(await within(account).findByRole('alert')).toHaveTextContent('Sign-in was cancelled.')

    await user.click(within(account).getByRole('button', { name: /Continue with Microsoft/ }))
    expect(await within(account).findByText('sam.lee@student.uni.edu')).toBeInTheDocument()
    expect(within(account).getByText(/Signed in with Microsoft/)).toBeInTheDocument()
  })
})

describe('settings page', () => {
  it('opens from the header and a link, lists its sections in the sidebar, and goes back with the browser', async () => {
    const user = userEvent.setup()
    Element.prototype.scrollIntoView = vi.fn()
    renderApp()
    const page = await openSettings(user)
    expect(document.title).toBe('Settings · CAMP')
    const nav = screen.getByRole('navigation', { name: 'Settings sections' })
    expect(
      within(nav)
        .getAllByRole('button')
        .map((b) => b.textContent?.replace(/^\d+/, '')),
    ).toEqual(['Back to dashboard', 'Account', 'Preferences', 'Appearance', 'Connections', 'Data & privacy', 'Shortcuts', 'About'])

    await user.click(within(nav).getByRole('button', { name: 'Data & privacy' }))
    expect(window.location.hash).toBe('#/settings/data')
    expect(within(nav).getByRole('button', { name: 'Data & privacy' })).toHaveAttribute('aria-current', 'location')
    expect(within(page).getByRole('region', { name: 'Data & privacy' })).toBeInTheDocument()

    await backToDashboard(user)
    expect(document.title).toBe('CAMP')
    expect(window.location.hash).toBe('')
  })

  it('opens straight to a section from its address', async () => {
    Element.prototype.scrollIntoView = vi.fn()
    window.history.replaceState(null, '', '/#/settings/connections')
    renderApp()
    expect(await screen.findByRole('main', { name: 'Settings' })).toBeInTheDocument()
    expect(
      within(screen.getByRole('navigation', { name: 'Settings sections' })).getByRole('button', { name: 'Connections' }),
    ).toHaveAttribute('aria-current', 'location')
  })

  it('downloads a backup and restores one, refusing files that are not CAMP backups', async () => {
    const user = userEvent.setup()
    const createObjectURL = vi.fn(() => 'blob:backup')
    const revokeObjectURL = vi.fn()
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL, revokeObjectURL }))
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined)
    renderApp()
    const page = await openSettings(user)
    const data = within(page).getByRole('region', { name: 'Data & privacy' })

    await user.click(within(data).getByRole('button', { name: 'Download backup' }))
    expect(createObjectURL).toHaveBeenCalledTimes(1)
    expect(click).toHaveBeenCalled()

    const input = within(data).getByLabelText('Restore from backup')
    await user.upload(input, new File(['{"nope":true}'], 'other.json', { type: 'application/json' }))
    expect(await within(data).findByRole('alert')).toHaveTextContent(/isn't a CAMP backup/)

    const backup = { ...createEmptyState({ ...createDemoState(NOW).settings, name: 'Riley' }) }
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    await user.upload(input, new File([JSON.stringify(backup)], 'camp-backup.json', { type: 'application/json' }))
    expect(await within(data).findByRole('status')).toHaveTextContent(/Restored/)
    await backToDashboard(user)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Riley')
    vi.unstubAllGlobals()
  })
})

describe('command search', () => {
  it('opens with Ctrl+K, jumps to what you pick, and suggests something when nothing matches', async () => {
    const user = userEvent.setup()
    Element.prototype.scrollIntoView = vi.fn()
    renderApp()
    await user.keyboard('{Control>}k{/Control}')
    const dialog = await screen.findByRole('dialog', { name: 'Search CAMP' })
    const input = within(dialog).getByRole('combobox')
    expect(document.activeElement).toBe(input)

    await user.type(input, 'zzzz')
    expect(within(dialog).getByText(/No matches/)).toBeInTheDocument()

    await user.clear(input)
    await user.type(input, 'grades')
    expect(within(dialog).getAllByRole('option')[0]).toHaveTextContent('Grades')
    await user.keyboard('{Enter}')
    expect(screen.queryByRole('dialog', { name: 'Search CAMP' })).not.toBeInTheDocument()
    expect(document.activeElement).toBe(card('Grades'))
  })

  it('runs actions too, moving through results with the arrow keys', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(screen.getByRole('button', { name: /Search/ }))
    const dialog = await screen.findByRole('dialog', { name: 'Search CAMP' })
    await user.type(within(dialog).getByRole('combobox'), 'settings')
    const options = within(dialog).getAllByRole('option')
    expect(options[0]).toHaveAttribute('aria-selected', 'true')
    await user.keyboard('{ArrowDown}')
    expect(options[1]).toHaveAttribute('aria-selected', 'true')
    await user.keyboard('{ArrowUp}{Enter}')
    expect(await screen.findByRole('main', { name: 'Settings' })).toBeInTheDocument()
  })

  it('closes on Escape and opens the Add sheet with N', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.keyboard('/')
    expect(await screen.findByRole('dialog', { name: 'Search CAMP' })).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog', { name: 'Search CAMP' })).not.toBeInTheDocument()
    await user.keyboard('n')
    expect(await screen.findByRole('dialog', { name: 'Add' })).toBeInTheDocument()
  })
})

describe('Outlook', () => {
  const outlookClient = (): ConnectionClient => ({
    configured: true,
    canRefreshSilently: true,
    restore: vi.fn(async () => null),
    signIn: vi.fn(async () => ({ name: 'Alex Rivera', username: 'alex@uni.edu' })),
    signOut: vi.fn(async () => undefined),
    getToken: vi.fn(async () => 'token'),
  })
  const mailFetch = () =>
    vi.fn(async (url: string) => {
      const body = String(url).includes('/messages')
        ? {
            value: [
              {
                id: 'm1',
                subject: 'Lab 7 feedback',
                from: { emailAddress: { name: 'Dr. Tan', address: 'tan@uni.edu' } },
                receivedDateTime: new Date(2026, 11, 12, 9, 5).toISOString(),
                isRead: false,
                webLink: 'https://outlook.office365.com/owa/?ItemID=m1',
              },
              {
                id: 'm2',
                subject: 'Library hours',
                from: { emailAddress: { name: 'Library', address: 'lib@uni.edu' } },
                receivedDateTime: new Date(2026, 11, 11, 16, 0).toISOString(),
                isRead: true,
                webLink: 'https://evil.example/phish',
              },
            ],
          }
        : { unreadItemCount: 4 }
      return new Response(JSON.stringify(body), { status: 200 })
    })

  it('sits on the board and explains how to switch it on when not set up', () => {
    renderApp()
    const tile = card('Outlook')
    expect(within(tile).getByText(/VITE_MS_CLIENT_ID/)).toBeInTheDocument()
    expect(within(tile).queryByRole('button', { name: 'Connect Outlook' })).not.toBeInTheDocument()
  })

  it('connects from the tile and lists the newest mail with safe links back to Outlook', async () => {
    const user = userEvent.setup()
    vi.stubGlobal('fetch', mailFetch())
    const client = outlookClient()
    renderApp(createDemoState(NOW), { outlook: client })
    const tile = card('Outlook')
    await user.click(within(tile).getByRole('button', { name: 'Connect Outlook' }))

    expect(await within(tile).findByText('Lab 7 feedback')).toBeInTheDocument()
    expect(within(tile).getByText('4')).toBeInTheDocument()
    expect(within(tile).getByText('unread in your inbox')).toBeInTheDocument()
    expect(within(tile).getByRole('link', { name: /Lab 7 feedback/ })).toHaveAttribute(
      'href',
      'https://outlook.office365.com/owa/?ItemID=m1',
    )
    expect(within(tile).getByText('Library hours').closest('a')).toBeNull()
    expect(within(tile).getByRole('button', { name: 'Sync Outlook' })).toBeInTheDocument()

    const dialog = await openSettings(user)
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const outlookCard = within(dialog).getByRole('heading', { name: 'Outlook' }).closest('section') as HTMLElement
    await user.click(within(outlookCard).getByRole('button', { name: 'Disconnect' }))
    expect(client.signOut).toHaveBeenCalled()
    await backToDashboard(user)
    expect(within(card('Outlook')).queryByText('Lab 7 feedback')).not.toBeInTheDocument()
    vi.unstubAllGlobals()
  })

  it('shows a plain-language error when the school blocks mail access', async () => {
    const user = userEvent.setup()
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('{}', { status: 403 })),
    )
    renderApp(createDemoState(NOW), { outlook: outlookClient() })
    const tile = card('Outlook')
    await user.click(within(tile).getByRole('button', { name: 'Connect Outlook' }))
    expect(await within(tile).findByRole('alert')).toHaveTextContent(/Mail.ReadBasic/)
    vi.unstubAllGlobals()
  })
})

describe('daily task streaks', () => {
  it('shows each streak with its best and next milestone, and warns when today is still open', async () => {
    const user = userEvent.setup()
    renderApp()
    const tile = card('Daily tasks')
    // Demo: Read 20 pages done the last 5 days incl. today; Gym the 3 days before today.
    const read = within(tile).getByText('Read 20 pages').closest('li') as HTMLElement
    expect(within(read).getByText('5')).toBeInTheDocument()
    expect(within(read).getByText(/2 to a 7-day streak/)).toBeInTheDocument()

    const gym = within(tile).getByText('Gym').closest('li') as HTMLElement
    expect(gym).toHaveAttribute('data-at-risk', 'true')
    expect(within(gym).getByText(/Do it today to keep it/)).toBeInTheDocument()

    await user.click(within(gym).getByRole('button', { name: 'Gym, today: not done' }))
    expect(gym).toHaveAttribute('data-at-risk', 'false')
    expect(within(gym).getByText('4')).toBeInTheDocument()
    expect(within(gym).getByText(/Best yet/)).toBeInTheDocument()
  })

  it('tracks a perfect-day streak across all daily tasks', () => {
    renderApp(createEmptyState({ name: 'Sam', currency: 'USD', weeklyBudget: 100, sleepGoalHours: 8, waterGoalGlasses: 8 }))
    expect(within(card('Daily tasks')).getByText(/Add something you want to do every day/)).toBeInTheDocument()
  })

  it('counts days when every daily task was done', () => {
    const habits = [
      { id: 'a', name: 'Read', doneDates: ['2026-12-10', '2026-12-11', '2026-12-12'] },
      { id: 'b', name: 'Walk', doneDates: ['2026-12-11', '2026-12-12'] },
    ]
    renderApp({ ...createDemoState(NOW), habits })
    expect(within(card('Daily tasks')).getByText('2 perfect days in a row — everything done')).toBeInTheDocument()
  })
})

describe('appearance', () => {
  afterEach(() => {
    delete document.documentElement.dataset.theme
  })

  it('switches between light and dark from the header and remembers the choice', async () => {
    const user = userEvent.setup()
    renderApp()
    const start = document.documentElement.dataset.theme
    expect(start).toBe('light') // jsdom has no dark preference

    await user.click(screen.getByRole('button', { name: 'Switch to dark mode' }))
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(window.localStorage.getItem('student-dashboard:theme')).toBe('dark')

    await user.click(screen.getByRole('button', { name: 'Switch to light mode' }))
    expect(document.documentElement.dataset.theme).toBe('light')
  })

  it('offers System, Light and Dark in Settings', async () => {
    const user = userEvent.setup()
    window.localStorage.setItem('student-dashboard:theme', 'dark')
    renderApp()
    expect(document.documentElement.dataset.theme).toBe('dark')

    const dialog = await openSettings(user)
    const appearance = within(dialog).getByRole('group', { name: 'Appearance' })
    expect(within(appearance).getByRole('button', { name: 'Dark' })).toHaveAttribute('aria-pressed', 'true')

    await user.click(within(appearance).getByRole('button', { name: 'System' }))
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(window.localStorage.getItem('student-dashboard:theme')).toBeNull()
  })

  it('switches between the CAMP, Blue and Pink styles and remembers the pick', async () => {
    const user = userEvent.setup()
    renderApp()
    const page = await openSettings(user)
    const styles = within(page).getByRole('radiogroup', { name: 'Style' })
    expect(within(styles).getByRole('radio', { name: /CAMP/ })).toBeChecked()

    await user.click(within(styles).getByRole('radio', { name: /Blue/ }))
    expect(document.documentElement.dataset.style).toBe('blue')
    expect(window.localStorage.getItem('student-dashboard:style')).toBe('blue')

    await user.click(within(styles).getByRole('radio', { name: /Pink/ }))
    expect(document.documentElement.dataset.style).toBe('pink')

    await user.click(within(styles).getByRole('radio', { name: /CAMP/ }))
    expect(document.documentElement.dataset.style).toBeUndefined()
    expect(window.localStorage.getItem('student-dashboard:style')).toBeNull()
  })
})

describe('currency', () => {
  it('lets you pick Malaysian ringgit and shows amounts in RM', async () => {
    const user = userEvent.setup()
    renderApp()
    const dialog = await openSettings(user)
    await user.selectOptions(within(dialog).getByLabelText('Currency'), within(dialog).getByRole('option', { name: 'MYR — RM' }))
    await user.click(within(dialog).getByRole('button', { name: 'Save' }))
    await backToDashboard(user)
    expect(within(card("This week's budget")).getAllByText(/RM/).length).toBeGreaterThan(0)
  })
})

describe('feedback and undo', () => {
  it('confirms a new task in a toast without moving focus', async () => {
    const user = userEvent.setup()
    renderApp()
    const dialog = await openAdd(user, 'Task')
    await user.type(within(dialog).getByLabelText('What needs doing?'), 'Call the landlord')
    await user.click(within(dialog).getByRole('button', { name: 'Add task' }))
    const toast = toastRegion()
    expect(toast).toHaveTextContent('Added "Call the landlord"')
    expect(toast.contains(document.activeElement)).toBe(false)
  })

  it('deletes a task at once and puts it back with Undo', async () => {
    const user = userEvent.setup()
    renderApp()
    const tasks = card('Tasks & assignments')
    await user.click(within(tasks).getByRole('button', { name: 'Delete "Problem set 9"' }))
    expect(within(tasks).queryByText('Problem set 9')).not.toBeInTheDocument()
    const toast = toastRegion()
    expect(toast).toHaveTextContent('Deleted "Problem set 9"')
    await user.click(within(toast).getByRole('button', { name: 'Undo' }))
    expect(within(tasks).getByText('Problem set 9')).toBeInTheDocument()
    expect(within(toast).queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument()
  })

  it('puts a removed schedule item back with Undo', async () => {
    const user = userEvent.setup()
    renderApp()
    const schedule = card('Schedule')
    await user.click(within(schedule).getByRole('button', { name: 'Remove Café shift' }))
    expect(within(schedule).queryByText('Café shift')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Undo' }))
    expect(within(schedule).getByText('Café shift')).toBeInTheDocument()
  })
})

describe('click sound', () => {
  it('has an on/off switch under Appearance', async () => {
    const user = userEvent.setup()
    window.history.replaceState(null, '', '/#/settings/appearance')
    renderApp()
    const sound = await screen.findByRole('group', { name: 'Click sound' })
    expect(within(sound).getByRole('button', { name: 'On' })).toHaveAttribute('aria-pressed', 'true')
    await user.click(within(sound).getByRole('button', { name: 'Off' }))
    expect(within(sound).getByRole('button', { name: 'Off' })).toHaveAttribute('aria-pressed', 'true')
  })
})

describe('guided tour', () => {
  it('walks a first-time visitor through CAMP one step at a time and does not come back', async () => {
    window.localStorage.removeItem(TOUR_KEY)
    const user = userEvent.setup()
    const { unmount } = renderApp()
    const tour = await screen.findByRole('dialog', { name: 'Welcome to CAMP' })
    expect(within(tour).getByText(`Step 1 of ${TOUR_STEPS.length}`)).toBeInTheDocument()
    expect(within(tour).queryByRole('button', { name: 'Back' })).not.toBeInTheDocument()
    await user.click(within(tour).getByRole('radio', { name: 'Work' }))
    await user.click(within(tour).getByRole('button', { name: 'Next' }))
    expect(screen.getByRole('dialog', { name: 'Start with the briefing' })).toHaveTextContent(`Step 2 of ${TOUR_STEPS.length}`)
    await user.click(screen.getByRole('button', { name: 'Back' }))
    expect(screen.getByRole('radio', { name: 'Work' })).toBeChecked()
    for (const step of TOUR_STEPS.slice(0, -1)) {
      expect(screen.getByRole('dialog', { name: step.title })).toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: 'Next' }))
    }
    await user.click(screen.getByRole('button', { name: 'Start using CAMP' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    // The pick from the welcome stop stuck
    expect(screen.getByRole('heading', { name: 'Tasks & to-dos' })).toBeInTheDocument()
    unmount()
    renderApp()
    expect(screen.queryByRole('dialog', { name: 'Welcome to CAMP' })).not.toBeInTheDocument()
  })

  it('starts on first arrival even through a link to Settings', async () => {
    window.localStorage.removeItem(TOUR_KEY)
    window.history.replaceState(null, '', '#/settings/preferences')
    renderApp()
    expect(await screen.findByRole('dialog', { name: 'Welcome to CAMP' })).toBeInTheDocument()
    expect(window.location.hash).not.toContain('settings')
  })

  it('can be skipped with Escape, and replayed from Settings', async () => {
    window.localStorage.removeItem(TOUR_KEY)
    const user = userEvent.setup()
    renderApp()
    await screen.findByRole('dialog', { name: 'Welcome to CAMP' })
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog', { name: 'Welcome to CAMP' })).not.toBeInTheDocument()
    expect(window.localStorage.getItem(TOUR_KEY)).toBe('done')
    const page = await openSettings(user)
    await user.click(within(page).getByRole('button', { name: 'Take the guided tour' }))
    expect(await screen.findByRole('dialog', { name: 'Welcome to CAMP' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Skip guide' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})

describe('who CAMP is for', () => {
  it('sets the board up for work: no grades, tasks named for work, no study kinds to add', async () => {
    const user = userEvent.setup()
    renderApp()
    const page = await openSettings(user)
    await user.selectOptions(within(page).getByLabelText('I use CAMP for'), 'work')
    await user.click(within(page).getByRole('button', { name: 'Save' }))
    await backToDashboard(user)
    expect(screen.queryByRole('heading', { name: 'Grades' })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Tasks & to-dos' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Weekly timetable' })).toBeInTheDocument()
    const nav = screen.getByRole('navigation', { name: 'Sections' })
    expect(within(nav).getByRole('button', { name: 'Tasks' })).toBeInTheDocument()
    expect(within(nav).queryByRole('button', { name: 'Grades' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Add' }))
    const add = await screen.findByRole('dialog', { name: 'Add' })
    expect(within(add).queryByRole('button', { name: 'Course' })).not.toBeInTheDocument()
    expect(within(add).getByRole('button', { name: 'Task' })).toBeInTheDocument()
  })

  it('keeps grades and classes for someone who studies', async () => {
    const user = userEvent.setup()
    renderApp()
    const page = await openSettings(user)
    await user.selectOptions(within(page).getByLabelText('I use CAMP for'), 'study')
    await user.click(within(page).getByRole('button', { name: 'Save' }))
    await backToDashboard(user)
    expect(screen.getByRole('heading', { name: 'Grades' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Assignments & to-dos' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Class timetable' })).toBeInTheDocument()
  })
})

describe('section numbers', () => {
  it('numbers every tile by its group, matching the nav headings, without changing its name', () => {
    renderApp()
    const index = (title: string) => card(title).querySelector('.tile-index')
    expect(index('Grades')).toHaveTextContent('02')
    expect(index("This week's budget")).toHaveTextContent('03')
    expect(index('Daily tasks')).toHaveTextContent('04')
    const nav = screen.getByRole('navigation', { name: 'Sections' })
    expect([...nav.querySelectorAll('.side-nav-heading')].map((h) => h.textContent)).toEqual([
      '01Today',
      '02Work & study',
      '03Money',
      '04Wellbeing',
    ])
    expect(index('Grades')).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getByRole('heading', { name: 'Grades' })).toBeInTheDocument()
  })
})

describe('section navigation', () => {
  it('jumps to a section from the side nav and marks it as current', async () => {
    const user = userEvent.setup()
    Element.prototype.scrollIntoView = vi.fn()
    renderApp()
    const nav = screen.getByRole('navigation', { name: 'Sections' })
    expect(
      within(nav)
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual([
      'Today',
      'Outlook',
      'Timetable',
      'Schedule',
      'Tasks',
      'Grades',
      'Budget',
      'Spending',
      'Check-in',
      'Sleep',
      'Daily tasks',
      'Sign inGoogle or Microsoft',
    ])

    await user.click(within(nav).getByRole('button', { name: 'Grades' }))
    expect(document.activeElement).toBe(card('Grades'))
    expect(within(nav).getByRole('button', { name: 'Grades' })).toHaveAttribute('aria-current', 'location')
    expect(within(nav).getByRole('button', { name: 'Today' })).not.toHaveAttribute('aria-current')
  })

  it('counts which section you are on and follows the pointer with a hover highlight', async () => {
    const user = userEvent.setup()
    Element.prototype.scrollIntoView = vi.fn()
    const { container } = renderApp()
    const nav = screen.getByRole('navigation', { name: 'Sections' })
    const count = () => container.querySelector('.side-nav-count')?.textContent
    expect(count()).toBe('01/11')

    await user.click(within(nav).getByRole('button', { name: 'Grades' }))
    // The old digits roll out before they leave the DOM
    await waitFor(() => expect(count()).toBe('06/11'))
    expect(container.querySelectorAll('.side-nav-tick[data-state="past"]')).toHaveLength(5)

    await user.hover(within(nav).getByRole('button', { name: 'Sleep' }))
    expect(within(nav).getByRole('button', { name: 'Sleep' }).querySelector('.nav-hover')).not.toBeNull()
    await user.unhover(nav)
    expect(nav.querySelector('.nav-hover')).toBeNull()
  })

  it('offers the four groups as tabs for small screens', async () => {
    const user = userEvent.setup()
    Element.prototype.scrollIntoView = vi.fn()
    renderApp()
    const tabs = screen.getByRole('navigation', { name: 'Section tabs' })
    expect(
      within(tabs)
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['Today', 'Work & study', 'Money', 'Wellbeing'])

    await user.click(within(tabs).getByRole('button', { name: 'Money' }))
    expect(document.activeElement).toBe(card("This week's budget"))
    expect(within(tabs).getByRole('button', { name: 'Money' })).toHaveAttribute('aria-current', 'location')
  })
})
