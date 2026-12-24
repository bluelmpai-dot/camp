import type { CSSProperties } from 'react'
import { shortWeekday } from '../../domain/time'
import type { ISODate } from '../../domain/types'

interface Props {
  readonly days: readonly { readonly date: ISODate; readonly value: number }[]
  readonly today: ISODate
  readonly label: string
  readonly format: (value: number) => string
  /** A dashed line to compare the days with. */
  readonly guide?: number
}

/** Seven small columns, one per day, with today in full ink. */
export function WeekBars({ days, today, label, format, guide = 0 }: Props) {
  const max = Math.max(guide, ...days.map((d) => d.value)) || 1
  const summary = days
    .filter((d) => d.date <= today)
    .map((d) => `${shortWeekday(d.date)} ${format(d.value)}`)
    .join(', ')

  return (
    <div className="week-bars" role="img" aria-label={`${label}: ${summary}`}>
      {guide > 0 && <span className="week-bars-guide" style={{ '--share': guide / max } as CSSProperties} />}
      {days.map((d) => (
        <span
          key={d.date}
          className="week-bars-day"
          data-today={d.date === today}
          data-ahead={d.date > today}
          title={`${shortWeekday(d.date)} · ${format(d.value)}`}
        >
          <span className="week-bars-track">
            <span className="week-bars-fill" style={{ '--share': d.value / max } as CSSProperties} />
          </span>
          {shortWeekday(d.date).charAt(0)}
        </span>
      ))}
    </div>
  )
}
