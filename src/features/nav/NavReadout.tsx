import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'
import type { NavSection, SectionId } from './sections'

interface Props {
  readonly active: SectionId
  /** The sections this person sees, in order. */
  readonly sections: readonly NavSection[]
}

const ROLL = { type: 'spring', bounce: 0, duration: 0.4 } as const
const INSTANT = { duration: 0 } as const

const pad = (n: number) => String(n).padStart(2, '0')

/** Going down the page rolls the digits up; going back rolls them down. */
const rollVariants = {
  enter: (dir: number) => ({ y: `${dir * 100}%`, opacity: 0 }),
  rest: { y: '0%', opacity: 1 },
  leave: (dir: number) => ({ y: `${dir * -100}%`, opacity: 0 }),
}

function useDirection(index: number): number {
  const [seen, setSeen] = useState({ index, dir: 1 })
  if (seen.index !== index) {
    const next = { index, dir: index > seen.index ? 1 : -1 }
    setSeen(next)
    return next.dir
  }
  return seen.dir
}

/**
 * Where you are on the board: a rolling "05/10" and one tick per section.
 * Decorative only (aria-current on the nav item already says which section is
 * current), so it is hidden from assistive tech.
 */
export function NavReadout({ active, sections }: Props) {
  const index = Math.max(
    0,
    sections.findIndex((s) => s.id === active),
  )
  const dir = useDirection(index)
  const reduce = useReducedMotion()

  return (
    <div className="side-nav-readout" aria-hidden="true">
      <div className="side-nav-readout-row">
        <span className="side-nav-readout-label">Section</span>
        <span className="side-nav-count">
          <span className="side-nav-roll">
            <AnimatePresence mode="popLayout" initial={false} custom={dir}>
              <motion.span
                key={index}
                custom={dir}
                variants={rollVariants}
                initial="enter"
                animate="rest"
                exit="leave"
                transition={reduce ? INSTANT : ROLL}
              >
                {pad(index + 1)}
              </motion.span>
            </AnimatePresence>
          </span>
          <span className="side-nav-total">/{pad(sections.length)}</span>
        </span>
      </div>
      <div className="side-nav-ticks">
        {sections.map((s, i) => (
          <span key={s.id} className="side-nav-tick" data-state={i < index ? 'past' : i === index ? 'current' : 'next'} />
        ))}
      </div>
    </div>
  )
}
