import { useEffect, type RefObject } from 'react'

const FOCUSABLE = 'button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'

/**
 * While the guide is up, the page behind it is inert (no clicks, no focus, hidden
 * from screen readers), and focus returns to where it was when the guide closes.
 */
export function useInertBackground(layer: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const own = layer.current
    const returnTo = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const others = [...document.body.children].filter((el) => el !== own && !el.hasAttribute('inert'))
    others.forEach((el) => el.setAttribute('inert', ''))
    return () => {
      others.forEach((el) => el.removeAttribute('inert'))
      returnTo?.focus()
    }
  }, [layer])
}

/** Keep Tab and Shift+Tab cycling inside the card. */
export function trapTab(event: KeyboardEvent | React.KeyboardEvent, container: HTMLElement): void {
  const items = [...container.querySelectorAll<HTMLElement>(FOCUSABLE)]
  if (items.length === 0) return
  const first = items[0]
  const last = items[items.length - 1]
  const active = document.activeElement
  if (event.shiftKey && (active === first || active === container)) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && active === last) {
    event.preventDefault()
    first.focus()
  }
}
