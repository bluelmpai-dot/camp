import { useState } from 'react'
import { formatShortDate, shortWeekday } from '../../domain/time'
import type { SleepPoint } from '../../domain/wellbeing'
import { useElementWidth } from '../../hooks/useElementWidth'

const HEIGHT = 168
const MARGIN = { top: 14, right: 4, bottom: 24, left: 26 }
const BAR_FRACTION = 0.52
const BAR_RADIUS = 4
const MIN_DOMAIN_HOURS = 10
const TICK_STEP = 5

interface Props {
  readonly series: readonly SleepPoint[]
  readonly goalHours: number
  readonly today: string
}

/** Bar with 4px rounded top, anchored square to the baseline. */
function barPath(x: number, y: number, w: number, h: number): string {
  const r = Math.min(BAR_RADIUS, w / 2, h)
  return `M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h} Z`
}

export function SleepChart({ series, goalHours, today }: Props) {
  const [ref, width] = useElementWidth<HTMLDivElement>(320)
  const [active, setActive] = useState<number | null>(null)

  const maxValue = Math.max(MIN_DOMAIN_HOURS, goalHours + 2, ...series.map((p) => p.hours ?? 0))
  const domainMax = Math.ceil(maxValue / TICK_STEP) * TICK_STEP
  const plotW = width - MARGIN.left - MARGIN.right
  const plotH = HEIGHT - MARGIN.top - MARGIN.bottom
  const band = plotW / series.length
  const barW = band * BAR_FRACTION
  const y = (hours: number) => MARGIN.top + plotH - (hours / domainMax) * plotH
  const ticks = Array.from({ length: domainMax / TICK_STEP + 1 }, (_, i) => i * TICK_STEP)
  const activePoint = active === null ? null : series[active]

  return (
    <div className="chart" ref={ref} data-hovering={active !== null} onMouseLeave={() => setActive(null)}>
      <svg width={width} height={HEIGHT} role="img" aria-label={`Sleep over the last ${series.length} nights`}>
        {ticks.map((t) => (
          <g key={t}>
            <line
              x1={MARGIN.left}
              x2={width - MARGIN.right}
              y1={y(t)}
              y2={y(t)}
              stroke={t === 0 ? 'var(--axis)' : 'var(--grid)'}
              strokeWidth={1}
            />
            <text x={MARGIN.left - 6} y={y(t)} dy="0.32em" textAnchor="end">
              {t}h
            </text>
          </g>
        ))}

        {series.map((p, i) => {
          const x = MARGIN.left + i * band + (band - barW) / 2
          const label = p.date === today ? 'Today' : shortWeekday(p.date)
          return (
            <g key={p.date}>
              {p.hours !== null && p.hours > 0 && (
                <path
                  className="bar"
                  data-active={active === i}
                  data-today={p.date === today}
                  d={barPath(x, y(p.hours), barW, y(0) - y(p.hours))}
                />
              )}
              <text
                x={x + barW / 2}
                y={HEIGHT - 6}
                textAnchor="middle"
                style={p.date === today ? { fill: 'var(--ink)', fontWeight: 600 } : undefined}
              >
                {label}
              </text>
              <rect
                className="hit"
                x={MARGIN.left + i * band}
                y={MARGIN.top}
                width={band}
                height={plotH}
                tabIndex={0}
                aria-label={`${formatShortDate(p.date)}: ${p.hours === null ? 'not logged' : `${p.hours} hours`}`}
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
              />
            </g>
          )
        })}

        <line
          x1={MARGIN.left}
          x2={width - MARGIN.right}
          y1={y(goalHours)}
          y2={y(goalHours)}
          stroke="var(--ink-2)"
          strokeWidth={1.5}
          strokeDasharray="4 4"
          pointerEvents="none"
        />
      </svg>

      {activePoint && active !== null && (
        <div className="tooltip" style={{ left: MARGIN.left + active * band + band / 2, top: y(activePoint.hours ?? 0) }} role="status">
          <span className="t-caption">{formatShortDate(activePoint.date)}</span>
          <strong className="tabular">{activePoint.hours === null ? 'Not logged' : `${activePoint.hours}h slept`}</strong>
        </div>
      )}

      <div className="legend" aria-hidden="true">
        <span className="legend-item">
          <span className="legend-line" /> Goal {goalHours}h
        </span>
      </div>

      {/* Tables ignore sr-only's 1px box, so the wrapper does the hiding (otherwise it stretches the page) */}
      <div className="sr-only">
        <table>
          <caption>Hours slept per night</caption>
          <tbody>
            {series.map((p) => (
              <tr key={p.date}>
                <th scope="row">{formatShortDate(p.date)}</th>
                <td>{p.hours === null ? 'Not logged' : `${p.hours} h`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
