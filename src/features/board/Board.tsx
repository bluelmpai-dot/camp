import { useState } from 'react'
import { buildBriefing } from '../../domain/briefing'
import { toISODate } from '../../domain/time'
import { useStore } from '../../state/StoreProvider'
import type { OpenAdd } from '../add/addKinds'
import { BudgetTile, RecentSpendTile, SpendTile } from '../money/MoneyTiles'
import { Briefing } from '../overview/Briefing'
import { DueTile, UpNextTile } from '../overview/OverviewTiles'
import { TaskList } from '../study/TaskList'
import { Agenda } from '../today/Agenda'
import { WeekTimetable } from '../today/WeekTimetable'
import { CheckIn } from '../wellbeing/CheckIn'
import { HabitsTile, SleepTile } from '../wellbeing/WellbeingTiles'
import { OutlookTile } from '../outlook/OutlookTile'
import type { GroupId } from '../nav/sections'
import { focusTile, type OpenTile } from './areas'

interface Props {
  readonly page: GroupId
  readonly now: Date
  readonly onAdd: OpenAdd
  readonly onOpen: OpenTile
}

/**
 * One page's canvas, every tile sized by how much it matters right now.
 * Placement lives in CSS grid-template-areas, so source order stays the
 * reading order for keyboards and screen readers.
 */
export function Board({ page, now, onAdd, onOpen }: Props) {
  return (
    <div className="board" data-page={page}>
      {page === 'today' && <TodayTiles now={now} onOpen={onOpen} />}
      {page === 'study' && <StudyTiles now={now} onAdd={onAdd} />}
      {page === 'money' && <MoneyPageTiles today={toISODate(now)} onAdd={onAdd} />}
      {page === 'wellbeing' && <WellbeingPageTiles today={toISODate(now)} />}
    </div>
  )
}

function TodayTiles({ now, onOpen }: Pick<Props, 'now' | 'onOpen'>) {
  const { state } = useStore()
  return (
    <>
      <UpNextTile now={now} onOpen={onOpen} />
      <Briefing alerts={buildBriefing(state, now)} onOpen={onOpen} />
      <DueTile now={now} onOpen={onOpen} />
      <OutlookTile now={now} />
    </>
  )
}

function StudyTiles({ now, onAdd }: Pick<Props, 'now' | 'onAdd'>) {
  const today = toISODate(now)
  // Shared by the day schedule and the week timetable: picking a day in one shows it in the other.
  const [scheduleDate, setScheduleDate] = useState(today)
  const [timetableDate, setTimetableDate] = useState(today)
  const showDay = (date: string) => {
    setScheduleDate(date)
    focusTile('sched')
  }
  return (
    <>
      <Agenda now={now} date={scheduleDate} onDateChange={setScheduleDate} onAdd={onAdd} />
      <TaskList now={now} onAdd={onAdd} />
      <WeekTimetable now={now} date={timetableDate} onDateChange={setTimetableDate} onPickDay={showDay} onAdd={onAdd} />
    </>
  )
}

function MoneyPageTiles({ today, onAdd }: { readonly today: string; readonly onAdd: OpenAdd }) {
  return (
    <>
      <BudgetTile today={today} onAdd={onAdd} />
      <SpendTile today={today} />
      <RecentSpendTile />
    </>
  )
}

function WellbeingPageTiles({ today }: { readonly today: string }) {
  return (
    <>
      <CheckIn today={today} />
      <HabitsTile today={today} />
      <SleepTile today={today} />
    </>
  )
}
