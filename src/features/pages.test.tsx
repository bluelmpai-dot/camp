import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../App'
import { createDemoState } from '../domain/seed'
import { StoreProvider } from '../state/StoreProvider'
import { TOUR_KEY, writeTourDone } from './onboarding/tourStorage'

const NOW = new Date(2026, 11, 12, 14, 0)

function open(hash = '') {
  window.history.replaceState(null, '', `/${hash}`)
  render(
    <StoreProvider initialState={createDemoState(NOW)}>
      <App />
    </StoreProvider>,
  )
  return userEvent.setup()
}

const tiles = () => [...document.querySelectorAll<HTMLElement>('.board > [data-area]')].map((t) => t.dataset.area)
const tab = (name: string) => within(screen.getByRole('navigation', { name: 'Section tabs' })).getByRole('button', { name })
const navItem = (name: string) => within(screen.getByRole('navigation', { name: 'Sections' })).getByRole('button', { name })
const title = () => screen.getByRole('heading', { level: 1 })

beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ['Date'] })
  window.localStorage.clear()
  writeTourDone()
  Element.prototype.scrollIntoView = vi.fn()
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('separate pages', () => {
  it.each([
    ['', /Good afternoon/, ['next', 'brief', 'due', 'mail']],
    ['#/study', 'Work & study', ['sched', 'tasks', 'week']],
    ['#/money', 'Money', ['budget', 'spend', 'recent']],
    ['#/wellbeing', 'Wellbeing', ['checkin', 'habits', 'sleep']],
  ])('opens %s with only its own tiles', (hash, heading, areas) => {
    open(hash)
    expect(title()).toHaveTextContent(heading)
    expect(tiles()).toEqual(areas)
  })

  it('moves between pages from the tabs, naming the page and focusing its title', async () => {
    const user = open()
    await user.click(tab('Money'))
    expect(window.location.hash).toBe('#/money')
    expect(document.title).toBe('Money · CAMP')
    expect(document.activeElement).toBe(title())
    expect(tab('Money')).toHaveAttribute('aria-current', 'page')
    expect(navItem('Money')).toHaveAttribute('aria-current', 'page')
  })

  it('opens the right page for a tile picked on Today and lands on it', async () => {
    const user = open()
    await user.click(screen.getByRole('button', { name: /Due in 48h/ }))
    expect(window.location.hash).toBe('#/study')
    expect(document.activeElement).toHaveAttribute('data-area', 'tasks')
    expect(navItem('Work & study')).toHaveAttribute('aria-current', 'page')
  })

  it('follows the last tap when a second one lands before the first page has appeared', async () => {
    const user = open()
    const waiting: (() => void)[] = []
    const startViewTransition = (update: () => void) => {
      waiting.push(update)
      return { finished: Promise.resolve(), ready: Promise.resolve() }
    }
    Object.defineProperty(document, 'startViewTransition', { configurable: true, value: startViewTransition })
    try {
      await user.click(tab('Money'))
      await user.click(tab('Today'))
      act(() => waiting.forEach((update) => update()))
      expect(window.location.hash).toBe('')
      expect(title()).toHaveTextContent(/Good afternoon/)
    } finally {
      Reflect.deleteProperty(document, 'startViewTransition')
    }
  })

  it('starts the guide on Today, whichever page the link opened', async () => {
    window.localStorage.removeItem(TOUR_KEY)
    open('#/money')
    expect(await screen.findByRole('dialog', { name: 'Welcome to CAMP' })).toBeInTheDocument()
    expect(window.location.hash).toBe('')
  })
})
