import { AnimatePresence, motion } from 'motion/react'
import { useId, useState, type FormEvent } from 'react'
import { TextField } from '../../components/ui/Field'
import { FADE_MOTION, ROW_MOTION, SETTLE } from '../../lib/motion'
import { NAME_MAX, PASSWORD_MIN, validateEmail, validateName, validatePassword, type AuthField, type AuthResult } from './auth'

export type AuthMode = 'signUp' | 'signIn'

export interface Draft {
  readonly name: string
  readonly email: string
  readonly password: string
}

type FieldErrors = Partial<Record<AuthField, string>>

interface Props {
  readonly mode: AuthMode
  readonly draft: Draft
  readonly onChange: (draft: Draft) => void
  readonly onSubmit: (draft: Draft) => Promise<AuthResult>
  readonly onVerify: () => void
}

/** Slides to its new place when something above it comes or goes. */
const GLIDE = { layout: 'position', transition: SETTLE } as const

function check(mode: AuthMode, draft: Draft): FieldErrors {
  const errors: FieldErrors = {
    name: mode === 'signUp' ? (validateName(draft.name) ?? undefined) : undefined,
    email: validateEmail(draft.email) ?? undefined,
    password: validatePassword(draft.password) ?? undefined,
  }
  return Object.fromEntries(Object.entries(errors).filter(([, v]) => v)) as FieldErrors
}

function PasswordField({ value, error, mode, onChange }: { value: string; error?: string; mode: AuthMode; onChange: (v: string) => void }) {
  const id = useId()
  const [shown, setShown] = useState(false)
  const hintId = `${id}-hint`
  const describedBy = error ? `${id}-error` : mode === 'signUp' ? hintId : undefined
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        Password
      </label>
      <div className="password-input">
        <input
          id={id}
          className="input"
          type={shown ? 'text' : 'password'}
          autoComplete={mode === 'signUp' ? 'new-password' : 'current-password'}
          value={value}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          onChange={(e) => onChange(e.target.value)}
        />
        <button type="button" className="password-toggle pressable" onClick={() => setShown((s) => !s)}>
          <span className="sr-only">{shown ? 'Hide password' : 'Show password'}</span>
          <span aria-hidden="true">{shown ? 'Hide' : 'Show'}</span>
        </button>
      </div>
      {error ? (
        <span className="field-error" id={`${id}-error`} role="alert">
          {error}
        </span>
      ) : (
        <AnimatePresence initial={false} mode="popLayout">
          {mode === 'signUp' && (
            <motion.span key="hint" className="t-caption" id={hintId} {...FADE_MOTION}>
              At least {PASSWORD_MIN} characters.
            </motion.span>
          )}
        </AnimatePresence>
      )}
    </div>
  )
}

/** Email and password, plus a name when creating an account. Checks first, then asks the service. */
export function CredentialsForm({ mode, draft, onChange, onSubmit, onVerify }: Props) {
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const set = (patch: Partial<Draft>) => onChange({ ...draft, ...patch })

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (busy) return
    const found = check(mode, draft)
    setErrors(found)
    setFormError(null)
    if (Object.keys(found).length > 0) return
    setBusy(true)
    const result = await onSubmit({ ...draft, name: draft.name.trim(), email: draft.email.trim() })
    setBusy(false)
    if (result.ok) {
      if (result.step === 'verify') onVerify()
      return
    }
    if (result.field && result.field !== 'code') setErrors({ [result.field]: result.message })
    else setFormError(result.message)
  }

  const signingUp = mode === 'signUp'
  const idle = signingUp ? 'Create account' : 'Sign in to CAMP'
  const working = signingUp ? 'Creating your account…' : 'Signing in…'
  return (
    <form className="auth-form" noValidate onSubmit={(e) => void submit(e)}>
      <motion.div {...GLIDE}>
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          inputMode="email"
          value={draft.email}
          error={errors.email}
          onChange={(e) => set({ email: e.target.value })}
        />
      </motion.div>
      <motion.div {...GLIDE}>
        <PasswordField value={draft.password} error={errors.password} mode={mode} onChange={(password) => set({ password })} />
      </motion.div>
      {/* Last, so the fields both modes share never move */}
      <AnimatePresence initial={false} mode="popLayout">
        {signingUp && (
          <motion.div key="name" {...ROW_MOTION}>
            <TextField
              label="What should we call you?"
              autoComplete="given-name"
              maxLength={NAME_MAX}
              value={draft.name}
              error={errors.name}
              onChange={(e) => set({ name: e.target.value })}
            />
          </motion.div>
        )}
      </AnimatePresence>
      {/* Clerk places its bot check here when it needs one */}
      {signingUp && <div id="clerk-captcha" />}
      {formError && (
        <p className="field-error" role="alert">
          {formError}
        </p>
      )}
      <motion.div {...GLIDE}>
        <button type="submit" className="btn btn-primary auth-submit pressable" disabled={busy}>
          {busy ? working : idle}
        </button>
      </motion.div>
    </form>
  )
}
