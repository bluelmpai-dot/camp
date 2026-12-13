import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ClickPlayer } from './clickPlayer'
import { SoundProvider } from './SoundProvider'
import { SoundToggle } from './SoundToggle'
import { SOUND_KEY } from './soundStorage'

function setup() {
  const play = vi.fn()
  const player: ClickPlayer = { play }
  render(
    <SoundProvider player={player}>
      <button type="button">Save</button>
      <button type="button" disabled>
        Locked
      </button>
      <p>Just text</p>
      <SoundToggle />
    </SoundProvider>,
  )
  return play
}

beforeEach(() => window.localStorage.removeItem(SOUND_KEY))

describe('SoundProvider', () => {
  it('plays a press on the way down and a softer return on the way up', async () => {
    const play = setup()
    await userEvent.setup().click(screen.getByRole('button', { name: 'Save' }))
    expect(play.mock.calls.map(([stroke]) => stroke)).toEqual(['press', 'release'])
  })

  it('stays quiet on plain text, disabled controls and right-clicks', () => {
    const play = setup()
    fireEvent.pointerDown(screen.getByText('Just text'), { button: 0 })
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Locked' }), { button: 0 })
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Save' }), { button: 2 })
    fireEvent.pointerUp(screen.getByRole('button', { name: 'Save' }))
    expect(play).not.toHaveBeenCalled()
  })

  it('plays the press when a control is used from the keyboard', async () => {
    const play = setup()
    const user = userEvent.setup()
    screen.getByRole('button', { name: 'Save' }).focus()
    await user.keyboard('{Enter}')
    expect(play).toHaveBeenCalledWith('press')
  })

  it('can be switched off, and stays off', async () => {
    const play = setup()
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Off' }))
    play.mockClear()
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(play).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Off' })).toHaveAttribute('aria-pressed', 'true')
    expect(window.localStorage.getItem(SOUND_KEY)).toBe('off')
  })
})
