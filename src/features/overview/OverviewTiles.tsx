import { agendaForDate, currentAndNext } from '../../domain/schedule'
import { DUE_SOON_HOURS, dueWithin, overdueTasks } from '../../domain/tasks'
import { formatDuration, minutesOfDay, timeToMinutes, toISODate } from '../../domain/time'
import { useStore } from '../../state/StoreProvider'
import { focusTile } from '../board/areas'
import { StatTile } from './StatTile'

/** "Where do I need to be next?" — the schedule, collapsed to one answer. */
export function UpNextTile({ now }: { now: Date }) {
  const { state } = useStore()
  const nowMin = minutesOfDay(now)
  const { current, next } = currentAndNext(agendaForDate(state, toISODate(now)), nowMin)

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
        </>
      }
      onSelect={() => focusTile('sched')}
    />
  )
}

/** "How much is bearing down on me?" — open work due in the next two days. */
export function DueTile({ now }: { now: Date }) {
  const { state } = useStore()
  const dueSoon = dueWithin(state.tasks, now, DUE_SOON_HOURS)
  const overdue = overdueTasks(state.tasks, now)

  return (
    <StatTile
      area="due"
      question="Due in 48h"
      icon="check"
      value={dueSoon.length}
      detail={overdue.length > 0 ? `${overdue.length} overdue — catch up first` : (dueSoon[0]?.title ?? 'Nothing due soon')}
      severity={overdue.length > 0 ? 'critical' : dueSoon.length > 2 ? 'warning' : 'good'}
      statusLabel={overdue.length > 0 ? `${overdue.length} overdue` : undefined}
      onSelect={() => focusTile('tasks')}
    />
  )
}
