import { Icon } from '../../components/ui/Icon'
import { initialOf } from '../../integrations/account/account'
import { useAccount } from '../../integrations/account/AccountProvider'
import { useAuthGate } from '../auth/AuthContext'

interface Props {
  /** True while the Settings page is open, so the foot reads as the current place. */
  readonly current: boolean
  readonly onOpen: () => void
}

/**
 * Who is signed in, pinned to the foot of the sidebar. Signed out it invites a
 * sign-in; either way it opens the Account part of Settings.
 */
export function ProfileFoot({ current, onOpen }: Props) {
  const auth = useAuthGate()
  const profile = useAccount().account
  // Signed in to CAMP itself wins over the older Google or Microsoft profile
  const account = auth?.user ?? profile
  const name = account ? account.name || account.email : ''
  return (
    <div className="side-nav-foot">
      <button
        type="button"
        className="profile-foot pressable"
        aria-label={account ? `Profile: ${name}. Open account settings` : 'Profile: sign in. Open account settings'}
        aria-current={current ? 'page' : undefined}
        onClick={onOpen}
      >
        <span className="account-avatar profile-foot-avatar" aria-hidden="true">
          {account ? initialOf(account) : <Icon name="user" size={16} />}
        </span>
        <span className="profile-foot-text">
          <span className="profile-foot-name">{account ? name : 'Sign in'}</span>
          <span className="profile-foot-detail">{account ? account.email : 'Google or Microsoft'}</span>
        </span>
        <Icon name="gear" size={15} className="profile-foot-gear" />
      </button>
    </div>
  )
}
