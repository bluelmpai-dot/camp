import { useState } from 'react'
import { buildBriefing } from '../../domain/briefing'
import { focusOf, studies } from '../../domain/focus'
import { toISODate } from '../../domain/time'
import { useStore } from '../../state/StoreProvider'
import type { OpenAdd } from '../add/addKinds'
import { BudgetTile, RecentSpendTile, SpendTile } from '../money/MoneyTiles'
import { Briefing } from '../overview/Briefing'
import { DueTile, UpNextTile } from '../overview/OverviewTiles'
import { GradesCard } from '../study/GradesCard'
import { TaskList } from '../study/TaskList'
import { Agenda } from '../today/Agenda'
import { WeekTimetable } from '../today/WeekTimetable'
import { CheckIn } from '../wellbeing/CheckIn'
import { HabitsTile, SleepTile } from '../wellbeing/WellbeingTiles'
import { OutlookTile } from '../outlook/OutlookTile'
import { focusTile } from './areas'

interface Props {
  readonly now: Date
  readonly onAdd: OpenAdd
}

/**
 * One canvas, every tile sized by how much it matters right now:
 * the briefing leads, the glanceable answers sit beside it, and the
 * working tiles (schedule, tasks, grades, money, wellbeing) fill in below.
 * Placement lives in CSS grid-template-areas, so source order stays the
 * reading order for keyboards and screen readers.
 */
export function Board({ now, onAdd }: Props) {
  const { state } = useStore()
  const today = toISODate(now)
  const showGrades = studies(focusOf(state.settings))
  // Shared by the day schedule and the week timetable: picking a day in one shows it in the other.
  const [scheduleDate, setScheduleDate] = useState(today)
  const [timetableDate, setTimetableDate] = useState(today)
  const showDay = (date: string) => {
    setScheduleDate(date)
    focusTile('sched')
  }

  return (
    <div className="board" data-grades={showGrades ? undefined : 'hidden'}>
      <h2 className="sr-only">Your day at a glance</h2>
      <Briefing alerts={buildBriefing(state, now)} />
      <UpNextTile now={now} />
      <DueTile now={now} />
      <OutlookTile now={now} />
      <Agenda now={now} date={scheduleDate} onDateChange={setScheduleDate} onAdd={onAdd} />
      <WeekTimetable now={now} date={timetableDate} onDateChange={setTimetableDate} onPickDay={showDay} onAdd={onAdd} />
      <TaskList now={now} onAdd={onAdd} />
      {showGrades && <GradesCard onAdd={onAdd} />}
      <BudgetTile today={today} onAdd={onAdd} />
      <SpendTile today={today} />
      <RecentSpendTile />
      <CheckIn today={today} />
      <SleepTile today={today} />
      <HabitsTile today={today} />
    </div>
  )
}
