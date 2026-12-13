import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMsalFeatureClient } from './msalFeature'

const account = { name: 'Alex Rivera', username: 'alex@uni.edu' }

function fakePca() {
  const pca = {
    accounts: [] as (typeof account)[],
    active: null as typeof account | null,
    getActiveAccount: () => pca.active,
    getAllAccounts: () => pca.accounts,
    setActiveAccount: (a: typeof account | null) => {
      pca.active = a
    },
    loginPopup: vi.fn(async () => {
      pca.accounts = [account]
      return { account }
    }),
    clearCache: vi.fn(async () => {
      pca.accounts = []
    }),
    acquireTokenSilent: vi.fn(async () => ({ accessToken: 'silent' })),
    acquireTokenPopup: vi.fn(async () => ({ accessToken: 'popup' })),
  }
  return pca
}

class InteractionRequired extends Error {}

beforeEach(() => window.localStorage.clear())

describe('MSAL feature clients', () => {
  it('only restores a feature the student connected, even when another one shares the sign-in', async () => {
    const pca = fakePca()
    const load = async () => ({ pca, isInteractionRequired: (e: unknown) => e instanceof InteractionRequired })
    const outlook = createMsalFeatureClient('outlook', ['Mail.ReadBasic'], load)
    const teams = createMsalFeatureClient('teams', ['EduAssignments.ReadBasic'], load)

    expect(await outlook.signIn()).toEqual({ name: 'Alex Rivera', username: 'alex@uni.edu' })
    expect(await outlook.restore()).toEqual({ name: 'Alex Rivera', username: 'alex@uni.edu' })
    expect(await teams.restore()).toBeNull()
  })

  it('keeps the shared sign-in while another feature still uses it, and clears it after the last one', async () => {
    const pca = fakePca()
    const load = async () => ({ pca, isInteractionRequired: () => false })
    const outlook = createMsalFeatureClient('outlook', ['Mail.ReadBasic'], load)
    const account = createMsalFeatureClient('account', ['User.Read'], load)
    await outlook.signIn()
    await account.signIn()

    await outlook.signOut()
    expect(pca.clearCache).not.toHaveBeenCalled()
    expect(await outlook.restore()).toBeNull()

    await account.signOut()
    expect(pca.clearCache).toHaveBeenCalledTimes(1)
  })

  it('gets tokens silently and falls back to a pop-up only when Microsoft asks for interaction', async () => {
    const pca = fakePca()
    const load = async () => ({ pca, isInteractionRequired: (e: unknown) => e instanceof InteractionRequired })
    const outlook = createMsalFeatureClient('outlook', ['Mail.ReadBasic'], load)
    await expect(outlook.getToken()).rejects.toThrow(/Not signed in/)
    await outlook.signIn()
    expect(await outlook.getToken()).toBe('silent')

    pca.acquireTokenSilent.mockRejectedValueOnce(new InteractionRequired())
    expect(await outlook.getToken()).toBe('popup')

    pca.acquireTokenSilent.mockRejectedValueOnce(new Error('network'))
    await expect(outlook.getToken()).rejects.toThrow('network')
  })
})
