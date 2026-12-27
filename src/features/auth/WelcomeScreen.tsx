import { useEffect, useRef, useState } from 'react'
import { Logo } from '../../components/Logo'
import { ShapeRange } from '../../components/ShapeRange'
import { Swap } from '../../components/ui/Swap'
import { Segmented } from '../../components/ui/Segmented'
import type { AuthApi } from './auth'
import { CredentialsForm, type AuthMode, type Draft } from './CredentialsForm'
import { GoogleButton } from './GoogleButton'
import { VerifyCodeForm } from './VerifyCodeForm'

interface Props {
  readonly auth: AuthApi
  /** The name typed when creating the account, for the board's greeting. */
  readonly onNamed: (name: string) => void
}

const MODE_LABELS = ['New account', 'Sign in'] as const
type ModeLabel = (typeof MODE_LABELS)[number]
const modeOf = (label: ModeLabel): AuthMode => (label === 'Sign in' ? 'signIn' : 'signUp')
const labelOf = (mode: AuthMode): ModeLabel => (mode === 'signIn' ? 'Sign in' : 'New account')

const EMPTY: Draft = { name: '', email: '', password: '' }

const TITLES: Record<AuthMode | 'verify', string> = {
  signUp: 'Create your account',
  signIn: 'Welcome back',
  verify: 'Check your email',
}

function WelcomeIntro() {
  return (
    <section className="card tile-accent welcome-intro" aria-labelledby="welcome-title">
      <Logo className="brand-logo welcome-brand" />
      <h1 className="welcome-title" id="welcome-title">
        Keep your days on track.
      </h1>
      <p className="welcome-lede">Schedule, deadlines, money and rest. One calm board.</p>
      <ShapeRange page="today" />
    </section>
  )
}

/** The front door: a short welcome, then create an account (email or Google) or sign in. */
export function WelcomeScreen({ auth, onNamed }: Props) {
  const [mode, setMode] = useState<AuthMode>('signUp')
  const [verifying, setVerifying] = useState(false)
  const [draft, setDraft] = useState<Draft>(EMPTY)
  const [googleBusy, setGoogleBusy] = useState(false)
  const [googleError, setGoogleError] = useState<string | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const step = verifying ? 'verify' : mode

  // Each step change moves focus to its heading, so screen readers hear where they are
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    heading.current?.focus({ preventScroll: !verifying })
  }, [step, verifying])

  const switchMode = (next: AuthMode) => {
    setMode(next)
    setVerifying(false)
    setGoogleError(null)
  }

  const google = async () => {
    setGoogleBusy(true)
    setGoogleError(null)
    const result = await auth.continueWithGoogle()
    setGoogleBusy(false)
    if (!result.ok) setGoogleError(result.message)
  }

  const verify = async (code: string) => {
    const result = mode === 'signUp' ? await auth.verifySignUp(code) : await auth.verifySignIn(code)
    if (result.ok && mode === 'signUp') onNamed(draft.name.trim())
    return result
  }

  const submit = async (values: Draft) => {
    const credentials = { email: values.email, password: values.password }
    const result = mode === 'signUp' ? await auth.signUp(credentials) : await auth.signIn(credentials)
    if (result.ok && result.step === 'done' && mode === 'signUp') onNamed(values.name)
    return result
  }

  return (
    <main className="welcome" id="main">
      <div className="welcome-board">
        <WelcomeIntro />
        <section className="card auth-card" aria-labelledby="auth-title">
          <Swap id={verifying ? 'verify' : 'credentials'} className="auth-pane">
            {!verifying && (
              <Segmented options={MODE_LABELS} value={labelOf(mode)} onChange={(l) => switchMode(modeOf(l))} label="Account" />
            )}
            <Swap id={step} className="auth-heading">
              <h2 className="auth-title" id="auth-title" tabIndex={-1} ref={heading}>
                {TITLES[step]}
              </h2>
            </Swap>
            {verifying ? (
              <VerifyCodeForm
                email={draft.email.trim()}
                onVerify={verify}
                onResend={mode === 'signUp' ? auth.resendSignUpCode : undefined}
                onBack={() => setVerifying(false)}
              />
            ) : (
              <>
                <GoogleButton busy={googleBusy} onClick={() => void google()} />
                {googleError && (
                  <p className="field-error" role="alert">
                    {googleError}
                  </p>
                )}
                <p className="auth-divider">
                  <span>or with email</span>
                </p>
                <CredentialsForm mode={mode} draft={draft} onChange={setDraft} onSubmit={submit} onVerify={() => setVerifying(true)} />
              </>
            )}
          </Swap>
        </section>
      </div>
    </main>
  )
}
