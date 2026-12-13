import { AnimatePresence, motion, useDragControls, useReducedMotion, type PanInfo } from 'motion/react'
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Icon } from './Icon'

/** Apple's scroll-deceleration projection: where a flick would come to rest. */
const DECELERATION_RATE = 0.998
const project = (velocity: number) => ((velocity / 1000) * DECELERATION_RATE) / (1 - DECELERATION_RATE)

/** Dismiss when the projected resting point passes this share of the sheet height. */
const DISMISS_FRACTION = 0.35
const FALLBACK_SHEET_HEIGHT = 480
/** Wait for the sheet to mount before moving focus into it. */
const FOCUS_DELAY_MS = 50

/** Critically damped — no overshoot for a sheet that simply appears. */
const SHEET_SPRING = { type: 'spring', bounce: 0, duration: 0.42 } as const
const FADE = { duration: 0.2 } as const

interface Props {
  readonly open: boolean
  readonly onClose: () => void
  readonly title: string
  readonly children: ReactNode
}

function useSheetLifecycle(open: boolean, onClose: () => void, bodyRef: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    if (!open) return
    const previouslyFocused = document.activeElement as HTMLElement | null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    // Move focus into the sheet once it has mounted — but never steal it from
    // someone who has already started interacting with the sheet.
    const focusTimer = window.setTimeout(() => {
      const body = bodyRef.current
      if (!body || body.contains(document.activeElement)) return
      const target = body.querySelector<HTMLElement>('form input, form select') ?? body.querySelector<HTMLElement>('button')
      target?.focus()
    }, FOCUS_DELAY_MS)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)

    return () => {
      window.clearTimeout(focusTimer)
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previousOverflow
      previouslyFocused?.focus?.()
    }
  }, [open, onClose, bodyRef])
}

/**
 * Bottom sheet: enters and exits along the same path, can be grabbed by its
 * handle mid-flight, follows the finger 1:1, and is flicked away using
 * momentum projection rather than release position.
 */
export function Sheet({ open, onClose, title, children }: Props) {
  const reduceMotion = useReducedMotion()
  const dragControls = useDragControls()
  const sheetRef = useRef<HTMLDivElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  const titleId = useId()

  useSheetLifecycle(open, onClose, bodyRef)

  const handleDragEnd = (_: PointerEvent, info: PanInfo) => {
    const height = sheetRef.current?.offsetHeight ?? FALLBACK_SHEET_HEIGHT
    const projected = info.offset.y + project(info.velocity.y)
    if (projected > height * DISMISS_FRACTION) onClose()
  }

  const motionProps = reduceMotion
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: FADE }
    : { initial: { y: '100%' }, animate: { y: 0 }, exit: { y: '100%' }, transition: SHEET_SPRING }

  return (
    <AnimatePresence>
      {open && (
        <div className="sheet-layer" key="sheet-layer">
          <motion.div
            className="sheet-scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={FADE}
            onClick={onClose}
          />
          <motion.div
            ref={sheetRef}
            className="sheet"
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            {...motionProps}
            drag={reduceMotion ? false : 'y'}
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.05, bottom: 1 }}
            onDragEnd={handleDragEnd}
          >
            <div className="sheet-handle" onPointerDown={(e) => dragControls.start(e)}>
              <div className="sheet-grabber" />
              <div className="sheet-title">
                <h2 className="t-title" id={titleId}>
                  {title}
                </h2>
                <button type="button" className="icon-btn pressable" onClick={onClose} aria-label="Close">
                  <Icon name="close" size={16} />
                </button>
              </div>
            </div>
            <div className="sheet-body" ref={bodyRef}>
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
