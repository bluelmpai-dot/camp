import { useState, type FormEvent } from 'react'
import { TextField } from '../../components/ui/Field'
import { normaliseCode, validateCode, type AuthResult } from './auth'

interface Props {
  readonly email: string
  readonly onVerify: (code: string) => Promise<AuthResult>
  /** Missing when the flow can't send another code (sign-in sends one on the next try). */
  readonly onResend?: () => Promise<AuthResult>
  readonly onBack: () => void
}

/** The six-digit code from the email: the last step before the board opens. */
export function VerifyCodeForm({ email, onVerify, onResend, onBack }: Props) {
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (busy) return
    const invalid = validateCode(code)
    setError(invalid)
    if (invalid) return
    setBusy(true)
    const result = await onVerify(normaliseCode(code))
    setBusy(false)
    if (!result.ok) setError(result.message)
  }

  const resend = async () => {
    if (!onResend) return
    setNote('')
    const result = await onResend()
    if (result.ok) setNote('New code sent.')
    else setError(result.message)
  }

  return (
    <div className="auth-verify">
      <p className="t-caption auth-lede">
        Code sent to <strong className="auth-email">{email}</strong>
      </p>
      <form className="auth-form" noValidate onSubmit={(e) => void submit(e)}>
        <TextField
          label="6-digit code"
          className="code-field"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={9}
          value={code}
          error={error ?? undefined}
          onChange={(e) => setCode(e.target.value)}
        />
        <button type="submit" className="btn btn-primary auth-submit pressable" disabled={busy}>
          {busy ? 'Checking…' : 'Verify and continue'}
        </button>
      </form>
      <div className="auth-links">
        {onResend && (
          <button type="button" className="link-button pressable" onClick={() => void resend()}>
            Send a new code
          </button>
        )}
        <button type="button" className="link-button pressable" onClick={onBack}>
          Use a different email
        </button>
      </div>
      <p className="t-caption auth-note" role="status">
        {note}
      </p>
    </div>
  )
}
