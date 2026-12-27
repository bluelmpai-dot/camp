import { motion, useReducedMotion } from 'motion/react'
import { SETTLE } from '../../lib/motion'

const INSTANT = { duration: 0 } as const

/** The highlight behind the open page or section; glides to the new one and settles without bounce. */
export function Pill({ id, className }: { readonly id: string; readonly className: string }) {
  const reduce = useReducedMotion()
  return <motion.span layoutId={id} className={className} aria-hidden="true" transition={reduce ? INSTANT : SETTLE} />
}
