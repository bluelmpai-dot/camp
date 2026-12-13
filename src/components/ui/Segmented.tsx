import { motion } from 'motion/react'
import { useId } from 'react'

interface Props<T extends string> {
  readonly options: readonly T[]
  readonly value: T
  readonly onChange: (value: T) => void
  readonly label: string
}

const GLIDE = { type: 'spring', bounce: 0, duration: 0.32 } as const

/** A row of choices; one raised highlight glides to whichever is picked. */
export function Segmented<T extends string>({ options, value, onChange, label }: Props<T>) {
  const group = useId()
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map((option) => {
        const chosen = option === value
        return (
          <button key={option} type="button" className="pressable" aria-pressed={chosen} onClick={() => onChange(option)}>
            {chosen && <motion.span className="segmented-thumb" layoutId={`segmented-${group}`} transition={GLIDE} aria-hidden="true" />}
            <span className="segmented-label">{option}</span>
          </button>
        )
      })}
    </div>
  )
}
