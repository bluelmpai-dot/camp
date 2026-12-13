import { describe, expect, it } from 'vitest'
import { makeState } from '../test/fixtures'
import { STORAGE_KEY, isAppState, loadState, saveState } from './persistence'

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial))
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  }
}

describe('persistence', () => {
  it('round-trips a valid state', () => {
    const storage = memoryStorage()
    const state = makeState()
    expect(saveState(storage, state)).toBe(true)
    expect(loadState(storage)).toEqual(state)
  })

  it('returns null when nothing is stored', () => {
    expect(loadState(memoryStorage())).toBeNull()
  })

  it('rejects corrupt JSON', () => {
    expect(loadState(memoryStorage({ [STORAGE_KEY]: '{not json' }))).toBeNull()
  })

  it('rejects data with the wrong shape or version', () => {
    expect(loadState(memoryStorage({ [STORAGE_KEY]: JSON.stringify({ version: 99 }) }))).toBeNull()
    const broken = { ...makeState(), tasks: [{ title: 'no id' }] }
    expect(loadState(memoryStorage({ [STORAGE_KEY]: JSON.stringify(broken) }))).toBeNull()
  })

  it('reports a failed save instead of throwing', () => {
    const full = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceeded')
      },
    }
    expect(saveState(full, makeState())).toBe(false)
  })

  it('accepts imported tasks but rejects a malformed task source', () => {
    const task = { id: 't', title: 'x', courseId: null, due: '2026-12-14T09:00', kind: 'Assignment', done: false }
    const ok = makeState({ tasks: [{ ...task, source: { provider: 'teams', externalId: 'a', className: 'CS', webUrl: null } }] as never })
    const bad = { ...ok, tasks: [{ ...task, source: { provider: 'teams', externalId: 42 } }] }
    expect(isAppState(ok)).toBe(true)
    expect(isAppState(bad)).toBe(false)
  })

  it('validates the source on imported calendar events', () => {
    const ev = { id: 'e', title: 'x', date: '2026-12-14', start: '10:00', end: '11:00', location: '', kind: 'Appointment' }
    const ok = makeState({ events: [{ ...ev, source: { provider: 'google', externalId: 'g', webUrl: null } }] as never })
    const bad = { ...ok, events: [{ ...ev, source: { provider: 'google', webUrl: 'javascript:x' } }] }
    expect(isAppState(ok)).toBe(true)
    expect(isAppState(bad)).toBe(false)
  })
})
