import { afterEach, describe, expect, it, vi } from 'vitest'
import { findTarget, TOUR_STEPS } from './tourSteps'
import { CARD_ROOM, placeCard, spotlightBox } from './tourLayout'
import { readTourDone, TOUR_KEY, writeTourDone } from './tourStorage'

afterEach(() => {
  vi.restoreAllMocks()
  window.localStorage.clear()
})

describe('tour storage', () => {
  it('remembers that the guide was finished', () => {
    expect(readTourDone()).toBe(false)
    writeTourDone()
    expect(readTourDone()).toBe(true)
    expect(window.localStorage.getItem(TOUR_KEY)).toBe('done')
  })

  it('skips the guide when storage is blocked instead of showing it every visit', () => {
    const blocked = {
      getItem: () => {
        throw new Error('denied')
      },
      setItem: () => {
        throw new Error('denied')
      },
    } as unknown as Storage
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(readTourDone(blocked)).toBe(true)
    writeTourDone(blocked)
    expect(warn).toHaveBeenCalledTimes(2)
  })
})

describe('card placement', () => {
  const window = { width: 1200, height: 800 }
  const card = 360

  it('centres the card when there is no target', () => {
    expect(placeCard(null, window, card)).toBe('centre')
  })

  it('puts the card under or over the target when there is room', () => {
    expect(placeCard({ top: 40, left: 0, width: 100, height: 40 }, window, card)).toBe('below')
    expect(placeCard({ top: 700, left: 0, width: 100, height: 40 }, window, card)).toBe('above')
  })

  it('puts the card beside a tall target', () => {
    const tall = { top: CARD_ROOM - 10, height: window.height - CARD_ROOM, width: 400 }
    expect(placeCard({ ...tall, left: 20 }, window, card)).toBe('right')
    expect(placeCard({ ...tall, left: 780 }, window, card)).toBe('left')
  })

  it('docks the card when the target fills the window', () => {
    expect(placeCard({ top: 10, left: 0, width: 1180, height: 780 }, window, card)).toBe('dock')
  })

  it('pads the spotlight and keeps it inside the window', () => {
    expect(spotlightBox({ top: 2, left: 10, width: 50, height: 20 }, { width: 55, height: 600 }, 6)).toEqual({
      top: 0,
      left: 4,
      width: 51,
      height: 28,
    })
  })
})

describe('tour steps', () => {
  it('starts with a welcome that has nothing to point at', () => {
    expect(TOUR_STEPS[0].targets).toEqual([])
    expect(findTarget(TOUR_STEPS[0])).toBeNull()
  })

  it('points at the first target that is on screen', () => {
    const root = document.createElement('div')
    root.innerHTML = '<nav class="side-nav"></nav><nav class="tab-bar"></nav>'
    document.body.append(root)
    const [side, tabs] = root.querySelectorAll('nav')
    vi.spyOn(side, 'getBoundingClientRect').mockReturnValue({ width: 0, height: 0 } as DOMRect)
    vi.spyOn(tabs, 'getBoundingClientRect').mockReturnValue({ width: 300, height: 60 } as DOMRect)
    const nav = TOUR_STEPS.find((s) => s.id === 'nav')
    expect(nav && findTarget(nav, root)).toBe(tabs)
    root.remove()
  })
})
