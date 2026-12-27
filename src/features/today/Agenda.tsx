import { AnimatePresence, motion } from 'motion/react'
import type { Ref } from 'react'
import { seriesColor } from '../../components/charts/seriesColor'
import { CardArt } from '../../components/CardArt'
import { Card } from '../../components/ui/Card'
import { Swap } from '../../components/ui/Swap'
import { Icon } from '../../components/ui/Icon'
import { agendaForDate, currentAndNext, type AgendaItem } from '../../domain/schedule'
import { addDays, daysBetween, formatDuration, formatShortDate, minutesOfDay, timeToMinutes, toISODate } from '../../domain/time'
import { useStore } from '../../state/StoreProvider'
import { useUndoableRemove } from '../../state/useUndoableRemove'
import { ROW_MOTION } from '../../lib/motion'
import { RowActions } from '../../components/ui/RowActions'
import { useEdit } from '../edit/EditContext'
import type { ISODate } from '../../domain/types'
import type { OpenAdd } from '../add/addKinds'

type ItemState = 'past' | 'now' | 'next' | 'later'

function dayLabel(date: string, today: string): string {
  const gap = daysBetween(today, date)
  if (gap === 0) return 'Today'
  if (gap === 1) return 'Tomorrow'
  if (gap === -1) return 'Yesterday'
  return formatShortDate(date)
}

function itemState(item: AgendaItem, isToday: boolean, nowMin: number, current?: AgendaItem, next?: AgendaItem): ItemState {
  if (!isToday) return 'later'
  if (item.id === current?.id) return 'now'
  if (item.id === next?.id) return 'next'
  return timeToMinutes(item.end) <= nowMin ? 'past' : 'later'
}

function liveLabel(item: AgendaItem, state: ItemState, nowMin: number): string | null {
  if (state === 'now') return `Now · ${formatDuration(timeToMinutes(item.end) - nowMin)} left`
  if (state === 'next') return `Next · in ${formatDuration(timeToMinutes(item.start) - nowMin)}`
  return null
}

/** Synced events are edited in Google Calendar, so the row links there instead of offering delete. */
function ImportedAction({ item }: { item: AgendaItem }) {
  if (!item.webUrl) return null
  return (
    <a
      className="icon-btn subtle pressable"
      href={item.webUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Open "${item.title}" in Google Calendar`}
    >
      <Icon name="external" size={15} />
    </a>
  )
}

interface AgendaRowProps {
  readonly item: AgendaItem
  readonly state: ItemState
  readonly nowMin: number
  /** Lets a removed row step out of the list's flow while it fades. */
  readonly ref?: Ref<HTMLLIElement>
}

function AgendaRow({ item, state, nowMin, ref }: AgendaRowProps) {
  const removeItem = useUndoableRemove()
  const edit = useEdit()
  const isClass = item.source === 'class'
  const live = liveLabel(item, state, nowMin)
  const remove = () => (isClass ? removeItem.session(item.id) : removeItem.event(item.id))

  return (
    <motion.li ref={ref} className="agenda-item" data-state={state} {...ROW_MOTION}>
      <div className="agenda-time tabular">
        <span>{item.start}</span>
        <span className="t-caption">{item.end}</span>
      </div>
      <span className="agenda-rail" style={{ background: seriesColor(item.colorSlot) }} aria-hidden="true" />
      <div className="row-main">
        {live && <p className="agenda-live">{live}</p>}
        <p className="t-body agenda-title">{item.title}</p>
        <div className="row-meta">
          {item.source === 'class' && item.subtitle && <span className="t-caption">{item.subtitle}</span>}
          {item.source === 'event' && <span className="chip">{item.tag}</span>}
          {item.imported && <span className="chip chip-google">Google Calendar</span>}
          {item.location && (
            <span className="t-caption agenda-location">
              <Icon name="pin" size={12} /> {item.location}
            </span>
          )}
        </div>
      </div>
      {item.imported ? (
        <span className="row-actions">
          <ImportedAction item={item} />
        </span>
      ) : (
        <RowActions
          editLabel={isClass ? `Edit ${item.title} on the weekly timetable` : `Edit "${item.title}"`}
          deleteLabel={`Remove ${item.title}${isClass ? ' from the weekly timetable' : ''}`}
          onEdit={() => edit({ kind: isClass ? 'class' : 'event', id: item.id })}
          onDelete={remove}
        />
      )}
    </motion.li>
  )
}

interface AgendaProps {
  readonly now: Date
  /** The day shown; owned by the board so the timetable can pick it. */
  readonly date: ISODate
  readonly onDateChange: (date: ISODate) => void
  readonly onAdd: OpenAdd
}

export function Agenda({ now, date, onDateChange: setDate, onAdd }: AgendaProps) {
  const { state } = useStore()
  const today = toISODate(now)
  const nowMin = minutesOfDay(now)
  const agenda = agendaForDate(state, date)
  const { current, next } = currentAndNext(agenda, nowMin)

  const stepper = (
    <div className="day-stepper">
      <button type="button" className="icon-btn pressable" aria-label="Previous day" onClick={() => setDate(addDays(date, -1))}>
        <Icon name="chevronLeft" size={16} />
      </button>
      <button type="button" className="btn btn-secondary pressable day-label" onClick={() => setDate(today)} title="Jump to today">
        {dayLabel(date, today)}
      </button>
      <button type="button" className="icon-btn pressable" aria-label="Next day" onClick={() => setDate(addDays(date, 1))}>
        <Icon name="chevronRight" size={16} />
      </button>
    </div>
  )

  return (
    <Card
      area="sched"
      tone="accent"
      icon="clock"
      title="Schedule"
      caption={`${agenda.length} item${agenda.length === 1 ? '' : 's'} · ${formatShortDate(date)}`}
      action={stepper}
    >
      <Swap id={date}>
        {agenda.length === 0 ? (
          <div className="empty">
            <p>Nothing scheduled — a free day.</p>
            <button type="button" className="btn btn-ghost pressable" onClick={() => onAdd('Event')}>
              <Icon name="plus" size={15} /> Add something
            </button>
          </div>
        ) : (
          <ol className="list agenda">
            <AnimatePresence initial={false} mode="popLayout">
              {agenda.map((item) => (
                <AgendaRow key={item.id} item={item} state={itemState(item, date === today, nowMin, current, next)} nowMin={nowMin} />
              ))}
            </AnimatePresence>
          </ol>
        )}
      </Swap>
      <CardArt card="sched" />
    </Card>
  )
}
