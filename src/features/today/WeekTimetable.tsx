import type { CSSProperties } from 'react'
import { seriesColor } from '../../components/charts/seriesColor'
import { Card } from '../../components/ui/Card'
import { Icon } from '../../components/ui/Icon'
import { Swap } from '../../components/ui/Swap'
import { RowActions } from '../../components/ui/RowActions'
import { weekTimetable, type TimetableBlock, type TimetableDay } from '../../domain/timetable'
import {
  addDays,
  DAYS_PER_WEEK,
  daysBetween,
  formatDuration,
  formatShortDate,
  MINUTES_PER_HOUR,
  minutesOfDay,
  shortWeekday,
  toISODate,
  weekStart,
} from '../../domain/time'
import type { ISODate } from '../../domain/types'
import { focusOf, studies, timetableTitle } from '../../domain/focus'
import { useStore } from '../../state/StoreProvider'
import { useUndoableRemove } from '../../state/useUndoableRemove'
import { useEdit } from '../edit/EditContext'
import type { OpenAdd } from '../add/addKinds'

/** Blocks shorter than this hide their room line so the title never clips. */
const COMPACT_BLOCK_MINUTES = 65

interface Props {
  readonly now: Date
  /** The week shown is the one containing this date. */
  readonly date: ISODate
  readonly onDateChange: (date: ISODate) => void
  /** A day was picked from the grid: show it in the Schedule tile. */
  readonly onPickDay: (date: ISODate) => void
  readonly onAdd: OpenAdd
}

function weekLabel(date: ISODate, today: ISODate): string {
  const gap = Math.round(daysBetween(weekStart(today), weekStart(date)) / DAYS_PER_WEEK)
  if (gap === 0) return 'This week'
  if (gap === 1) return 'Next week'
  if (gap === -1) return 'Last week'
  return `Week of ${formatShortDate(weekStart(date))}`
}

/** Class titles are "CODE Kind"; in a narrow column the code is what identifies it. */
function heading(block: TimetableBlock): string {
  const suffix = ` ${block.tag}`
  return block.source === 'class' && block.title.endsWith(suffix) ? block.title.slice(0, -suffix.length) : block.title
}

interface BlockProps {
  readonly block: TimetableBlock
  readonly startHour: number
  readonly totalMinutes: number
  readonly onPick: () => void
}

function Block({ block, startHour, totalMinutes, onPick }: BlockProps) {
  const style = {
    '--top': (block.startMin - startHour * MINUTES_PER_HOUR) / totalMinutes,
    '--height': (block.endMin - block.startMin) / totalMinutes,
    '--lane': block.lane,
    '--lanes': block.lanes,
    '--block': seriesColor(block.colorSlot),
  } as CSSProperties
  const compact = block.endMin - block.startMin < COMPACT_BLOCK_MINUTES

  return (
    <li className="tt-block-slot" style={style}>
      <button
        type="button"
        className="tt-block pressable"
        data-source={block.source}
        data-compact={compact}
        aria-label={`${block.title}, ${block.start} to ${block.end}${block.location ? `, ${block.location}` : ''}${block.imported ? ', from Google Calendar' : ''}. Show this day.`}
        onClick={onPick}
      >
        <span className="tt-block-title">{heading(block)}</span>
        <span className="tt-block-meta tabular">
          {block.start}
          {block.source === 'class' && ` · ${block.tag}`}
        </span>
        {!compact && block.location && <span className="tt-block-meta">{block.location}</span>}
      </button>
    </li>
  )
}

interface DayColumnProps {
  readonly day: TimetableDay
  readonly today: ISODate
  readonly nowMin: number
  readonly startHour: number
  readonly endHour: number
  readonly onPick: (date: ISODate) => void
}

function DayColumn({ day, today, nowMin, startHour, endHour, onPick }: DayColumnProps) {
  const totalMinutes = (endHour - startHour) * MINUTES_PER_HOUR
  const nowOffset = nowMin - startHour * MINUTES_PER_HOUR
  const showNow = day.date === today && nowOffset >= 0 && nowOffset <= totalMinutes

  return (
    <section className="tt-day" aria-label={`${shortWeekday(day.date)} ${formatShortDate(day.date)}`} data-today={day.date === today}>
      <ol className="tt-day-body">
        {day.blocks.map((b) => (
          <Block key={b.id} block={b} startHour={startHour} totalMinutes={totalMinutes} onPick={() => onPick(day.date)} />
        ))}
      </ol>
      {showNow && <span className="tt-now" style={{ '--top': nowOffset / totalMinutes } as CSSProperties} aria-hidden="true" />}
    </section>
  )
}

/** What each colour stands for, and where a course is edited or deleted. */
function CourseKey() {
  const { state } = useStore()
  const edit = useEdit()
  const remove = useUndoableRemove()
  if (state.courses.length === 0) return null
  return (
    <ul className="course-key" aria-label="Courses">
      {state.courses.map((c) => (
        <li key={c.id} title={c.name}>
          <span className="swatch" style={{ '--swatch': seriesColor(c.colorSlot) } as CSSProperties} />
          <span className="course-key-code">{c.code}</span>
          <RowActions
            editLabel={`Edit ${c.code}`}
            deleteLabel={`Delete ${c.code}`}
            onEdit={() => edit({ kind: 'course', id: c.id })}
            onDelete={() => remove.course(c.id)}
          />
        </li>
      ))}
    </ul>
  )
}

/** The weekly class timetable: a time grid of every class and event, coloured by course. */
export function WeekTimetable({ now, date, onDateChange, onPickDay, onAdd }: Props) {
  const { state } = useStore()
  const focus = focusOf(state.settings)
  const addKind = studies(focus) ? 'Class' : 'Event'
  const today = toISODate(now)
  const tt = weekTimetable(state, date)
  const hours = Array.from({ length: tt.endHour - tt.startHour }, (_, i) => tt.startHour + i)
  const caption =
    tt.classCount === 0 ? 'No classes yet — add your timetable' : `${tt.classCount} classes · ${formatDuration(tt.classMinutes)} in class`

  const actions = (
    <div className="card-actions">
      <div className="day-stepper">
        <button
          type="button"
          className="icon-btn pressable"
          aria-label="Show previous week"
          onClick={() => onDateChange(addDays(date, -DAYS_PER_WEEK))}
        >
          <Icon name="chevronLeft" size={16} />
        </button>
        <button
          type="button"
          className="btn btn-secondary pressable day-label"
          onClick={() => onDateChange(today)}
          title="Jump to this week"
        >
          {weekLabel(date, today)}
        </button>
        <button
          type="button"
          className="icon-btn pressable"
          aria-label="Show next week"
          onClick={() => onDateChange(addDays(date, DAYS_PER_WEEK))}
        >
          <Icon name="chevronRight" size={16} />
        </button>
      </div>
      <button
        type="button"
        className="icon-btn pressable"
        aria-label={studies(focus) ? 'Add a class' : 'Add an event'}
        onClick={() => onAdd(addKind)}
      >
        <Icon name="plus" size={16} />
      </button>
    </div>
  )

  return (
    <Card area="week" icon="clock" title={timetableTitle(focus)} caption={caption} action={actions} className="timetable">
      <Swap id={weekStart(date)}>
        <div className="tt" style={{ '--cols': tt.days.length, '--hours': hours.length } as CSSProperties}>
          <div className="tt-head" aria-hidden="true">
            <span />
            {tt.days.map((d) => (
              <span key={d.date} className="tt-head-day" data-today={d.date === today}>
                {shortWeekday(d.date)} <b className="tabular">{Number(d.date.slice(-2))}</b>
              </span>
            ))}
          </div>
          <div className="tt-grid">
            <ol className="tt-hours" aria-hidden="true">
              {hours.map((h) => (
                <li key={h} className="tabular">
                  {String(h).padStart(2, '0')}:00
                </li>
              ))}
            </ol>
            {tt.days.map((d) => (
              <DayColumn
                key={d.date}
                day={d}
                today={today}
                nowMin={minutesOfDay(now)}
                startHour={tt.startHour}
                endHour={tt.endHour}
                onPick={onPickDay}
              />
            ))}
          </div>
        </div>
      </Swap>
      {studies(focus) && <CourseKey />}
    </Card>
  )
}
