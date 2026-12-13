import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useRoute } from './useRoute'

const start = vi.fn((update: () => void) => {
  update()
  return { finished: Promise.resolve(), ready: Promise.resolve() }
})

beforeEach(() => {
  window.history.replaceState(null, '', '/')
  window.matchMedia = vi.fn().mockReturnValue({ matches: false }) as unknown as typeof window.matchMedia
  Object.defineProperty(document, 'startViewTransition', { configurable: true, value: start })
})

afterEach(() => {
  Reflect.deleteProperty(document, 'startViewTransition')
  start.mockClear()
})

describe('useRoute page transitions', () => {
  it('animates moving between the board and Settings', () => {
    const { result } = renderHook(() => useRoute())
    act(() => result.current.navigate({ page: 'settings', section: 'account' }))
    expect(start).toHaveBeenCalledOnce()
    expect(result.current.route).toEqual({ page: 'settings', section: 'account' })
  })

  it('does not animate the whole page when only the Settings section changes', () => {
    window.history.replaceState(null, '', '/#/settings/account')
    const { result } = renderHook(() => useRoute())
    act(() => result.current.navigate({ page: 'settings', section: 'appearance' }, { replace: true }))
    expect(start).not.toHaveBeenCalled()
    expect(result.current.route).toEqual({ page: 'settings', section: 'appearance' })
  })

  it('animates going back with the browser too', () => {
    const { result } = renderHook(() => useRoute())
    act(() => result.current.navigate({ page: 'settings', section: 'account' }))
    start.mockClear()
    act(() => {
      window.history.replaceState(null, '', '/')
      window.dispatchEvent(new PopStateEvent('popstate'))
    })
    expect(start).toHaveBeenCalledOnce()
    expect(result.current.route.page).toBe('dashboard')
  })
})
