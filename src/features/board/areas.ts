import type { Topic } from '../../domain/types'

/** Named grid areas of the bento board. Each tile claims exactly one. */
export type TileArea =
  'brief' | 'next' | 'due' | 'mail' | 'budget' | 'sched' | 'week' | 'tasks' | 'spend' | 'recent' | 'sleep' | 'checkin' | 'habits'

const TOPIC_AREA: Record<Topic, TileArea> = {
  overview: 'brief',
  tasks: 'tasks',
  exams: 'tasks',
  budget: 'budget',
  sleep: 'sleep',
  habits: 'habits',
}

/** Opens the page a tile lives on and lands on it. */
export type OpenTile = (area: TileArea) => void

export const areaForTopic = (topic: Topic): TileArea => TOPIC_AREA[topic]

const FLASH_MS = 900

/**
 * Bring a tile into view, move keyboard focus to it, and briefly ring it so the
 * eye lands in the right place. Reduced motion: jump and focus, no ring.
 */
export function focusTile(area: TileArea, { block = 'center' }: { block?: ScrollLogicalPosition } = {}): void {
  const tile = document.querySelector<HTMLElement>(`[data-area="${area}"]`)
  if (!tile) return
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

  tile.scrollIntoView?.({ behavior: reduce ? 'auto' : 'smooth', block })
  tile.focus({ preventScroll: true })
  if (reduce || typeof tile.animate !== 'function') return
  tile.animate(
    [{ boxShadow: '0 0 0 0 var(--accent)' }, { boxShadow: '0 0 0 4px var(--accent)', offset: 0.25 }, { boxShadow: '0 0 0 0 transparent' }],
    { duration: FLASH_MS, easing: 'ease-out' },
  )
}
