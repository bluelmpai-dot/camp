/**
 * Shared motion for CAMP: critically damped springs (no bounce) for anything
 * that moves, short fades for anything that leaves. Motion's MotionConfig
 * turns the movement off for people who ask for reduced motion.
 * Never put these on an element whose CSS also transitions transform or
 * opacity (.pressable does): the two fight and the element stutters.
 */
export const SETTLE = { type: 'spring', bounce: 0, duration: 0.42 } as const
const LEAVE = { duration: 0.18, ease: 'easeOut' } as const

/** A list row: drops in a few pixels when added, fades out when removed, and the rows below close the gap. */
export const ROW_MOTION = {
  layout: 'position',
  initial: { opacity: 0, y: -6 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, transition: LEAVE },
  transition: SETTLE,
} as const

/** A floating panel or note: rises a little into place, sinks a little away. */
export const FLOAT_MOTION = {
  initial: { opacity: 0, y: 8, scale: 0.985 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: 6, scale: 0.985, transition: LEAVE },
  transition: SETTLE,
} as const

/** Content replaced in place: the old fades while the new settles over it. */
export const SWAP_MOTION = {
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, transition: LEAVE },
  transition: SETTLE,
} as const

export const FADE_MOTION = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0, transition: LEAVE },
  transition: { duration: 0.18 },
} as const
