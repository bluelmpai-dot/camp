/**
 * The first-run guide: one stop per part of CAMP, shown one at a time.
 * Each stop names where it points as a list of selectors; the first one that is
 * on screen wins, so the same step finds the side nav on a laptop and the tab bar
 * on a phone. A stop with no target (or none visible) shows its card centred.
 */
import { keyLabel } from '../../app/shortcuts'

export interface TourStep {
  readonly id: string
  readonly title: string
  readonly body: string
  readonly targets: readonly string[]
}

export const TOUR_STEPS: readonly TourStep[] = [
  {
    id: 'welcome',
    title: 'Welcome to CAMP',
    body: 'One board for your day: plans, deadlines, money and rest. Here is a one-minute look around. First, what will you use it for?',
    targets: [],
  },
  {
    id: 'briefing',
    title: 'Start with the briefing',
    body: 'The most urgent things come first: overdue work, money running low, a streak about to break. Pick one to jump straight to it.',
    targets: ['[data-area="brief"]'],
  },
  {
    id: 'nav',
    title: 'Find your way',
    body: 'Every part of your board has a place here, grouped by what it is for. Pick one to jump straight to it.',
    targets: ['.side-nav', '.tab-bar'],
  },
  {
    id: 'add',
    title: 'Add anything',
    body: 'Tasks, events and expenses all start here. Press N from anywhere to add without reaching for the mouse.',
    targets: ['.header-actions .btn-primary'],
  },
  {
    id: 'search',
    title: 'Search everything',
    body: `Find a task, a section or a setting by typing a few letters. Press ${keyLabel('Mod')} K or / to open it.`,
    targets: ['.search-trigger'],
  },
  {
    id: 'settings',
    title: 'Make it yours',
    body: 'Sign in, pick a style, connect your calendar and back up your board here. You can replay this guide from Settings → About.',
    targets: ['.profile-foot', '.header-actions [aria-label="Settings"]'],
  },
]

const isVisible = (el: Element): boolean => {
  const { width, height } = el.getBoundingClientRect()
  return width > 0 && height > 0
}

/** The element a step points at, or null when it should show centred. */
export function findTarget(step: TourStep, root: ParentNode = document): HTMLElement | null {
  for (const selector of step.targets) {
    const el = root.querySelector<HTMLElement>(selector)
    if (el && isVisible(el)) return el
  }
  return null
}
