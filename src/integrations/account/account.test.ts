import { beforeEach, describe, expect, it, vi } from 'vitest'
import { clearStoredAccount, firstName, initialOf, readStoredAccount, storeAccount } from './account'
import { describeAccountError } from './AccountProvider'
import { createMicrosoftAccountClient, parseGoogleProfile } from './clients'

beforeEach(() => window.localStorage.clear())

describe('stored account', () => {
  it('round-trips a valid account', () => {
    storeAccount({ provider: 'google', name: 'Alex Rivera', email: 'alex@gmail.com' })
    expect(readStoredAccount()).toEqual({ provider: 'google', name: 'Alex Rivera', email: 'alex@gmail.com' })
    clearStoredAccount()
    expect(readStoredAccount()).toBeNull()
  })

  it('ignores anything malformed or from an unknown provider', () => {
    window.localStorage.setItem('camp:account', '{not json')
    expect(readStoredAccount()).toBeNull()
    window.localStorage.setItem('camp:account', JSON.stringify({ provider: 'yahoo', name: 'A', email: 'a@b.c' }))
    expect(readStoredAccount()).toBeNull()
    window.localStorage.setItem('camp:account', JSON.stringify({ provider: 'microsoft', name: 7, email: 'a@b.c' }))
    expect(readStoredAccount()).toBeNull()
  })

  it('caps very long stored values', () => {
    window.localStorage.setItem('camp:account', JSON.stringify({ provider: 'microsoft', name: 'n'.repeat(500), email: 'e'.repeat(500) }))
    const account = readStoredAccount()
    expect(account?.name.length).toBeLessThanOrEqual(200)
    expect(account?.email.length).toBeLessThanOrEqual(200)
  })
})

describe('names', () => {
  it('greets by first name and falls back to the email', () => {
    expect(firstName({ name: 'Alex Rivera', email: 'alex@uni.edu' })).toBe('Alex')
    expect(firstName({ name: '  ', email: 'sam.lee@uni.edu' })).toBe('sam.lee')
    expect(initialOf({ name: 'alex', email: 'x@y.z' })).toBe('A')
    expect(initialOf({ name: '', email: '' })).toBe('?')
  })
})

describe('sign-in clients', () => {
  it('reads only a name and email from Google, and insists on the email', () => {
    expect(parseGoogleProfile({ name: ' Alex Rivera ', email: 'alex@gmail.com', picture: 'https://x' })).toEqual({
      name: 'Alex Rivera',
      email: 'alex@gmail.com',
    })
    expect(() => parseGoogleProfile({ name: 'No Email' })).toThrow(/email/)
    expect(() => parseGoogleProfile(null)).toThrow(/email/)
  })

  it('turns a Microsoft school sign-in into a name and email', async () => {
    const feature = {
      configured: true,
      canRefreshSilently: true,
      restore: vi.fn(async () => null),
      signIn: vi.fn(async () => ({ name: 'Sam Lee', username: 'sam@student.uni.edu' })),
      signOut: vi.fn(async () => undefined),
      getToken: vi.fn(async () => 't'),
    }
    const client = createMicrosoftAccountClient(feature)
    expect(await client.signIn()).toEqual({ name: 'Sam Lee', email: 'sam@student.uni.edu' })
    feature.signIn.mockResolvedValueOnce({ name: 'sam@student.uni.edu', username: 'sam@student.uni.edu' })
    expect(await client.signIn()).toEqual({ name: '', email: 'sam@student.uni.edu' })
    await client.signOut()
    expect(feature.signOut).toHaveBeenCalled()
  })

  it('describes failed sign-ins in one plain sentence', () => {
    expect(describeAccountError('google', { type: 'popup_closed' })).toBe('Sign-in was cancelled.')
    expect(describeAccountError('microsoft', { errorCode: 'popup_window_error' })).toMatch(/blocked/)
    expect(describeAccountError('google', new Error('x'))).toMatch(/Google/)
    expect(describeAccountError('microsoft', 'weird')).toMatch(/Microsoft/)
  })
})
