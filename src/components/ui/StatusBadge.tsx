import type { Severity } from '../../domain/types'
import { Icon } from './Icon'

const LABELS: Record<Severity, string> = {
  critical: 'Urgent',
  serious: 'Important',
  warning: 'Heads up',
  good: 'On track',
}

interface Props {
  readonly severity: Severity
  readonly label?: string
  readonly iconOnly?: boolean
  readonly size?: number
}

/** Status is always icon + text — color never carries meaning alone. */
export function StatusBadge({ severity, label = LABELS[severity], iconOnly = false, size = 15 }: Props) {
  return (
    <span className="status" data-severity={severity}>
      <Icon name={severity} size={size} strokeWidth={2.2} />
      <span className={iconOnly ? 'sr-only' : undefined}>{label}</span>
    </span>
  )
}
