import type { CSSProperties } from 'react'
import { MINUTES_PER_HOUR, minutesOfDay, toISODate } from '../../domain/time'
import { weekTimetable, type TimetableBlock } from '../../domain/timetable'
import { useStore } from '../../state/StoreProvider'

const TICK_HOURS = 2

/** Today as one line: every class and event placed by time, with a marker for now. */
export function DayStrip({ now }: { now: Date }) {
  const { state } = useStore()
  const today = toISODate(now)
  const nowMin = minutesOfDay(now)
  const blocks = weekTimetable(state, today).days.find((d) => d.date === today)?.blocks ?? []
  if (blocks.length === 0) return null

  const startHour = Math.floor(Math.min(...blocks.map((b) => b.startMin)) / MINUTES_PER_HOUR)
  const endHour = Math.ceil(Math.max(...blocks.map((b) => b.endMin)) / MINUTES_PER_HOUR)
  const start = startHour * MINUTES_PER_HOUR
  const total = (endHour - startHour) * MINUTES_PER_HOUR
  const at = (minutes: number) => (minutes - start) / total
  const ticks = Array.from({ length: Math.floor((endHour - startHour) / TICK_HOURS) + 1 }, (_, i) => startHour + i * TICK_HOURS)
  const stateOf = (b: TimetableBlock) => (b.endMin <= nowMin ? 'past' : b.startMin <= nowMin ? 'now' : 'later')

  return (
    <span className="day-strip">
      <span className="day-strip-track">
        {blocks.map((b) => (
          <span
            key={b.id}
            className="day-strip-block"
            data-state={stateOf(b)}
            style={
              { '--at': at(b.startMin), '--span': (b.endMin - b.startMin) / total, '--lane': b.lane, '--lanes': b.lanes } as CSSProperties
            }
          >
            <span className="tabular">{b.start}</span> <b>{b.title}</b>
          </span>
        ))}
        {nowMin >= start && nowMin <= start + total && (
          <span className="day-strip-now" style={{ '--at': at(nowMin) } as CSSProperties} aria-hidden="true" />
        )}
      </span>
      <span className="day-strip-ticks tabular" aria-hidden="true">
        {ticks.map((h) => (
          <span key={h} style={{ '--at': at(h * MINUTES_PER_HOUR) } as CSSProperties}>
            {h}
          </span>
        ))}
      </span>
    </span>
  )
}
