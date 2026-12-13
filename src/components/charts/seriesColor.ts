export const SERIES_SLOTS = 8

/** CSS color for a categorical slot. Slots are assigned in fixed order and never cycled. */
export function seriesColor(slot: number | null): string {
  if (slot === null || slot < 0 || slot >= SERIES_SLOTS) return 'var(--ink-3)'
  return `var(--series-${slot + 1})`
}
