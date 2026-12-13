import { Icon, type IconName } from '../../components/ui/Icon'
import { initialOf, PROVIDER_LABEL, type AccountProvider } from '../../integrations/account/account'
import { useAccount } from '../../integrations/account/AccountProvider'
import { SettingsSection } from './SettingsSection'

interface Option {
  readonly provider: AccountProvider
  readonly label: string
  readonly detail: string
  readonly icon: IconName
  readonly envVar: string
}

/** Only two ways in: a Google account, or a Microsoft work or school account. */
const OPTIONS: readonly Option[] = [
  {
    provider: 'google',
    label: 'Continue with Google',
    detail: 'Gmail, or a work or school Google account',
    icon: 'mail',
    envVar: 'VITE_GOOGLE_CLIENT_ID',
  },
  {
    provider: 'microsoft',
    label: 'Continue with Microsoft',
    detail: 'Outlook, or a work or school Microsoft 365 account',
    icon: 'user',
    envVar: 'VITE_MS_CLIENT_ID',
  },
]

function SignedOut() {
  const { pending, configured, signIn } = useAccount()
  const missing = OPTIONS.filter((o) => !configured[o.provider])
  return (
    <div className="account-options">
      <ul className="list account-list">
        {OPTIONS.map((o) => (
          <li key={o.provider}>
            <button
              type="button"
              className="account-option pressable"
              disabled={!configured[o.provider] || pending !== null}
              onClick={() => void signIn(o.provider)}
            >
              <Icon name={o.icon} size={18} />
              <span className="row-main">
                <span className="t-body account-option-label">{pending === o.provider ? 'Waiting for sign-in…' : o.label}</span>
                <span className="t-caption">{o.detail}</span>
              </span>
              <Icon name="chevronRight" size={16} className="account-option-chevron" />
            </button>
          </li>
        ))}
      </ul>
      {missing.length > 0 && (
        <p className="t-caption connection-note">
          Not set up on this copy yet: add{' '}
          {missing.map((o, i) => (
            <span key={o.provider}>
              {i > 0 && ' and '}
              <code>{o.envVar}</code>
            </span>
          ))}{' '}
          to <code>.env.local</code> (see the README).
        </p>
      )}
    </div>
  )
}

function SignedIn() {
  const { account, signOut } = useAccount()
  if (!account) return null
  return (
    <div className="account-card">
      <span className="account-avatar account-avatar-lg" aria-hidden="true">
        {initialOf(account)}
      </span>
      <div className="row-main">
        {account.name && <p className="t-body account-name">{account.name}</p>}
        <p className="t-caption">{account.email}</p>
        <p className="t-caption">Signed in with {PROVIDER_LABEL[account.provider]}</p>
      </div>
      <button type="button" className="btn btn-secondary pressable" onClick={() => void signOut()}>
        Sign out
      </button>
    </div>
  )
}

export function AccountSection() {
  const { account, error } = useAccount()
  return (
    <SettingsSection id="account" description="Sign in so CAMP knows who you are. It only reads your name and email.">
      {account ? <SignedIn /> : <SignedOut />}
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
    </SettingsSection>
  )
}
