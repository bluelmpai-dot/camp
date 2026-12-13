import type { ConnectionAccount, ConnectionClient } from '../connection'

/**
 * One Microsoft sign-in shared by several features (the CAMP account, Outlook, Teams).
 * Each feature asks only for its own scopes and keeps its own "connected" flag, so
 * disconnecting Outlook doesn't sign the person out of Teams. The shared MSAL cache
 * is cleared only when the last feature lets go.
 */

export type MsalFeature = 'account' | 'outlook' | 'teams'
const FEATURES: readonly MsalFeature[] = ['account', 'outlook', 'teams']
const flagKey = (feature: MsalFeature) => `camp:microsoft:${feature}`

interface MsalAccountLike {
  readonly name?: string
  readonly username: string
}

/** The slice of MSAL's PublicClientApplication these clients use (a fake in tests). */
export interface MsalLike {
  getActiveAccount(): MsalAccountLike | null
  getAllAccounts(): MsalAccountLike[]
  setActiveAccount(account: MsalAccountLike | null): void
  loginPopup(request: { scopes: string[]; prompt: string }): Promise<{ account: MsalAccountLike }>
  clearCache(request?: { account: MsalAccountLike }): Promise<void>
  acquireTokenSilent(request: { scopes: string[]; account: MsalAccountLike }): Promise<{ accessToken: string }>
  acquireTokenPopup(request: { scopes: string[]; account: MsalAccountLike }): Promise<{ accessToken: string }>
}

export type MsalLoader = () => Promise<{ pca: MsalLike; isInteractionRequired: (error: unknown) => boolean }>

const toAccount = (a: MsalAccountLike): ConnectionAccount => ({ name: a.name?.trim() || a.username, username: a.username })

function isConnected(feature: MsalFeature): boolean {
  try {
    return window.localStorage.getItem(flagKey(feature)) === '1'
  } catch {
    return false
  }
}

function setConnected(feature: MsalFeature, connected: boolean): void {
  if (connected) window.localStorage.setItem(flagKey(feature), '1')
  else window.localStorage.removeItem(flagKey(feature))
}

export function createMsalFeatureClient(feature: MsalFeature, scopes: readonly string[], load: MsalLoader): ConnectionClient {
  const currentAccount = (pca: MsalLike) => pca.getActiveAccount() ?? pca.getAllAccounts()[0] ?? null

  return {
    configured: true,
    // MSAL refreshes tokens silently, so it's safe to sync as soon as the page loads.
    canRefreshSilently: true,
    async restore() {
      if (!isConnected(feature)) return null
      const { pca } = await load()
      const account = currentAccount(pca)
      if (account) pca.setActiveAccount(account)
      return account ? toAccount(account) : null
    },
    async signIn() {
      const { pca } = await load()
      const result = await pca.loginPopup({ scopes: [...scopes], prompt: 'select_account' })
      pca.setActiveAccount(result.account)
      setConnected(feature, true)
      return toAccount(result.account)
    },
    async signOut() {
      setConnected(feature, false)
      if (FEATURES.some(isConnected)) return
      const { pca } = await load()
      const account = currentAccount(pca)
      await pca.clearCache(account ? { account } : undefined)
      pca.setActiveAccount(null)
    },
    async getToken() {
      const { pca, isInteractionRequired } = await load()
      const account = currentAccount(pca)
      if (!account) throw new Error('Not signed in to Microsoft.')
      try {
        return (await pca.acquireTokenSilent({ scopes: [...scopes], account })).accessToken
      } catch (error) {
        if (!isInteractionRequired(error)) throw error
        return (await pca.acquireTokenPopup({ scopes: [...scopes], account })).accessToken
      }
    },
  }
}
