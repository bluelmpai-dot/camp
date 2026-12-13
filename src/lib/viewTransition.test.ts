import { afterEach, describe, expect, it, vi } from 'vitest'
import { runViewTransition } from './viewTransition'

type Start = (update: () => void) => { finished: Promise<void>; ready: Promise<void> }

function fakeTransitions() {
  let finish: () => void = () => {}
  const start = vi.fn<Start>((update) => {
    update()
    return { finished: new Promise<void>((resolve) => (finish = resolve)), ready: Promise.resolve() }
  })
  Object.defineProperty(document, 'startViewTransition', { configurable: true, value: start })
  return { start, finish: () => finish() }
}

function reduceMotion(on: boolean) {
  window.matchMedia = vi.fn().mockReturnValue({ matches: on }) as unknown as typeof window.matchMedia
}

afterEach(() => {
  Reflect.deleteProperty(document, 'startViewTransition')
  delete document.documentElement.dataset.transition
  vi.restoreAllMocks()
})

describe('runViewTransition', () => {
  it('just applies the change where the browser has no view transitions', () => {
    const update = vi.fn()
    runViewTransition(update, 'page')
    expect(update).toHaveBeenCalledOnce()
    expect(document.documentElement.dataset.transition).toBeUndefined()
  })

  it('marks the kind of change while the browser animates it, then clears the mark', async () => {
    reduceMotion(false)
    const { start, finish } = fakeTransitions()
    const update = vi.fn()
    runViewTransition(update, 'page')
    expect(start).toHaveBeenCalledOnce()
    expect(update).toHaveBeenCalledOnce()
    expect(document.documentElement.dataset.transition).toBe('page')
    finish()
    await vi.waitFor(() => expect(document.documentElement.dataset.transition).toBeUndefined())
  })

  it('skips the animation for people who ask for less motion', () => {
    reduceMotion(true)
    const { start } = fakeTransitions()
    const update = vi.fn()
    runViewTransition(update, 'theme')
    expect(start).not.toHaveBeenCalled()
    expect(update).toHaveBeenCalledOnce()
  })
})
