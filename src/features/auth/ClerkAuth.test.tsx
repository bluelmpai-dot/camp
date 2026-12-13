import { render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthApi } from './auth'
import { useAuthGate } from './AuthContext'

const noError = async () => ({ error: null })

const clerk = vi.hoisted(() => ({
  auth: { isLoaded: true, isSignedIn: false },
  user: null as unknown,
  signUp: {} as Record<string, unknown>,
  signIn: {} as Record<string, unknown>,
  signOut: vi.fn(async () => {}),
}))

vi.mock('@clerk/react', () => ({
  ClerkProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
  HandleSSOCallback: () => null,
  useAuth: () => clerk.auth,
  useUser: () => ({ user: clerk.user }),
  useSignUp: () => ({ signUp: clerk.signUp }),
  useSignIn: () => ({ signIn: clerk.signIn }),
  useClerk: () => ({ signOut: clerk.signOut }),
}))

const { ClerkAuthProvider, SsoCallbackPage, SSO_CALLBACK_PATH } = await import('./ClerkAuth')

function capture(): AuthApi {
  let api: AuthApi | null = null
  function Probe() {
    api = useAuthGate()
    return null
  }
  render(
    <ClerkAuthProvider>
      <Probe />
    </ClerkAuthProvider>,
  )
  if (!api) throw new Error('no auth api')
  return api
}

beforeEach(() => {
  clerk.auth = { isLoaded: true, isSignedIn: false }
  clerk.user = null
  clerk.signUp = {
    status: 'missing_requirements',
    password: vi.fn(noError),
    finalize: vi.fn(noError),
    verifications: { sendEmailCode: vi.fn(noError), verifyEmailCode: vi.fn(noError) },
  }
  clerk.signIn = {
    status: 'needs_first_factor',
    password: vi.fn(noError),
    finalize: vi.fn(noError),
    sso: vi.fn(noError),
    mfa: { sendEmailCode: vi.fn(noError), verifyEmailCode: vi.fn(noError) },
  }
})

describe('Clerk behind CAMP accounts', () => {
  it('reports loading, then who is signed in and how', () => {
    clerk.auth = { isLoaded: false, isSignedIn: false }
    expect(capture().status).toBe('loading')
    clerk.auth = { isLoaded: true, isSignedIn: true }
    clerk.user = {
      fullName: 'Sam Lee',
      firstName: 'Sam',
      primaryEmailAddress: { emailAddress: 'sam@example.com' },
      externalAccounts: [{ provider: 'google' }],
    }
    const api = capture()
    expect(api.status).toBe('signedIn')
    expect(api.user).toEqual({ name: 'Sam Lee', email: 'sam@example.com', method: 'google' })
  })

  it('creates an account, emails a code, and finishes once it is verified', async () => {
    const api = capture()
    expect(await api.signUp({ email: 'sam@example.com', password: 'correct horse' })).toEqual({ ok: true, step: 'verify' })
    expect(clerk.signUp.password).toHaveBeenCalledWith({ emailAddress: 'sam@example.com', password: 'correct horse' })
    clerk.signUp.status = 'complete'
    expect(await api.verifySignUp('123456')).toEqual({ ok: true, step: 'done' })
    expect(clerk.signUp.finalize).toHaveBeenCalled()
    expect(await api.resendSignUpCode()).toEqual({ ok: true, step: 'verify' })
  })

  it('explains a taken email in plain words', async () => {
    clerk.signUp.password = vi.fn(async () => ({ error: { code: 'form_identifier_exists', message: 'raw' } }))
    const result = await capture().signUp({ email: 'sam@example.com', password: 'correct horse' })
    expect(result).toEqual({ ok: false, field: 'email', message: 'An account with this email already exists. Sign in instead.' })
  })

  it('signs in at once, or asks for an emailed code on a new device', async () => {
    clerk.signIn.status = 'complete'
    const api = capture()
    expect(await api.signIn({ email: 'sam@example.com', password: 'pw-123456' })).toEqual({ ok: true, step: 'done' })
    expect(clerk.signIn.password).toHaveBeenCalledWith({ identifier: 'sam@example.com', password: 'pw-123456' })

    clerk.signIn.status = 'needs_client_trust'
    expect(await api.signIn({ email: 'sam@example.com', password: 'pw-123456' })).toEqual({ ok: true, step: 'verify' })
    clerk.signIn.status = 'complete'
    expect(await api.verifySignIn('654321')).toEqual({ ok: true, step: 'done' })
  })

  it('sends Google back to the callback page', async () => {
    await capture().continueWithGoogle()
    expect(clerk.signIn.sso).toHaveBeenCalledWith({
      strategy: 'oauth_google',
      redirectUrl: `${window.location.origin}/`,
      redirectCallbackUrl: `${window.location.origin}${SSO_CALLBACK_PATH}`,
    })
  })

  it('turns a thrown failure into a calm message, and signs out', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    clerk.signIn.password = vi.fn(async () => {
      throw new Error('offline')
    })
    const api = capture()
    expect(await api.signIn({ email: 'sam@example.com', password: 'pw-123456' })).toEqual({
      ok: false,
      message: 'Something went wrong. Check your connection and try again.',
    })
    await api.signOut()
    expect(clerk.signOut).toHaveBeenCalled()
    warn.mockRestore()
  })

  it('shows a short note while Google sign-in finishes', () => {
    render(<SsoCallbackPage />)
    expect(screen.getByRole('status')).toHaveTextContent('Finishing sign-in…')
  })
})
