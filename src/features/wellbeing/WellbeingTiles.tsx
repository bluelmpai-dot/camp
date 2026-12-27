import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type Ref } from 'react'
import { SleepChart } from '../../components/charts/SleepChart'
import { Card } from '../../components/ui/Card'
import { Icon } from '../../components/ui/Icon'
import { makeId } from '../../domain/ids'
import { shortWeekday } from '../../domain/time'
import type { Habit, ISODate } from '../../domain/types'
import {
  average,
  bestStreak,
  habitStreak,
  isStreakAtRisk,
  lastNDays,
  nextMilestone,
  perfectDayStreak,
  SLEEP_WINDOW_DAYS,
  sleepSeries,
} from '../../domain/wellbeing'
import { ROW_MOTION, SETTLE } from '../../lib/motion'
import { useStore } from '../../state/StoreProvider'
import { useEdit } from '../edit/EditContext'

const WINDOW_DAYS = 7
const MAX_HABIT_NAME = 40
/** A one-day "record" isn't worth announcing. */
const MIN_RECORD = 2
/** How long a deleted daily task can be brought back. */
const UNDO_MS = 6000

interface Deleted {
  readonly habit: Habit
  readonly index: number
}

function streakNote(streak: number, atRisk: boolean): string {
  if (atRisk) return 'Do it today to keep it'
  const target = nextMilestone(streak)
  if (streak === 0) return 'Start a streak today'
  return target === null ? 'Legendary streak' : `${target - streak} to a ${target}-day streak`
}

/** The name, or a field to rename it: Enter or leaving the field saves, Escape cancels, blank keeps the old name. */
function HabitName({ habit, editing, onDone }: { habit: Habit; editing: boolean; onDone: () => void }) {
  const { dispatch } = useStore()
  const [draft, setDraft] = useState(habit.name)

  if (!editing) return <p className="t-body habit-name">{habit.name}</p>

  const save = () => {
    const trimmed = draft.trim().slice(0, MAX_HABIT_NAME)
    if (trimmed && trimmed !== habit.name) dispatch({ type: 'habit/rename', id: habit.id, name: trimmed })
    onDone()
  }
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      save()
    } else if (e.key === 'Escape') {
      e.preventDefault()
      onDone()
    }
  }
  return (
    <input
      className="input habit-rename"
      aria-label={`Rename "${habit.name}"`}
      value={draft}
      maxLength={MAX_HABIT_NAME}
      autoFocus
      onFocus={(e) => e.currentTarget.select()}
      onChange={(e) => setDraft(e.target.value)}
      onKeyDown={onKeyDown}
      onBlur={save}
    />
  )
}

interface RowProps {
  readonly habit: Habit
  readonly days: readonly ISODate[]
  readonly today: ISODate
  readonly onDelete: (habit: Habit) => void
  /** Lets a removed row step out of the list's flow while it fades. */
  readonly ref?: Ref<HTMLLIElement>
}

function DailyTaskRow({ habit, days, today, onDelete, ref }: RowProps) {
  const { dispatch } = useStore()
  const [editing, setEditing] = useState(false)
  const editButton = useRef<HTMLButtonElement>(null)
  const stopEditing = () => {
    setEditing(false)
    requestAnimationFrame(() => editButton.current?.focus())
  }
  const streak = habitStreak(habit, today)
  const best = bestStreak(habit)
  const atRisk = isStreakAtRisk(habit, today)

  return (
    <motion.li ref={ref} className="habit" data-at-risk={atRisk} {...ROW_MOTION}>
      <div className="habit-head">
        <span className="streak-count tabular" data-live={streak > 0} aria-label={`${streak}-day streak`}>
          <Icon name="flame" size={16} />
          <span aria-hidden="true">{streak}</span>
        </span>
        <div className="row-main">
          <HabitName key={String(editing)} habit={habit} editing={editing} onDone={stopEditing} />
          <p className="t-caption habit-note">
            {atRisk && <Icon name="warning" size={13} />}
            {streakNote(streak, atRisk)}
            {best >= MIN_RECORD && <span className="habit-best">{streak >= best ? ' · Best yet' : ` · Best ${best}`}</span>}
          </p>
        </div>
        {!editing && (
          <span className="row-actions habit-actions">
            <button
              ref={editButton}
              type="button"
              className="icon-btn subtle neutral pressable"
              aria-label={`Rename "${habit.name}"`}
              onClick={() => setEditing(true)}
            >
              <Icon name="pencil" size={15} />
            </button>
            <button
              type="button"
              className="icon-btn subtle pressable"
              aria-label={`Delete "${habit.name}"`}
              onClick={() => onDelete(habit)}
            >
              <Icon name="trash" size={15} />
            </button>
          </span>
        )}
      </div>
      <div className="habit-days">
        {days.map((d) => {
          const done = habit.doneDates.includes(d)
          const isToday = d === today
          return (
            <button
              key={d}
              type="button"
              className="habit-day pressable"
              data-done={done}
              data-today={isToday}
              aria-pressed={done}
              aria-label={`${habit.name}, ${isToday ? 'today' : shortWeekday(d)}: ${done ? 'done' : 'not done'}`}
              onClick={() => dispatch({ type: 'habit/toggle', id: habit.id, date: d })}
            >
              <span aria-hidden="true">{shortWeekday(d).charAt(0)}</span>
            </button>
          )
        })}
      </div>
    </motion.li>
  )
}

/** Things to do every day, each with its streak, plus a streak of days where everything got done. */
export function HabitsTile({ today }: { today: string }) {
  const { state, dispatch } = useStore()
  const [name, setName] = useState('')
  const [deleted, setDeleted] = useState<Deleted | null>(null)
  const undoButton = useRef<HTMLButtonElement>(null)
  const newInput = useRef<HTMLInputElement>(null)
  const days = lastNDays(today, WINDOW_DAYS)

  // The offer to undo lapses after a few seconds; keyboard focus moves on to the add field
  useEffect(() => {
    if (!deleted) return
    undoButton.current?.focus()
    const timer = setTimeout(() => {
      if (document.activeElement === undoButton.current) newInput.current?.focus()
      setDeleted(null)
    }, UNDO_MS)
    return () => clearTimeout(timer)
  }, [deleted])

  const deleteHabit = (habit: Habit) => {
    setDeleted({ habit, index: state.habits.findIndex((h) => h.id === habit.id) })
    dispatch({ type: 'habit/remove', id: habit.id })
  }
  const undo = () => {
    if (!deleted) return
    dispatch({ type: 'habit/restore', habit: deleted.habit, index: deleted.index })
    setDeleted(null)
    newInput.current?.focus()
  }
  const perfect = perfectDayStreak(state.habits, today)

  const addHabit = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    dispatch({ type: 'habit/add', habit: { id: makeId(), name: trimmed.slice(0, MAX_HABIT_NAME), doneDates: [] } })
    setName('')
  }

  const caption =
    state.habits.length === 0
      ? 'Add something you want to do every day — like reading or the gym — and build a streak'
      : perfect > 0
        ? `${perfect} perfect ${perfect === 1 ? 'day' : 'days'} in a row — everything done`
        : "Tap today's square when it's done"

  return (
    <Card area="habits" icon="flame" title="Daily tasks" caption={caption}>
      {state.habits.length > 0 && (
        <ul className="list habits">
          <AnimatePresence initial={false} mode="popLayout">
            {state.habits.map((h) => (
              <DailyTaskRow key={h.id} habit={h} days={days} today={today} onDelete={deleteHabit} />
            ))}
          </AnimatePresence>
        </ul>
      )}
      <div role="status" className="habit-undo-slot">
        {deleted && (
          <div className="habit-undo">
            <span>Deleted "{deleted.habit.name}"</span>
            <button ref={undoButton} type="button" className="btn btn-ghost btn-compact pressable" onClick={undo}>
              Undo
            </button>
          </div>
        )}
      </div>
      <motion.form layout="position" transition={SETTLE} className="habit-add" onSubmit={addHabit}>
        <label className="sr-only" htmlFor="new-habit">
          New daily task
        </label>
        <input
          ref={newInput}
          id="new-habit"
          className="input"
          placeholder="New daily task…"
          value={name}
          maxLength={MAX_HABIT_NAME}
          onChange={(e) => setName(e.target.value)}
        />
        <button type="submit" className="icon-btn pressable" aria-label="Add daily task" disabled={!name.trim()}>
          <Icon name="plus" size={16} />
        </button>
      </motion.form>
    </Card>
  )
}

export function SleepTile({ today }: { today: string }) {
  const { state } = useStore()
  const edit = useEdit()
  const series = sleepSeries(state.logs, today, SLEEP_WINDOW_DAYS)
  const avg = average(series.map((p) => p.hours))
  return (
    <Card
      area="sleep"
      icon="moon"
      title="Sleep"
      caption={avg === null ? 'Log a night to start' : `Averaging ${avg.toFixed(1)}h over ${SLEEP_WINDOW_DAYS} nights`}
      action={
        <button type="button" className="icon-btn subtle neutral pressable" aria-label="Edit sleep" onClick={() => edit({ kind: 'sleep' })}>
          <Icon name="pencil" size={15} />
        </button>
      }
    >
      <SleepChart series={series} goalHours={state.settings.sleepGoalHours} today={today} />
    </Card>
  )
}
