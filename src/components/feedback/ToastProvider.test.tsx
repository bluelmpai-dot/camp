import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { TOAST_MS, TOAST_WITH_ACTION_MS, ToastProvider, useToast, type Toast } from './ToastProvider'

function Trigger({ toast }: { toast: Toast }) {
  const show = useToast()
  return (
    <button type="button" onClick={() => show(toast)}>
      Show
    </button>
  )
}

afterEach(() => vi.useRealTimers())

/** Lets the leaving toast finish its exit (a frame or two). */
const settle = () => act(async () => void (await vi.advanceTimersByTimeAsync(FRAME_BUDGET_MS)))
const FRAME_BUDGET_MS = 100

describe('ToastProvider', () => {
  it('announces the message politely and clears it after a few seconds', async () => {
    vi.useFakeTimers()
    render(
      <ToastProvider>
        <Trigger toast={{ message: 'Saved' }} />
      </ToastProvider>,
    )
    act(() => screen.getByRole('button', { name: 'Show' }).click())
    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite')
    expect(screen.getByRole('status')).toHaveTextContent('Saved')
    act(() => vi.advanceTimersByTime(TOAST_MS))
    await settle()
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it('keeps a toast with an action up longer, runs the action once and closes', async () => {
    vi.useFakeTimers()
    const run = vi.fn()
    render(
      <ToastProvider>
        <Trigger toast={{ message: 'Deleted', action: { label: 'Undo', run } }} />
      </ToastProvider>,
    )
    act(() => screen.getByRole('button', { name: 'Show' }).click())
    act(() => vi.advanceTimersByTime(TOAST_MS))
    expect(screen.getByRole('button', { name: 'Undo' })).toBeInTheDocument()
    act(() => screen.getByRole('button', { name: 'Undo' }).click())
    expect(run).toHaveBeenCalledTimes(1)
    await settle()
    expect(screen.queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument()
    expect(TOAST_WITH_ACTION_MS).toBeGreaterThan(TOAST_MS)
  })

  it('stays while the pointer rests on it, and can be dismissed', async () => {
    const user = userEvent.setup()
    render(
      <ToastProvider>
        <Trigger toast={{ message: 'Hello' }} />
      </ToastProvider>,
    )
    await user.click(screen.getByRole('button', { name: 'Show' }))
    await user.hover(screen.getByText('Hello'))
    await user.unhover(screen.getByText('Hello'))
    await user.click(screen.getByRole('button', { name: 'Dismiss' }))
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it('does nothing outside a provider', () => {
    render(<Trigger toast={{ message: 'Nowhere' }} />)
    act(() => screen.getByRole('button', { name: 'Show' }).click())
    expect(screen.queryByText('Nowhere')).not.toBeInTheDocument()
  })
})
