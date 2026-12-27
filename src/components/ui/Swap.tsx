import { AnimatePresence, motion } from 'motion/react'
import type { ReactNode } from 'react'
import { SWAP_MOTION } from '../../lib/motion'

interface Props {
  /** Names what is showing: when it changes, the old content fades out as the new settles in. */
  readonly id: string
  readonly className?: string
  readonly children: ReactNode
}

/** Content that is replaced in place. Its nearest box must be positioned, so the leaving copy can overlap. */
export function Swap({ id, className = 'swap', children }: Props) {
  return (
    <AnimatePresence initial={false} mode="popLayout">
      <motion.div key={id} className={className} {...SWAP_MOTION}>
        {children}
      </motion.div>
    </AnimatePresence>
  )
}
