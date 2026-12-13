import { describe, expect, it } from 'vitest'
import { hashOf, parseRoute } from './route'

describe('routes', () => {
  it('reads the dashboard and every settings section from the address', () => {
    expect(parseRoute('')).toEqual({ page: 'dashboard' })
    expect(parseRoute('#/')).toEqual({ page: 'dashboard' })
    expect(parseRoute('#/settings')).toEqual({ page: 'settings', section: 'account' })
    expect(parseRoute('#/settings/data')).toEqual({ page: 'settings', section: 'data' })
  })

  it('falls back to the dashboard or the first section for anything it does not know', () => {
    expect(parseRoute('#/nope')).toEqual({ page: 'dashboard' })
    expect(parseRoute('#/settings/<script>')).toEqual({ page: 'settings', section: 'account' })
  })

  it('writes routes back as addresses that round-trip', () => {
    expect(hashOf({ page: 'dashboard' })).toBe('')
    expect(hashOf({ page: 'settings', section: 'shortcuts' })).toBe('#/settings/shortcuts')
    expect(parseRoute(hashOf({ page: 'settings', section: 'about' }))).toEqual({ page: 'settings', section: 'about' })
  })
})
