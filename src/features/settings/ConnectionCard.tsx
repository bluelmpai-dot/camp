import type { ReactNode } from 'react'
import { Icon, type IconName } from '../../components/ui/Icon'
import { toClockTime } from '../../domain/time'
import type { ConnectionApi, SyncSummary } from '../../integrations/connection'

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

interface ConnectionCardProps {
  readonly api: ConnectionApi
  readonly title: string
  readonly description: string
  readonly icon: IconName
  /** What one imported item is called: "assignment", "event". */
  readonly noun: string
  /** Why something was skipped, e.g. "without a due date". */
  readonly skippedReason: string
  /** Shown when the deployment has no client ID for this provider. */
  readonly setupHint: ReactNode
  /** Shown when connected but not synced since this page loaded. */
  readonly idleHint?: string
}

function syncLine(summary: SyncSummary, noun: string, skippedReason: string): string {
  const base = `Imported ${plural(summary.imported, noun)} at ${toClockTime(summary.at)}`
  return summary.skipped > 0 ? `${base} · ${summary.skipped} ${skippedReason} skipped` : base
}

/** Settings → Connections: one outside account, its sync state and controls. */
export function ConnectionCard({
  api,
  title,
  description,
  icon,
  noun,
  skippedReason,
  setupHint,
  idleHint = 'Connected',
}: ConnectionCardProps) {
  const busy = api.status !== 'idle'
  const titleId = `connection-${title.toLowerCase().replace(/\W+/g, '-')}`

  const disconnect = () => {
    if (!window.confirm(`Disconnect ${title}? Imported ${noun}s will be removed from this dashboard. Nothing changes in ${title}.`)) return
    void api.disconnect()
  }

  return (
    <section className="connection-card" aria-labelledby={titleId}>
      <div className="connection-head">
        <span className="connection-icon" aria-hidden="true">
          <Icon name={icon} size={18} />
        </span>
        <div className="row-main">
          <h3 className="t-body connection-title" id={titleId}>
            {title}
          </h3>
          <p className="t-caption">{description}</p>
        </div>
      </div>

      {!api.configured && <p className="t-caption connection-note">{setupHint}</p>}

      {api.configured && !api.account && (
        <button type="button" className="btn btn-primary pressable" disabled={busy} onClick={() => void api.connect()}>
          {api.status === 'connecting' ? 'Waiting for sign-in…' : `Connect ${title}`}
        </button>
      )}

      {api.account && (
        <>
          <p className="t-caption connection-account">
            <strong>{api.account.name}</strong> · {api.account.username}
          </p>
          <p className="t-caption" aria-live="polite">
            {api.status === 'syncing' ? 'Syncing…' : api.lastSync ? syncLine(api.lastSync, noun, skippedReason) : idleHint}
          </p>
          <div className="danger-actions">
            <button type="button" className="btn btn-secondary pressable" disabled={busy} onClick={() => void api.sync()}>
              <Icon name="sync" size={15} /> Sync now
            </button>
            <button type="button" className="btn btn-ghost pressable" onClick={disconnect}>
              Disconnect
            </button>
          </div>
        </>
      )}

      {api.error && (
        <p className="field-error" role="alert">
          {api.error}
        </p>
      )}
    </section>
  )
}
