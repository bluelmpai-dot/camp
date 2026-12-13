import { useEffect, type ReactNode } from 'react'
import { Logo } from '../../components/Logo'
import { DEFAULT_SETTINGS } from '../../domain/seed'
import { firstName } from '../../integrations/account/account'
import { useStore } from '../../state/StoreProvider'
import { useAuthGate } from './AuthContext'
import { WelcomeScreen } from './WelcomeScreen'

/**
 * Nobody sees the board without an account: first the welcome and sign-up,
 * then the guide, then the board. Without an account service set up, it steps aside.
 */
export function AuthGate({ children }: { readonly children: ReactNode }) {
  const auth = useAuthGate()
  const { state, dispatch } = useStore()
  const setName = (name: string) => {
    if (name) dispatch({ type: 'settings/update', settings: { name } })
  }

  // Signed in with Google: greet them by their first name unless they've picked one already
  const accountName = auth?.user ? firstName(auth.user) : ''
  const untouched = state.settings.name === DEFAULT_SETTINGS.name
  useEffect(() => {
    if (accountName && untouched) dispatch({ type: 'settings/update', settings: { name: accountName } })
  }, [accountName, untouched, dispatch])

  if (!auth || auth.status === 'signedIn') return <>{children}</>
  if (auth.status === 'loading') {
    return (
      <main className="welcome-loading" id="main">
        <Logo className="brand-logo" />
        <p role="status">Opening CAMP…</p>
      </main>
    )
  }
  return <WelcomeScreen auth={auth} onNamed={setName} />
}
