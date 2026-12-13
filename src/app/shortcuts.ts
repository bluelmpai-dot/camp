import { useEffect } from 'react'

export interface Shortcut {
  readonly keys: readonly string[]
  readonly action: string
}

/** The keyboard map, shown in Settings and the search footer. Mod is ⌘ on a Mac, Ctrl elsewhere. */
export const SHORTCUTS: readonly Shortcut[] = [
  { keys: ['Mod', 'K'], action: 'Search CAMP' },
  { keys: ['/'], action: 'Search CAMP' },
  { keys: ['N'], action: 'Add a task, class, expense or event' },
  { keys: ['↑', '↓'], action: 'Move through search results' },
  { keys: ['Enter'], action: 'Open the selected result' },
  { keys: ['Esc'], action: 'Close search or a sheet' },
]

export const isMac = () => typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)

export const keyLabel = (key: string) => (key === 'Mod' ? (isMac() ? '⌘' : 'Ctrl') : key)

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
}

const dialogOpen = () => document.querySelector('[role="dialog"]') !== null

interface Handlers {
  readonly onSearch: () => void
  readonly onAdd: () => void
}

/** App-wide keys. Single letters only fire when nothing is being typed and no dialog is open. */
export function useShortcuts({ onSearch, onAdd }: Handlers) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        onSearch()
        return
      }
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target) || dialogOpen()) return
      if (e.key === '/') {
        e.preventDefault()
        onSearch()
      } else if (e.key.toLowerCase() === 'n') {
        e.preventDefault()
        onAdd()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onSearch, onAdd])
}
