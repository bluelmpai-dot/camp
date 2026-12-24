import { agendaForDate, currentAndNext } from '../../domain/schedule'
import { DUE_SOON_HOURS, dueWithin, overdueTasks } from '../../domain/tasks'
import { formatDuration, minutesOfDay, parseDateTime, relativeDue, timeToMinutes, toISODate } from '../../domain/time'
import { useStore } from '../../state/StoreProvider'
import type { OpenTile } from '../board/areas'
import { DayStrip } from './DayStrip'
import { StatTile } from './StatTile'

const LATER_LIMIT = 3
const DUE_LIMIT = 5

/** "Where do I need to be next?" — the schedule, collapsed to one answer and what follows it. */
export function UpNextTile({ now, onOpen }: { now: Date; onOpen: OpenTile }) {
  const { state } = useStore()
  const nowMin = minutesOfDay(now)
  const agenda = agendaForDate(state, toISODate(now))
  const { current, next } = currentAndNext(agenda, nowMin)
  const shown = current ?? next
  const later = agenda.filter((item) => item.id !== shown?.id && timeToMinutes(item.start) > nowMin).slice(0, LATER_LIMIT)

  const answer = current
    ? {
        value: 'Now',
        title: current.title,
        detail: `${formatDuration(timeToMinutes(current.end) - nowMin)} left${current.location ? ` · ${current.location}` : ''}`,
      }
    : next
      ? {
          value: next.start,
          title: next.title,
          detail: `in ${formatDuration(timeToMinutes(next.start) - nowMin)}${next.location ? ` · ${next.location}` : ''}`,
        }
      : { value: 'Free', title: 'Nothing else today', detail: 'Enjoy the evening' }

  return (
    <StatTile
      area="next"
      tone="accent"
      question="Up next"
      icon="clock"
      value={answer.value}
      detail={
        <>
          <strong>{answer.title}</strong>
          <span>{answer.detail}</span>
          {later.length > 0 && (
            <span className="next-later">
              {later.map((item) => (
                <span key={item.id}>
                  <span className="tabular">{item.start}</span> {item.title}
                </span>
              ))}
            </span>
          )}
        </>
      }
      onSelect={() => onOpen('sched')}
    >
      <DayStrip now={now} />
    </StatTile>
  )
}

/** "How much is bearing down on me?" — open work that is late or due in the next two days. */
export function DueTile({ now, onOpen }: { now: Date; onOpen: OpenTile }) {
  const { state } = useStore()
  const dueSoon = dueWithin(state.tasks, now, DUE_SOON_HOURS)
  const overdue = overdueTasks(state.tasks, now)
  const pressing = [...overdue, ...dueSoon]
  const first = pressing.slice(0, DUE_LIMIT)

  return (
    <StatTile
      area="due"
      question="Due in 48h"
      icon="check"
      value={pressing.length}
      detail={
        first.length === 0
          ? 'Nothing due soon'
          : first.map((t) => (
              <span key={t.id} className="due-item">
                <strong>{t.title}</strong>
                <span>{relativeDue(parseDateTime(t.due), now)}</span>
              </span>
            ))
      }
      severity={overdue.length > 0 ? 'critical' : dueSoon.length > 2 ? 'warning' : 'good'}
      statusLabel={overdue.length > 0 ? `${overdue.length} overdue` : undefined}
      onSelect={() => onOpen('tasks')}
    />
  )
}
