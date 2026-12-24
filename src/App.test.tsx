import { writeTourDone } from './features/onboarding/tourStorage'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from './App'
import { createDemoState, createEmptyState } from './domain/seed'
import type { AppState } from './domain/types'
import { StoreProvider } from './state/StoreProvider'

// Saturday 12 Dec 2026, 14:00 local
const NOW = new Date(2026, 11, 12, 14, 0)

/** Opens one page of the app: '' is Today, otherwise its address after "#/". */
function renderApp(page = '', state: AppState = createDemoState(NOW)) {
  window.history.replaceState(null, '', page ? `/#/${page}` : '/')
  return render(
    <StoreProvider initialState={state}>
      <App />
    </StoreProvider>,
  )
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
})

describe('App', () => {
  it('greets the student and answers the overview questions', () => {
    renderApp()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Good afternoon, Alex')
    expect(screen.getByRole('heading', { name: /things need you/ })).toBeInTheDocument()
    expect(screen.getByText('Reading response: memory & sleep is overdue')).toBeInTheDocument()
    expect(screen.getByText('Up next')).toBeInTheDocument()
  })

  it('heads the sidebar with the brand, search and three actions, with the greeting and date in the page', () => {
    const { container } = renderApp()
    const bar = container.querySelector<HTMLElement>('.app-header')!
    expect(bar.closest('.sidebar')).toContainElement(screen.getByRole('navigation', { name: 'Sections' }))
    expect(within(bar).getByText('CAMP')).toBeInTheDocument()
    expect(bar.querySelector('.brand-mark')).toHaveAttribute('aria-hidden', 'true')
    expect(bar).not.toHaveTextContent(/campus|myboard/i)
    expect(
      within(bar)
        .getAllByRole('button')
        .map((b) => b.getAttribute('aria-label') ?? b.textContent),
    ).toEqual(['Switch to dark mode', 'Settings', 'Search', 'Add'])
    expect(within(bar).queryByRole('heading')).not.toBeInTheDocument()
    const main = screen.getByRole('main')
    expect(within(main).getByRole('heading', { level: 1 })).toHaveTextContent('Good afternoon, Alex')
    expect(within(main).getByText('Saturday, December 12')).toBeInTheDocument()
  })

  it("marks only today's sleep bar so it can stand out in full ink", () => {
    const { container } = renderApp('wellbeing')
    const bars = [...container.querySelectorAll('.chart .bar')]
    expect(bars.length).toBeGreaterThan(1)
    expect(bars.filter((b) => b.getAttribute('data-today') === 'true')).toHaveLength(1)
  })

  it('shows what is happening right now on the schedule', () => {
    renderApp('study')
    const schedule = screen.getByRole('heading', { name: 'Schedule' }).closest('article') as HTMLElement
    expect(within(schedule).getByText(/Next · in 2h/)).toBeInTheDocument()
    expect(within(schedule).getByText('Café shift')).toBeInTheDocument()
  })

  it('completes a task from the list', async () => {
    const user = userEvent.setup()
    renderApp('study')
    const tasks = screen.getByRole('heading', { name: 'Tasks & assignments' }).closest('article') as HTMLElement
    const checkbox = within(tasks).getByRole('checkbox', { name: /Mark "Problem set 9" done/ })
    await user.click(checkbox)
    expect(within(tasks).queryByText('Problem set 9')).not.toBeInTheDocument()
    await user.click(within(tasks).getByRole('button', { name: 'Done' }))
    expect(within(tasks).getByText('Problem set 9')).toBeInTheDocument()
  })

  it('adds an expense through the sheet and validates the amount', async () => {
    const user = userEvent.setup()
    renderApp('money')
    await user.click(screen.getByRole('button', { name: 'Spend' }))
    const dialog = await screen.findByRole('dialog', { name: 'Add' })

    await user.click(within(dialog).getByRole('button', { name: 'Log expense' }))
    expect(within(dialog).getByRole('alert')).toHaveTextContent('Enter an amount above zero')

    await user.type(within(dialog).getByLabelText(/Amount/), '12.5')
    await user.type(within(dialog).getByLabelText(/Note/), 'Bubble tea')
    await user.click(within(dialog).getByRole('button', { name: 'Log expense' }))

    expect(await screen.findByText('Bubble tea')).toBeInTheDocument()
  })

  it('logs water from the daily check-in', async () => {
    const user = userEvent.setup()
    renderApp('wellbeing')
    expect(screen.getByLabelText('Water: 3/8')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'More water' }))
    expect(screen.getByLabelText('Water: 4/8')).toBeInTheDocument()
  })

  it('guides a brand-new student with empty states', async () => {
    renderApp('', createEmptyState())
    expect(screen.getByRole('heading', { name: 'All clear today' })).toBeInTheDocument()
    await userEvent.click(screen.getAllByRole('button', { name: 'Work & study' })[0])
    expect(screen.getByText('Nothing scheduled — a free day.')).toBeInTheDocument()
  })

  it('persists changes to local storage', async () => {
    const user = userEvent.setup()
    renderApp('wellbeing')
    await user.click(screen.getByRole('button', { name: 'More water' }))
    const saved = JSON.parse(window.localStorage.getItem('student-dashboard:v1') ?? '{}') as AppState
    expect(saved.logs.find((l) => l.date === '2026-12-12')?.waterGlasses).toBe(4)
  })
})
