import type { CSSProperties, ReactNode } from 'react'
import type { TileTone } from '../../components/ui/Card'
import { Icon, type IconName } from '../../components/ui/Icon'
import { StatusBadge } from '../../components/ui/StatusBadge'
import type { Severity } from '../../domain/types'
import type { TileArea } from '../board/areas'
import { groupNumberOf } from '../nav/sections'

interface Props {
  readonly area: TileArea
  readonly tone?: TileTone
  readonly question: string
  readonly icon: IconName
  readonly value: ReactNode
  readonly detail: ReactNode
  readonly severity?: Severity
  readonly statusLabel?: string
  readonly onSelect: () => void
  readonly children?: ReactNode
}

/** A small bento tile with one headline answer. Pressing it focuses the tile with the detail. */
export function StatTile({ area, tone = 'default', question, icon, value, detail, severity, statusLabel, onSelect, children }: Props) {
  return (
    <button
      type="button"
      className={`card tile tile-${tone} stat-tile pressable`}
      data-area={area}
      style={{ '--area': area } as CSSProperties}
      onClick={onSelect}
    >
      <span className="stat-top">
        <span className="tile-title">
          <span className="tile-index" aria-hidden="true">
            {groupNumberOf(area)}
          </span>
          <span className="tile-label">
            <Icon name={icon} size={14} strokeWidth={2.2} />
            {question}
          </span>
        </span>
        {severity && <StatusBadge severity={severity} label={statusLabel} iconOnly />}
      </span>
      <span className="t-figure tabular stat-value">{value}</span>
      <span className="t-caption stat-detail">{detail}</span>
      {children}
    </button>
  )
}
