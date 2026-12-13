import { useLayoutEffect, useState } from 'react'
import type { Box } from './tourLayout'
import { findTarget, type TourStep } from './tourSteps'

export interface Measured {
  /** The target's box in window coordinates, or null when the step shows centred. */
  readonly box: Box | null
  readonly viewport: { readonly width: number; readonly height: number }
}

const viewportNow = () => ({ width: window.innerWidth, height: window.innerHeight })

function measure(step: TourStep): Measured {
  const el = findTarget(step)
  if (!el) return { box: null, viewport: viewportNow() }
  const { top, left, width, height } = el.getBoundingClientRect()
  return { box: { top, left, width, height }, viewport: viewportNow() }
}

/**
 * Finds the step's target, brings it on screen and keeps its box current while
 * the window scrolls or resizes (one measurement per frame at most).
 */
export function useStepTarget(step: TourStep): Measured {
  const [measured, setMeasured] = useState<Measured>(() => ({ box: null, viewport: viewportNow() }))

  useLayoutEffect(() => {
    const el = findTarget(step)
    if (el && typeof el.scrollIntoView === 'function') el.scrollIntoView({ block: 'nearest' })
    setMeasured(measure(step))

    let frame = 0
    const update = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => setMeasured(measure(step)))
    }
    window.addEventListener('resize', update)
    window.addEventListener('scroll', update, true)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', update)
      window.removeEventListener('scroll', update, true)
    }
  }, [step])

  return measured
}
