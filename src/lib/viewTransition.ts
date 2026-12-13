import { flushSync } from 'react-dom'

/** page: moving between the board and Settings. theme: light, dark or a new style. */
export type TransitionKind = 'page' | 'theme'

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'

/**
 * Animates a screen-wide change with the browser's view transitions: it
 * snapshots the old screen, applies the change at once (flushSync, so the
 * new screen is ready in the same frame), then animates between the two.
 * <html data-transition> names the kind, so the CSS can pick its motion.
 * Browsers without view transitions, and people who ask for less motion,
 * simply get the change.
 */
export function runViewTransition(update: () => void, kind: TransitionKind): void {
  const reduceMotion = window.matchMedia?.(REDUCED_MOTION).matches ?? false
  if (reduceMotion || typeof document.startViewTransition !== 'function') {
    update()
    return
  }
  const root = document.documentElement
  root.dataset.transition = kind
  const transition = document.startViewTransition(() => flushSync(update))
  transition.ready.catch((error: unknown) => {
    // A newer transition replacing this one aborts it on purpose; anything else is worth knowing
    if (!(error instanceof DOMException && error.name === 'AbortError')) console.warn('[camp] Screen transition failed.', error)
  })
  void transition.finished.finally(() => {
    if (root.dataset.transition === kind) delete root.dataset.transition
  })
}
