import { Card } from '../../components/ui/Card'
import { Icon } from '../../components/ui/Icon'
import { useOutlook, type OutlookApi } from '../../integrations/ConnectionsProvider'
import { receivedLabel, type MailMessage } from '../../integrations/outlook/inbox'

function MessageBody({ message, now }: { message: MailMessage; now: Date }) {
  return (
    <>
      <span className="mail-dot" data-unread={message.unread} aria-hidden="true" />
      <span className="row-main">
        <span className="t-caption mail-from">{message.from}</span>
        <span className="t-body mail-subject">{message.subject}</span>
      </span>
      <span className="t-caption tabular mail-time">{receivedLabel(message.received, now)}</span>
      {message.unread && <span className="sr-only">, unread</span>}
    </>
  )
}

function MessageRow({ message, now }: { message: MailMessage; now: Date }) {
  return (
    <li className="mail-row" data-unread={message.unread}>
      {message.webLink ? (
        <a className="mail-link pressable" href={message.webLink} target="_blank" rel="noopener noreferrer">
          <MessageBody message={message} now={now} />
        </a>
      ) : (
        <div className="mail-link">
          <MessageBody message={message} now={now} />
        </div>
      )}
    </li>
  )
}

function SyncButton({ outlook }: { outlook: OutlookApi }) {
  const busy = outlook.status !== 'idle'
  return (
    <button
      type="button"
      className="icon-btn pressable"
      aria-label="Sync Outlook"
      title={busy ? 'Syncing…' : 'Sync Outlook'}
      data-busy={busy}
      disabled={busy}
      onClick={() => void outlook.sync()}
    >
      <Icon name="sync" size={16} className="spin-when-busy" />
    </button>
  )
}

function EmptyState({ outlook }: { outlook: OutlookApi }) {
  if (!outlook.configured)
    return (
      <p className="t-caption connection-note">
        Outlook isn't set up on this copy yet. Add <code>VITE_MS_CLIENT_ID</code> to <code>.env.local</code> (see the README).
      </p>
    )
  if (!outlook.account)
    return (
      <button
        type="button"
        className="btn btn-primary pressable"
        disabled={outlook.status !== 'idle'}
        onClick={() => void outlook.connect()}
      >
        {outlook.status === 'connecting' ? 'Waiting for sign-in…' : 'Connect Outlook'}
      </button>
    )
  return <p className="t-caption">{outlook.status === 'syncing' ? 'Fetching your inbox…' : 'Tap sync to fetch your inbox.'}</p>
}

/** Today's mail at a glance: the unread count and the newest messages, each opening in Outlook. */
export function OutlookTile({ now }: { now: Date }) {
  const outlook = useOutlook()
  const inbox = outlook.inbox

  return (
    <Card
      area="mail"
      icon="mail"
      title="Outlook"
      caption={outlook.account ? outlook.account.username : 'Your inbox'}
      className="mail-card"
      action={outlook.account ? <SyncButton outlook={outlook} /> : undefined}
    >
      {inbox ? (
        <>
          <p className="mail-count">
            <span className="t-figure tabular">{inbox.unread}</span>
            <span className="t-caption">unread in your inbox</span>
          </p>
          {inbox.messages.length > 0 ? (
            <ul className="list mail-list">
              {inbox.messages.map((m) => (
                <MessageRow key={m.id} message={m} now={now} />
              ))}
            </ul>
          ) : (
            <p className="t-caption">Your inbox is empty.</p>
          )}
        </>
      ) : (
        <div className="mail-empty">
          <p className="t-body">See your newest email here, next to everything else due today.</p>
          <EmptyState outlook={outlook} />
        </div>
      )}
      {outlook.error && (
        <p className="field-error" role="alert">
          {outlook.error}
        </p>
      )}
    </Card>
  )
}
