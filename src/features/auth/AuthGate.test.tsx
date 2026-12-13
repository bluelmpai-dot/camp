import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../../App'
import { createDemoState } from '../../domain/seed'
import { StoreProvider } from '../../state/StoreProvider'
import { TOUR_KEY } from '../onboarding/tourStorage'
import type { AuthApi, AuthResult, AuthStatus, AuthUser } from './auth'
import { AuthProvider } from './AuthContext'

const NOW = new Date(2026, 11, 12, 14, 0)
const ok: AuthResult = { ok: true, step: 'done' }

function fakeAuth(status: AuthStatus, user: AuthUser | null = null): AuthApi {
  return {
    status,
    user,
    signUp: vi.fn(async () => ok),
    verifySignUp: vi.fn(async () => ok),
    resendSignUpCode: vi.fn(async () => ok),
    signIn: vi.fn(async () => ok),
    verifySignIn: vi.fn(async () => ok),
    continueWithGoogle: vi.fn(async () => ok),
    signOut: vi.fn(async () => {}),
  }
}

const tree = (auth: AuthApi) => (
  <StoreProvider initialState={createDemoState(NOW)}>
    <AuthProvider api={auth}>
      <App />
    </AuthProvider>
  </StoreProvider>
)

const SAM: AuthUser = { name: 'Sam Lee', email: 'sam@example.com', method: 'google' }

beforeEach(() => {
  window.localStorage.clear()
  window.history.replaceState(null, '', '/')
})

describe('account before the board', () => {
  it('shows a short loading state while the account service starts', () => {
    render(tree(fakeAuth('loading')))
    expect(screen.getByText('Opening CAMP…')).toHaveAttribute('role', 'status')
    expect(screen.queryByRole('heading', { name: 'Schedule' })).not.toBeInTheDocument()
  })

  it('asks a signed-out visitor to create an account, with no board and no guide yet', () => {
    render(tree(fakeAuth('signedOut')))
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Keep your days on track.')
    expect(screen.getByRole('heading', { name: 'Create your account' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Schedule' })).not.toBeInTheDocument()
  })

  it('opens the guide right after signing up, greeting the person by the name they gave', async () => {
    const user = userEvent.setup()
    const signedOut = fakeAuth('signedOut')
    const { rerender } = render(tree(signedOut))
    await user.type(screen.getByLabelText('What should we call you?'), 'Sam')
    await user.type(screen.getByLabelText('Email'), 'sam@example.com')
    await user.type(screen.getByLabelText('Password'), 'correct horse')
    await user.click(screen.getByRole('button', { name: 'Create account' }))
    rerender(tree(fakeAuth('signedIn', { ...SAM, method: 'email' })))
    expect(await screen.findByRole('dialog', { name: 'Welcome to CAMP' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Sam')
  })

  it("uses a Google account's first name for the greeting", async () => {
    window.localStorage.setItem(TOUR_KEY, 'done')
    render(tree(fakeAuth('signedIn', SAM)))
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('Sam')
  })

  it('shows the account in Settings, where signing out is one click', async () => {
    window.localStorage.setItem(TOUR_KEY, 'done')
    window.history.replaceState(null, '', '/#/settings/account')
    const auth = fakeAuth('signedIn', SAM)
    const user = userEvent.setup()
    render(tree(auth))
    const section = await screen.findByRole('region', { name: /Account/ })
    expect(within(section).getByText('sam@example.com')).toBeInTheDocument()
    expect(within(section).getByText('Signed in with Google')).toBeInTheDocument()
    await user.click(within(section).getByRole('button', { name: 'Sign out' }))
    expect(auth.signOut).toHaveBeenCalled()
    expect(screen.getByRole('button', { name: /Profile: Sam Lee/ })).toBeInTheDocument()
  })
})
