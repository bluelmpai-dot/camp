import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { useStore } from '../../state/StoreProvider'
import {
  clearStoredAccount,
  firstName,
  readStoredAccount,
  storeAccount,
  type Account,
  type AccountClients,
  type AccountProvider,
} from './account'

interface AccountApi {
  readonly account: Account | null
  /** Which sign-in is waiting on its pop-up, if any. */
  readonly pending: AccountProvider | null
  readonly error: string | null
  readonly configured: Readonly<Record<AccountProvider, boolean>>
  signIn(provider: AccountProvider): Promise<void>
  signOut(): Promise<void>
}

const AccountContext = createContext<AccountApi | null>(null)

const errorCode = (error: unknown): string => {
  if (typeof error !== 'object' || error === null) return ''
  const e = error as Record<string, unknown>
  return String(e.errorCode ?? e.type ?? e.error ?? '')
}

const CANCELLED = new Set(['user_cancelled', 'popup_closed', 'access_denied'])
const BLOCKED = new Set(['popup_window_error', 'empty_window_error', 'popup_failed_to_open'])

/** One plain sentence about a failed sign-in. Never a stack trace. */
export function describeAccountError(provider: AccountProvider, error: unknown): string {
  const code = errorCode(error)
  if (CANCELLED.has(code)) return 'Sign-in was cancelled.'
  if (BLOCKED.has(code)) return 'Your browser blocked the sign-in window. Allow pop-ups for this site and try again.'
  return provider === 'google' ? "Couldn't sign in with Google. Try again." : "Couldn't sign in with Microsoft. Try again."
}

/** Who's using CAMP. Signing in sets the greeting's name; signing out keeps the dashboard's data. */
export function AccountProvider({ clients, children }: { clients: AccountClients; children: ReactNode }) {
  const { dispatch } = useStore()
  const [account, setAccount] = useState<Account | null>(readStoredAccount)
  const [pending, setPending] = useState<AccountProvider | null>(null)
  const [error, setError] = useState<string | null>(null)

  const signIn = useCallback(
    async (provider: AccountProvider) => {
      setPending(provider)
      setError(null)
      try {
        const profile = await clients[provider].signIn()
        const next: Account = { provider, ...profile }
        storeAccount(next)
        setAccount(next)
        dispatch({ type: 'settings/update', settings: { name: firstName(profile) } })
      } catch (e) {
        setError(describeAccountError(provider, e))
      } finally {
        setPending(null)
      }
    },
    [clients, dispatch],
  )

  const signOut = useCallback(async () => {
    const current = account
    clearStoredAccount()
    setAccount(null)
    setError(null)
    if (!current) return
    try {
      await clients[current.provider].signOut()
    } catch (e) {
      // Still signed out here: the person asked to.
      console.warn('[camp] Account sign-out did not complete cleanly.', e)
    }
  }, [account, clients])

  const configured = useMemo(() => ({ google: clients.google.configured, microsoft: clients.microsoft.configured }), [clients])
  const value = useMemo(
    () => ({ account, pending, error, configured, signIn, signOut }),
    [account, pending, error, configured, signIn, signOut],
  )
  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>
}

export function useAccount(): AccountApi {
  const value = useContext(AccountContext)
  if (!value) throw new Error('useAccount must be used inside <AccountProvider>')
  return value
}
