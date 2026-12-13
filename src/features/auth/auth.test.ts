import { describe, expect, it } from 'vitest'
import { describeAuthError, PASSWORD_MIN, validateCode, validateEmail, validateName, validatePassword } from './auth'

describe('sign-up checks', () => {
  it('asks for a name, but not a long one', () => {
    expect(validateName('  ')).toBe('Tell us what to call you.')
    expect(validateName('x'.repeat(61))).toBe('Keep it under 60 characters.')
    expect(validateName(' Alex ')).toBeNull()
  })

  it('wants a real-looking email', () => {
    expect(validateEmail('')).toBe('Enter your email.')
    expect(validateEmail('alex@')).toBe("That email doesn't look right.")
    expect(validateEmail(' alex@example.com ')).toBeNull()
  })

  it(`needs a password of at least ${PASSWORD_MIN} characters`, () => {
    expect(validatePassword('')).toBe('Enter a password.')
    expect(validatePassword('short')).toBe(`Use at least ${PASSWORD_MIN} characters.`)
    expect(validatePassword('long enough')).toBeNull()
  })

  it('takes the six-digit code, ignoring spaces', () => {
    expect(validateCode('12 34')).toBe('Enter the 6-digit code from the email.')
    expect(validateCode(' 123 456 ')).toBeNull()
  })
})

describe('describeAuthError', () => {
  const clerk = (code: string, longMessage?: string) => ({ code, longMessage, message: 'raw' })

  it('turns known problems into plain words on the right field', () => {
    expect(describeAuthError(clerk('form_identifier_exists'))).toEqual({
      field: 'email',
      message: 'An account with this email already exists. Sign in instead.',
    })
    expect(describeAuthError(clerk('form_password_incorrect'))).toEqual({ field: 'password', message: 'That password is not right.' })
    expect(describeAuthError(clerk('form_identifier_not_found'))).toEqual({
      field: 'email',
      message: 'No account uses this email. Create one instead.',
    })
    expect(describeAuthError(clerk('form_code_incorrect')).field).toBe('code')
    expect(describeAuthError(clerk('form_password_pwned')).field).toBe('password')
  })

  it('reads the first problem inside a response error from the service', () => {
    const response = { code: 'api_response_error', message: 'Unprocessable', errors: [{ code: 'form_identifier_not_found', message: 'x' }] }
    expect(describeAuthError(response)).toEqual({ field: 'email', message: 'No account uses this email. Create one instead.' })
    const unknown = { code: 'api_response_error', errors: [{ code: 'brand_new', longMessage: 'Readable from inside.' }] }
    expect(describeAuthError(unknown)).toEqual({ message: 'Readable from inside.' })
  })

  it("falls back to the service's own readable message, then to a generic one", () => {
    expect(describeAuthError(clerk('something_new', 'Readable detail.'))).toEqual({ message: 'Readable detail.' })
    expect(describeAuthError(new Error('boom'))).toEqual({ message: 'Something went wrong. Check your connection and try again.' })
    expect(describeAuthError(null).message).toMatch(/try again/)
  })
})
