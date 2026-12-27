import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { AuthApi, AuthResult } from './auth'
import { WelcomeScreen } from './WelcomeScreen'

const ok = (step: 'done' | 'verify'): AuthResult => ({ ok: true, step })

function fakeAuth(overrides: Partial<AuthApi> = {}): AuthApi {
  return {
    status: 'signedOut',
    user: null,
    signUp: vi.fn(async () => ok('verify')),
    verifySignUp: vi.fn(async () => ok('done')),
    resendSignUpCode: vi.fn(async () => ok('verify')),
    signIn: vi.fn(async () => ok('done')),
    verifySignIn: vi.fn(async () => ok('done')),
    continueWithGoogle: vi.fn(async () => ok('done')),
    signOut: vi.fn(async () => {}),
    ...overrides,
  }
}

function setup(auth = fakeAuth()) {
  const onNamed = vi.fn()
  render(<WelcomeScreen auth={auth} onNamed={onNamed} />)
  return { auth, onNamed, user: userEvent.setup() }
}

describe('WelcomeScreen', () => {
  it('welcomes a new visitor and starts on creating an account', () => {
    setup()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Keep your days on track.')
    expect(screen.getByRole('heading', { name: 'Create your account' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Continue with Google' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Create account' })).toBeInTheDocument()
  })

  it('keeps the words to a minimum', () => {
    setup()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Already have an account/ })).not.toBeInTheDocument()
  })

  it('checks the form before sending anything', async () => {
    const { auth, user } = setup()
    await user.click(screen.getByRole('button', { name: 'Create account' }))
    expect(screen.getByText('Tell us what to call you.')).toBeInTheDocument()
    expect(screen.getByText('Enter your email.')).toBeInTheDocument()
    expect(screen.getByText('Enter a password.')).toBeInTheDocument()
    expect(auth.signUp).not.toHaveBeenCalled()
  })

  it('creates an account with email and password, then confirms the emailed code', async () => {
    const { auth, onNamed, user } = setup()
    await user.type(screen.getByLabelText('What should we call you?'), 'Sam')
    await user.type(screen.getByLabelText('Email'), ' sam@example.com ')
    await user.type(screen.getByLabelText('Password'), 'correct horse')
    await user.click(screen.getByRole('button', { name: 'Create account' }))
    expect(auth.signUp).toHaveBeenCalledWith({ email: 'sam@example.com', password: 'correct horse' })

    expect(screen.getByRole('heading', { name: 'Check your email' })).toBeInTheDocument()
    expect(screen.getByText('sam@example.com')).toBeInTheDocument()
    await user.type(screen.getByLabelText('6-digit code'), '123 456')
    await user.click(screen.getByRole('button', { name: 'Verify and continue' }))
    expect(auth.verifySignUp).toHaveBeenCalledWith('123456')
    expect(onNamed).toHaveBeenCalledWith('Sam')
  })

  it('puts a problem from the account service on the field it is about', async () => {
    const auth = fakeAuth({
      signUp: vi.fn(
        async () => ({ ok: false, field: 'email', message: 'An account with this email already exists. Sign in instead.' }) as AuthResult,
      ),
    })
    const { user } = setup(auth)
    await user.type(screen.getByLabelText('What should we call you?'), 'Sam')
    await user.type(screen.getByLabelText('Email'), 'sam@example.com')
    await user.type(screen.getByLabelText('Password'), 'correct horse')
    await user.click(screen.getByRole('button', { name: 'Create account' }))
    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription('An account with this email already exists. Sign in instead.')
  })

  it('can send a new code, or go back and use a different email', async () => {
    const { auth, user } = setup()
    await user.type(screen.getByLabelText('What should we call you?'), 'Sam')
    await user.type(screen.getByLabelText('Email'), 'sam@example.com')
    await user.type(screen.getByLabelText('Password'), 'correct horse')
    await user.click(screen.getByRole('button', { name: 'Create account' }))
    await user.click(screen.getByRole('button', { name: 'Send a new code' }))
    expect(auth.resendSignUpCode).toHaveBeenCalled()
    expect(screen.getByRole('status')).toHaveTextContent('New code sent.')
    await user.click(screen.getByRole('button', { name: 'Use a different email' }))
    expect(screen.getByLabelText('Email')).toHaveValue('sam@example.com')
  })

  it('rejects a code that is not six digits without asking the service', async () => {
    const { auth, user } = setup()
    await user.type(screen.getByLabelText('What should we call you?'), 'Sam')
    await user.type(screen.getByLabelText('Email'), 'sam@example.com')
    await user.type(screen.getByLabelText('Password'), 'correct horse')
    await user.click(screen.getByRole('button', { name: 'Create account' }))
    await user.type(screen.getByLabelText('6-digit code'), '12')
    await user.click(screen.getByRole('button', { name: 'Verify and continue' }))
    expect(screen.getByText('Enter the 6-digit code from the email.')).toBeInTheDocument()
    expect(auth.verifySignUp).not.toHaveBeenCalled()
  })

  it('signs a returning person in without asking for a name', async () => {
    const { auth, onNamed, user } = setup()
    await user.click(within(screen.getByRole('group', { name: 'Account' })).getByRole('button', { name: 'Sign in' }))
    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByLabelText('What should we call you?')).not.toBeInTheDocument())
    await user.type(screen.getByLabelText('Email'), 'sam@example.com')
    await user.type(screen.getByLabelText('Password'), 'correct horse')
    await user.click(screen.getByRole('button', { name: 'Sign in to CAMP' }))
    expect(auth.signIn).toHaveBeenCalledWith({ email: 'sam@example.com', password: 'correct horse' })
    expect(onNamed).not.toHaveBeenCalled()
  })

  it('keeps the shared fields first, so switching to sign in does not move them', async () => {
    const { user } = setup()
    const fields = () => screen.getAllByRole('textbox').map((f) => (f as HTMLInputElement).labels?.[0].textContent)
    expect(fields()).toEqual(['Email', 'What should we call you?'])
    const email = screen.getByLabelText('Email')
    await user.click(within(screen.getByRole('group', { name: 'Account' })).getByRole('button', { name: 'Sign in' }))
    expect(screen.getByLabelText('Email')).toBe(email)
  })

  it('asks for an emailed code when signing in on a new device', async () => {
    const auth = fakeAuth({ signIn: vi.fn(async () => ok('verify')) })
    const { user } = setup(auth)
    await user.click(within(screen.getByRole('group', { name: 'Account' })).getByRole('button', { name: 'Sign in' }))
    await user.type(screen.getByLabelText('Email'), 'sam@example.com')
    await user.type(screen.getByLabelText('Password'), 'correct horse')
    await user.click(screen.getByRole('button', { name: 'Sign in to CAMP' }))
    await user.type(screen.getByLabelText('6-digit code'), '654321')
    await user.click(screen.getByRole('button', { name: 'Verify and continue' }))
    expect(auth.verifySignIn).toHaveBeenCalledWith('654321')
  })

  it('shows or hides the password on request', async () => {
    const { user } = setup()
    const password = screen.getByLabelText('Password')
    expect(password).toHaveAttribute('type', 'password')
    await user.click(screen.getByRole('button', { name: 'Show password' }))
    expect(password).toHaveAttribute('type', 'text')
    await user.click(screen.getByRole('button', { name: 'Hide password' }))
    expect(password).toHaveAttribute('type', 'password')
  })

  it('hands off to Google, and explains if that fails', async () => {
    const auth = fakeAuth({ continueWithGoogle: vi.fn(async () => ({ ok: false, message: 'Google sign-in is busy.' }) as AuthResult) })
    const { user } = setup(auth)
    await user.click(screen.getByRole('button', { name: 'Continue with Google' }))
    expect(auth.continueWithGoogle).toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent('Google sign-in is busy.')
  })

  it('stops double sends while a request is on its way', async () => {
    let finish: (r: AuthResult) => void = () => {}
    const auth = fakeAuth({ signIn: vi.fn(() => new Promise<AuthResult>((resolve) => (finish = resolve))) })
    const { user } = setup(auth)
    await user.click(within(screen.getByRole('group', { name: 'Account' })).getByRole('button', { name: 'Sign in' }))
    await user.type(screen.getByLabelText('Email'), 'sam@example.com')
    await user.type(screen.getByLabelText('Password'), 'correct horse')
    await user.click(screen.getByRole('button', { name: 'Sign in to CAMP' }))
    expect(screen.getByRole('button', { name: 'Signing in…' })).toBeDisabled()
    finish(ok('done'))
    expect(await screen.findByRole('button', { name: 'Sign in to CAMP' })).toBeEnabled()
  })
})
