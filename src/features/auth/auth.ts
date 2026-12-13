/**
 * The CAMP account: who may open the board. The UI talks only to this
 * interface; the account service behind it (Clerk) lives in ClerkAuth.tsx.
 */
export type AuthStatus = 'loading' | 'signedOut' | 'signedIn'
export type AuthMethod = 'email' | 'google'

export interface AuthUser {
  readonly name: string
  readonly email: string
  readonly method: AuthMethod
}

export type AuthField = 'name' | 'email' | 'password' | 'code'

/** done: signed in. verify: a code was emailed and must be typed in next. */
export type AuthStep = 'done' | 'verify'

export type AuthResult =
  { readonly ok: true; readonly step: AuthStep } | { readonly ok: false; readonly field?: AuthField; readonly message: string }

export interface Credentials {
  readonly email: string
  readonly password: string
}

export interface AuthApi {
  readonly status: AuthStatus
  readonly user: AuthUser | null
  signUp(credentials: Credentials): Promise<AuthResult>
  verifySignUp(code: string): Promise<AuthResult>
  resendSignUpCode(): Promise<AuthResult>
  signIn(credentials: Credentials): Promise<AuthResult>
  verifySignIn(code: string): Promise<AuthResult>
  /** Leaves the page for Google; only comes back here with an error. */
  continueWithGoogle(): Promise<AuthResult>
  signOut(): Promise<void>
}

export const NAME_MAX = 60
export const PASSWORD_MIN = 8
const CODE_LENGTH = 6
const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateName(name: string): string | null {
  const trimmed = name.trim()
  if (!trimmed) return 'Tell us what to call you.'
  if (trimmed.length > NAME_MAX) return `Keep it under ${NAME_MAX} characters.`
  return null
}

export function validateEmail(email: string): string | null {
  const trimmed = email.trim()
  if (!trimmed) return 'Enter your email.'
  return EMAIL_SHAPE.test(trimmed) ? null : "That email doesn't look right."
}

export function validatePassword(password: string): string | null {
  if (!password) return 'Enter a password.'
  return password.length < PASSWORD_MIN ? `Use at least ${PASSWORD_MIN} characters.` : null
}

export const normaliseCode = (code: string) => code.replace(/\s+/g, '')

export function validateCode(code: string): string | null {
  return new RegExp(`^\\d{${CODE_LENGTH}}$`).test(normaliseCode(code)) ? null : `Enter the ${CODE_LENGTH}-digit code from the email.`
}

interface Described {
  readonly field?: AuthField
  readonly message: string
}

/** The account service's error codes we explain in our own words, on the field they belong to. */
const KNOWN: Readonly<Record<string, Described>> = {
  form_identifier_exists: { field: 'email', message: 'An account with this email already exists. Sign in instead.' },
  form_identifier_not_found: { field: 'email', message: 'No account uses this email. Create one instead.' },
  form_param_format_invalid: { field: 'email', message: "That email doesn't look right." },
  form_password_incorrect: { field: 'password', message: 'That password is not right.' },
  form_password_pwned: { field: 'password', message: 'This password has shown up in a data leak. Pick a different one.' },
  form_password_length_too_short: { field: 'password', message: `Use at least ${PASSWORD_MIN} characters.` },
  form_password_not_strong_enough: { field: 'password', message: 'Pick a stronger password: longer, and harder to guess.' },
  form_code_incorrect: { field: 'code', message: "That code isn't right. Check the email and try again." },
  verification_expired: { field: 'code', message: 'That code has expired. Send a new one.' },
  too_many_requests: { message: 'Too many tries. Wait a minute, then try again.' },
}

const GENERIC = 'Something went wrong. Check your connection and try again.'

/** One plain sentence for a failed sign-up or sign-in. Never a stack trace or raw code. */
export function describeAuthError(error: unknown): Described {
  if (typeof error !== 'object' || error === null) return { message: GENERIC }
  // A response error wraps the real problems in `errors`; the first one is the one to explain
  const { errors } = error as { errors?: unknown }
  const inner = Array.isArray(errors) && errors.length > 0 ? describeAuthError(errors[0]) : null
  if (inner && inner.message !== GENERIC) return inner
  const { code, longMessage } = error as { code?: unknown; longMessage?: unknown }
  if (typeof code === 'string' && KNOWN[code]) return KNOWN[code]
  if (typeof code === 'string' && typeof longMessage === 'string' && longMessage.trim()) return { message: longMessage.trim() }
  return { message: GENERIC }
}

export const failed = (error: unknown): AuthResult => ({ ok: false, ...describeAuthError(error) })
