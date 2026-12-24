import { render, screen, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../../App'
import { createDemoState } from '../../domain/seed'
import { StoreProvider } from '../../state/StoreProvider'
import { writeTourDone } from '../onboarding/tourStorage'

const NOW = new Date(2026, 11, 12, 14, 0)

function renderApp(page: string) {
  window.history.replaceState(null, '', `/#/${page}`)
  render(
    <StoreProvider initialState={createDemoState(NOW)}>
      <App />
    </StoreProvider>,
  )
  return userEvent.setup()
}

const toast = () => document.querySelector('.toast-region') as HTMLElement

async function retype(user: UserEvent, field: HTMLElement, text: string) {
  await user.clear(field)
  await user.type(field, text)
}

beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ['Date'] })
  window.localStorage.clear()
  writeTourDone()
  window.history.replaceState(null, '', '/')
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('editing from the board', () => {
  it('edits a task in a sheet filled with what it says now', async () => {
    const user = renderApp('study')
    await user.click(screen.getByRole('button', { name: 'Edit "Problem set 9"' }))
    const sheet = await screen.findByRole('dialog', { name: 'Edit task' })
    const title = within(sheet).getByLabelText('What needs doing?')
    expect(title).toHaveValue('Problem set 9')
    await retype(user, title, 'Problem set 10')
    await user.click(within(sheet).getByRole('button', { name: 'Save changes' }))
    expect(screen.queryByRole('dialog', { name: 'Edit task' })).not.toBeInTheDocument()
    expect(screen.getAllByText('Problem set 10').length).toBeGreaterThan(0)
    expect(screen.queryByText('Problem set 9')).not.toBeInTheDocument()
    expect(toast()).toHaveTextContent('Changes saved')
  })

  it('checks an edit the same way as an add, and Cancel keeps the original', async () => {
    const user = renderApp('money')
    await user.click(screen.getByRole('button', { name: 'Edit Oat latte expense' }))
    const sheet = await screen.findByRole('dialog', { name: 'Edit expense' })
    const amount = within(sheet).getByLabelText(/Amount/)
    expect(amount).toHaveValue(4.5)
    await user.clear(amount)
    await user.click(within(sheet).getByRole('button', { name: 'Save changes' }))
    expect(within(sheet).getByText(/Enter an amount/)).toBeInTheDocument()
    await user.click(within(sheet).getByRole('button', { name: 'Cancel' }))
    expect(screen.getByRole('button', { name: 'Edit Oat latte expense' })).toBeInTheDocument()
  })

  it('edits an event on the schedule', async () => {
    const user = renderApp('study')
    await user.click(screen.getByRole('button', { name: 'Edit "Café shift"' }))
    const sheet = await screen.findByRole('dialog', { name: 'Edit event' })
    await retype(user, within(sheet).getByLabelText("What's happening?"), 'Late café shift')
    await user.click(within(sheet).getByRole('button', { name: 'Save changes' }))
    expect(screen.getAllByText('Late café shift').length).toBeGreaterThan(0)
  })

  it('edits a course', async () => {
    const user = renderApp('study')
    await user.click(screen.getByRole('button', { name: 'Edit CS201' }))
    const sheet = await screen.findByRole('dialog', { name: 'Edit course' })
    expect(within(sheet).getByLabelText('Course name')).toHaveValue('Data Structures')
    await retype(user, within(sheet).getByLabelText('Code'), 'CS202')
    await user.click(within(sheet).getByRole('button', { name: 'Save changes' }))
    expect(screen.getByRole('button', { name: 'Edit CS202' })).toBeInTheDocument()
  })

  it('deletes a course with its classes, and Undo brings it all back', async () => {
    const user = renderApp('study')
    const courses = () => document.querySelectorAll('.course-key > li').length
    const before = courses()
    await user.click(screen.getByRole('button', { name: 'Delete CS201' }))
    expect(courses()).toBe(before - 1)
    expect(toast()).toHaveTextContent('Deleted CS201')
    await user.click(within(toast()).getByRole('button', { name: 'Undo' }))
    expect(courses()).toBe(before)
    expect(screen.getByRole('button', { name: 'Edit CS201' })).toBeInTheDocument()
  })

  it("clears today's check-in, with Undo", async () => {
    const user = renderApp('wellbeing')
    const sleep = () => screen.getByLabelText(/^Sleep: /).getAttribute('aria-label')
    await user.click(screen.getByRole('button', { name: 'More sleep' }))
    const logged = sleep()
    await user.click(screen.getByRole('button', { name: "Clear today's check-in" }))
    expect(sleep()).not.toBe(logged)
    await user.click(within(toast()).getByRole('button', { name: 'Undo' }))
    expect(sleep()).toBe(logged)
  })

  it('edits a class from the schedule', async () => {
    const user = renderApp('study')
    await user.click(screen.getByRole('button', { name: 'Show next week' }))
    await user.click(screen.getAllByRole('button', { name: /^CS201.*Show this day/ })[0])
    await user.click(screen.getAllByRole('button', { name: /^Edit .* on the weekly timetable$/ })[0])
    const sheet = await screen.findByRole('dialog', { name: 'Edit class' })
    await retype(user, within(sheet).getByLabelText('Room (optional)'), 'Lab Z')
    await user.click(within(sheet).getByRole('button', { name: 'Save changes' }))
    expect(screen.getAllByText('Lab Z').length).toBeGreaterThan(0)
  })

  it('changes the weekly budget and refuses zero', async () => {
    const user = renderApp('money')
    await user.click(screen.getByRole('button', { name: 'Edit weekly budget' }))
    const sheet = await screen.findByRole('dialog', { name: 'Edit budget' })
    const field = within(sheet).getByLabelText(/Weekly budget/)
    await retype(user, field, '0')
    await user.click(within(sheet).getByRole('button', { name: 'Save changes' }))
    expect(within(sheet).getByRole('alert')).toBeInTheDocument()
    await retype(user, field, '321')
    await user.click(within(sheet).getByRole('button', { name: 'Save changes' }))
    expect(screen.getByText(/\$321.* resets Monday/)).toBeInTheDocument()
  })

  it('corrects past nights of sleep, and a blank removes the night', async () => {
    const user = renderApp('wellbeing')
    const nights = () => within(screen.getByRole('dialog', { name: 'Edit sleep' })).getAllByRole('spinbutton')
    await user.click(screen.getByRole('button', { name: 'Edit sleep' }))
    await screen.findByRole('dialog', { name: 'Edit sleep' })
    expect(nights()).toHaveLength(7)
    await retype(user, nights()[1], '99')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(screen.getByRole('alert')).toBeInTheDocument()
    await retype(user, nights()[1], '9.5')
    await user.clear(nights()[2])
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    await user.click(screen.getByRole('button', { name: 'Edit sleep' }))
    await screen.findByRole('dialog', { name: 'Edit sleep' })
    expect(nights()[1]).toHaveValue(9.5)
    expect(nights()[2]).toHaveValue(null)
  })

  it('shows every expense on request, so older ones can be edited too', async () => {
    const user = renderApp('money')
    const rows = () => screen.getAllByRole('button', { name: /^Edit .* expense$/ }).length
    expect(rows()).toBe(6)
    await user.click(screen.getByRole('button', { name: /^Show all/ }))
    expect(rows()).toBe(createDemoState(NOW).expenses.length)
  })
})
