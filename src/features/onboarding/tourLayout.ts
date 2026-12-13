/** Where the guide's card and spotlight sit, worked out from the target's box. Pure, so it is tested without layout. */
/** centre: nothing to point at. dock: the target fills the window, so the card sits at the bottom edge. */
export type Placement = 'below' | 'above' | 'right' | 'left' | 'dock' | 'centre'

export interface Box {
  readonly top: number
  readonly left: number
  readonly width: number
  readonly height: number
}

/** Room a card needs beside its target before it is placed there instead of centred. */
export const CARD_ROOM = 220

/**
 * Put the card where it covers none of the target: under or over it when there is
 * room, else beside it, else docked at the bottom edge.
 */
export function placeCard(target: Box | null, viewport: { width: number; height: number }, cardWidth: number): Placement {
  if (!target) return 'centre'
  const below = viewport.height - (target.top + target.height)
  const above = target.top
  if (Math.max(below, above) >= CARD_ROOM) return below >= above ? 'below' : 'above'
  const right = viewport.width - (target.left + target.width)
  const left = target.left
  if (Math.max(right, left) >= cardWidth) return right >= left ? 'right' : 'left'
  return 'dock'
}

/** The spotlight hugs the target with a little air, clipped to the window. */
export function spotlightBox(target: Box, viewport: { width: number; height: number }, pad: number): Box {
  const top = Math.max(0, target.top - pad)
  const left = Math.max(0, target.left - pad)
  const bottom = Math.min(viewport.height, target.top + target.height + pad)
  const right = Math.min(viewport.width, target.left + target.width + pad)
  return { top, left, width: Math.max(0, right - left), height: Math.max(0, bottom - top) }
}
