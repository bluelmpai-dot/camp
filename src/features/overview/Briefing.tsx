import { useState, type CSSProperties } from 'react'
import { Icon } from '../../components/ui/Icon'
import { StatusBadge } from '../../components/ui/StatusBadge'
import type { Alert } from '../../domain/briefing'
import { areaForTopic, type OpenTile } from '../board/areas'
import { groupNumberOf } from '../nav/sections'

const COLLAPSED_COUNT = 5

function headline(alerts: readonly Alert[]): string {
  const actionable = alerts.filter((a) => a.severity !== 'good').length
  if (actionable === 0) return 'All clear today'
  return actionable === 1 ? '1 thing needs you' : `${actionable} things need you`
}

/** The hero tile: "what needs me, in what order?" Each item opens the tile that holds its detail. */
export function Briefing({ alerts, onOpen }: { alerts: readonly Alert[]; onOpen: OpenTile }) {
  const [expanded, setExpanded] = useState(false)
  const visible = expanded ? alerts : alerts.slice(0, COLLAPSED_COUNT)
  const hidden = alerts.length - visible.length

  return (
    <article
      className="card tile tile-hero briefing"
      data-area="brief"
      style={{ '--area': 'brief' } as CSSProperties}
      aria-labelledby="briefing-title"
    >
      <p className="tile-title">
        <span className="tile-index" aria-hidden="true">
          {groupNumberOf('brief')}
        </span>
        <span className="tile-label">Today's briefing</span>
      </p>
      <h2 className="t-display briefing-headline" id="briefing-title">
        {headline(alerts)}
      </h2>
      <ul className="list briefing-list">
        {visible.map((alert) => (
          <li key={alert.id}>
            <button type="button" className="briefing-item pressable" onClick={() => onOpen(areaForTopic(alert.topic))}>
              <StatusBadge severity={alert.severity} iconOnly size={18} />
              <span className="row-main">
                <span className="t-body briefing-title">{alert.title}</span>
                <span className="t-caption">{alert.detail}</span>
              </span>
              <Icon name="chevronRight" size={16} className="briefing-chevron" />
            </button>
          </li>
        ))}
      </ul>
      {(hidden > 0 || expanded) && (
        <button
          type="button"
          className="btn btn-ghost pressable briefing-more"
          aria-expanded={expanded}
          onClick={() => setExpanded((v) => !v)}
        >
          {expanded ? 'Show fewer' : `Show ${hidden} more`}
        </button>
      )}
    </article>
  )
}
