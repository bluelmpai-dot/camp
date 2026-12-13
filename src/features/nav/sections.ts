import { studies, TASKS_LABEL, WORK_GROUP_LABEL, type Focus } from '../../domain/focus'
import type { IconName } from '../../components/ui/Icon'
import type { TileArea } from '../board/areas'

/**
 * The board's sections, in reading order. Each section owns one or more tiles;
 * the nav jumps to the first and highlights the section while any of them is
 * under the reading line.
 */

export type SectionId =
  'today' | 'outlook' | 'timetable' | 'schedule' | 'assignments' | 'grades' | 'budget' | 'spending' | 'checkin' | 'sleep' | 'daily'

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
  { id: 'timetable', label: 'Timetable', icon: 'calendar', group: 'study', areas: ['week'] },
  { id: 'schedule', label: 'Schedule', icon: 'clock', group: 'study', areas: ['sched'] },
  { id: 'assignments', label: 'Assignments', icon: 'check', group: 'study', areas: ['tasks'] },
  { id: 'grades', label: 'Grades', icon: 'chart', group: 'study', areas: ['grades'] },
  { id: 'budget', label: 'Budget', icon: 'wallet', group: 'money', areas: ['budget'] },
  { id: 'spending', label: 'Spending', icon: 'receipt', group: 'money', areas: ['spend', 'recent'] },
  { id: 'checkin', label: 'Check-in', icon: 'heart', group: 'wellbeing', areas: ['checkin'] },
  { id: 'sleep', label: 'Sleep', icon: 'moon', group: 'wellbeing', areas: ['sleep'] },
  { id: 'daily', label: 'Daily tasks', icon: 'flame', group: 'wellbeing', areas: ['habits'] },
]

const FIRST_SECTION = NAV_SECTIONS[0]

export const sectionOfArea = (area: TileArea): NavSection | undefined => NAV_SECTIONS.find((s) => s.areas.includes(area))

/** A group's number as printed on the sheet and in the nav: "01" … "04". */
export const groupNumber = (group: GroupId): string => String(NAV_GROUPS.findIndex((g) => g.id === group) + 1).padStart(2, '0')

/** The number a tile wears: its group's. */
export function groupNumberOf(area: TileArea): string | null {
  const section = sectionOfArea(area)
  return section ? groupNumber(section.group) : null
}

export const sectionById = (id: SectionId): NavSection => NAV_SECTIONS.find((s) => s.id === id) ?? FIRST_SECTION

export function groupOf(id: SectionId): NavGroup {
  const group = sectionById(id).group
  return NAV_GROUPS.find((g) => g.id === group) ?? NAV_GROUPS[0]
}

/** The first section of a group: where its tab jumps to. */
export const firstSectionOf = (group: GroupId): NavSection => NAV_SECTIONS.find((s) => s.group === group) ?? FIRST_SECTION

export interface NavModel {
  readonly groups: readonly NavGroup[]
  readonly sections: readonly NavSection[]
}

/** The nav as this person sees it: the work group named for them, grades only for people who study. */
export function navModel(focus: Focus): NavModel {
  return {
    groups: NAV_GROUPS.map((g) =>
      g.id === 'study' ? { ...g, label: WORK_GROUP_LABEL[focus], icon: studies(focus) ? 'book' : 'check' } : g,
    ),
    sections: NAV_SECTIONS.filter((s) => s.id !== 'grades' || studies(focus)).map((s) =>
      s.id === 'assignments' ? { ...s, label: TASKS_LABEL[focus] } : s,
    ),
  }
}

export interface TileBox {
  readonly area: TileArea
  readonly top: number
  readonly bottom: number
}

export interface Viewport {
  /** Height of the sticky header covering the top of the window. */
  readonly top: number
  readonly height: number
  /** Pixels left to scroll before the page bottom. */
  readonly remaining: number
}

/** Share of the visible area above the reading line while there's room to scroll. */
const READ_AT = 0.3

/**
 * Where on screen "the section you're reading" is decided. It sits 30% down the
 * visible area, then slides to the bottom over the last stretch of scrolling, so
 * the short tiles at the end of the page still get their turn.
 */
export function readingLine({ top, height, remaining }: Viewport): number {
  const span = Math.max(0, height - top)
  const push = Math.max(0, span * (1 - READ_AT) - Math.max(0, remaining))
  return Math.min(top + span * READ_AT + push, height - 1)
}

const navOrder = (box: TileBox) => NAV_SECTIONS.findIndex((s) => s.areas.includes(box.area))

/**
 * Which section the reader is on: the tile crossing the reading line (y), or the
 * closest tile above it when the line falls in a gap. Side-by-side tiles resolve
 * to whichever comes first in the nav.
 */
export function activeSectionAt(tiles: readonly TileBox[], y: number): SectionId {
  const crossing = tiles.filter((t) => t.top <= y && t.bottom >= y)
  if (crossing.length > 0) return sectionOfArea([...crossing].sort((a, b) => navOrder(a) - navOrder(b))[0].area)?.id ?? FIRST_SECTION.id
  const above = tiles.filter((t) => t.bottom < y).sort((a, b) => b.bottom - a.bottom || navOrder(a) - navOrder(b))
  return above.length > 0 ? (sectionOfArea(above[0].area)?.id ?? FIRST_SECTION.id) : FIRST_SECTION.id
}
