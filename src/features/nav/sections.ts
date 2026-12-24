import { studies, TASKS_LABEL, WORK_GROUP_LABEL, type Focus } from '../../domain/focus'
import type { IconName } from '../../components/ui/Icon'
import type { TileArea } from '../board/areas'

/**
 * The sections of the board's pages, in reading order. Each group is a page, and each
 * section owns one or more tiles: search lands on the first.
 */

export type SectionId =
  'today' | 'outlook' | 'timetable' | 'schedule' | 'assignments' | 'budget' | 'spending' | 'checkin' | 'sleep' | 'daily'

export type GroupId = 'today' | 'study' | 'money' | 'wellbeing'

export interface NavSection {
  readonly id: SectionId
  readonly label: string
  readonly icon: IconName
  readonly group: GroupId
  /** Tiles that belong to this section; the first is the jump target. */
  readonly areas: readonly [TileArea, ...TileArea[]]
}

export interface NavGroup {
  readonly id: GroupId
  readonly label: string
  readonly icon: IconName
}

export const NAV_GROUPS: readonly NavGroup[] = [
  { id: 'today', label: 'Today', icon: 'home' },
  { id: 'study', label: 'Study', icon: 'book' },
  { id: 'money', label: 'Money', icon: 'wallet' },
  { id: 'wellbeing', label: 'Wellbeing', icon: 'heart' },
]

export const NAV_SECTIONS: readonly NavSection[] = [
  { id: 'today', label: 'Today', icon: 'home', group: 'today', areas: ['brief', 'next', 'due'] },
  { id: 'outlook', label: 'Outlook', icon: 'mail', group: 'today', areas: ['mail'] },
  { id: 'schedule', label: 'Schedule', icon: 'clock', group: 'study', areas: ['sched'] },
  { id: 'assignments', label: 'Assignments', icon: 'check', group: 'study', areas: ['tasks'] },
  { id: 'timetable', label: 'Timetable', icon: 'calendar', group: 'study', areas: ['week'] },
  { id: 'budget', label: 'Budget', icon: 'wallet', group: 'money', areas: ['budget'] },
  { id: 'spending', label: 'Spending', icon: 'receipt', group: 'money', areas: ['spend', 'recent'] },
  { id: 'checkin', label: 'Check-in', icon: 'heart', group: 'wellbeing', areas: ['checkin'] },
  { id: 'daily', label: 'Daily tasks', icon: 'flame', group: 'wellbeing', areas: ['habits'] },
  { id: 'sleep', label: 'Sleep', icon: 'moon', group: 'wellbeing', areas: ['sleep'] },
]

const FIRST_SECTION = NAV_SECTIONS[0]

export const sectionOfArea = (area: TileArea): NavSection | undefined => NAV_SECTIONS.find((s) => s.areas.includes(area))

/** The number a tile wears: its group's, "01" … "04". */
export function groupNumberOf(area: TileArea): string | null {
  const section = sectionOfArea(area)
  return section ? String(NAV_GROUPS.findIndex((g) => g.id === section.group) + 1).padStart(2, '0') : null
}

export const sectionById = (id: SectionId): NavSection => NAV_SECTIONS.find((s) => s.id === id) ?? FIRST_SECTION

/** The first section of a group: where its page starts. */
export const firstSectionOf = (group: GroupId): NavSection => NAV_SECTIONS.find((s) => s.group === group) ?? FIRST_SECTION

export interface NavModel {
  readonly groups: readonly NavGroup[]
  readonly sections: readonly NavSection[]
}

/** The nav as this person sees it: the work group named for them. */
export function navModel(focus: Focus): NavModel {
  return {
    groups: NAV_GROUPS.map((g) =>
      g.id === 'study' ? { ...g, label: WORK_GROUP_LABEL[focus], icon: studies(focus) ? 'book' : 'check' } : g,
    ),
    sections: NAV_SECTIONS.map((s) => (s.id === 'assignments' ? { ...s, label: TASKS_LABEL[focus] } : s)),
  }
}
