import { SETTINGS_SECTIONS, type SettingsSectionId } from '../../app/route'
import type { IconName } from '../../components/ui/Icon'
import { formatShortDate, toISODate } from '../../domain/time'
import type { AppState } from '../../domain/types'
import type { ThemeStyle } from '../../theme/theme'
import { STYLE_OPTIONS } from '../settings/StylePicker'
import { focusOf, studies } from '../../domain/focus'
import { navModel, type NavModel, type SectionId } from '../nav/sections'

export type SearchTarget =
  | { readonly kind: 'section'; readonly id: SectionId }
  | { readonly kind: 'settings'; readonly section: SettingsSectionId }
  | { readonly kind: 'add' }
  | { readonly kind: 'theme' }
  | { readonly kind: 'style'; readonly style: ThemeStyle }
  | { readonly kind: 'tour' }

export interface SearchItem {
  readonly id: string
  readonly label: string
  /** A short second line: where it lives, or when it's due. */
  readonly hint: string
  /** Extra words it should be found by, never shown. */
  readonly keywords: string
  readonly icon: IconName
  readonly target: SearchTarget
}

export const MAX_RESULTS = 8
const MAX_EVENTS = 20

const sectionItems = ({ groups, sections }: NavModel): SearchItem[] =>
  sections.map((s) => ({
    id: `section:${s.id}`,
    label: s.label,
    hint: `Dashboard · ${groups.find((g) => g.id === s.group)?.label ?? ''}`,
    keywords: 'go to jump section',
    icon: s.icon,
    target: { kind: 'section', id: s.id },
  }))

const settingsItems = (): SearchItem[] => [
  {
    id: 'settings',
    label: 'Settings',
    hint: 'Account, preferences and data',
    keywords: 'preferences options',
    icon: 'gear',
    target: { kind: 'settings', section: 'account' },
  },
  ...SETTINGS_SECTIONS.map((s): SearchItem => ({
    id: `settings:${s.id}`,
    label: s.label,
    hint: 'Settings',
    keywords:
      s.id === 'account' ? 'sign in profile google microsoft work school email' : s.id === 'data' ? 'backup export import restore' : '',
    icon: 'gear',
    target: { kind: 'settings', section: s.id },
  })),
]

const actionItems = (theme: 'light' | 'dark'): SearchItem[] => [
  {
    id: 'add',
    label: 'Add something',
    hint: 'Task, class, expense or event',
    keywords: 'new create',
    icon: 'plus',
    target: { kind: 'add' },
  },
  {
    id: 'theme',
    label: theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode',
    hint: 'Appearance',
    keywords: 'theme dark light',
    icon: theme === 'dark' ? 'sun' : 'moon',
    target: { kind: 'theme' },
  },
  {
    id: 'action:tour',
    label: 'Take the guided tour',
    hint: 'Help · a one-minute look around',
    icon: 'pin',
    keywords: 'onboarding guide help tutorial walkthrough',
    target: { kind: 'tour' },
  },
  ...STYLE_OPTIONS.map((o): SearchItem => ({
    id: `style:${o.id}`,
    label: `${o.name} style`,
    hint: `Appearance · ${o.detail}`,
    keywords: 'theme look palette',
    icon: 'sun',
    target: { kind: 'style', style: o.id },
  })),
]

function dataItems(state: AppState, now: Date): SearchItem[] {
  const today = toISODate(now)
  const tasks = state.tasks
    .filter((t) => !t.done)
    .map((t): SearchItem => ({
      id: `task:${t.id}`,
      label: t.title,
      hint: `${t.kind} · due ${formatShortDate(t.due.slice(0, 10))}`,
      keywords: t.kind,
      icon: 'check',
      target: { kind: 'section', id: 'assignments' },
    }))
  const courses = (studies(focusOf(state.settings)) ? state.courses : []).map((c): SearchItem => ({
    id: `course:${c.id}`,
    label: `${c.code} ${c.name}`,
    hint: 'Course · grades',
    keywords: 'class course',
    icon: 'book',
    target: { kind: 'section', id: 'grades' },
  }))
  const events = state.events
    .filter((e) => e.date >= today)
    .slice(0, MAX_EVENTS)
    .map((e): SearchItem => ({
      id: `event:${e.id}`,
      label: e.title,
      hint: `Event · ${formatShortDate(e.date)} ${e.start}`,
      keywords: e.location,
      icon: 'calendar',
      target: { kind: 'section', id: 'schedule' },
    }))
  return [...tasks, ...courses, ...events]
}

export function buildSearchItems(state: AppState, now: Date, theme: 'light' | 'dark'): SearchItem[] {
  return [...sectionItems(navModel(focusOf(state.settings))), ...actionItems(theme), ...settingsItems(), ...dataItems(state, now)]
}

const SCORE = { exact: 100, prefix: 80, wordPrefix: 60, contains: 40, hint: 20, allWords: 10 } as const

export function scoreItem(item: SearchItem, query: string): number {
  const label = item.label.toLowerCase()
  if (label === query) return SCORE.exact
  if (label.startsWith(query)) return SCORE.prefix
  if (label.split(/\s+/).some((w) => w.startsWith(query))) return SCORE.wordPrefix
  if (label.includes(query)) return SCORE.contains
  const everything = `${label} ${item.hint} ${item.keywords}`.toLowerCase()
  if (everything.includes(query)) return SCORE.hint
  const words = query.split(/\s+/).filter(Boolean)
  return words.length > 1 && words.every((w) => everything.includes(w)) ? SCORE.allWords : 0
}

/** Best matches first; ties keep the catalogue's order. An empty query suggests where to go. */
export function rankItems(items: readonly SearchItem[], rawQuery: string): SearchItem[] {
  const query = rawQuery.trim().toLowerCase()
  if (!query) return items.filter((i) => i.target.kind === 'section' || i.id === 'add').slice(0, MAX_RESULTS)
  return items
    .map((item, index) => ({ item, index, score: scoreItem(item, query) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, MAX_RESULTS)
    .map((r) => r.item)
}
