import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { motion } from 'motion/react'
import { Icon } from '../../components/ui/Icon'
import { FADE_MOTION, SETTLE } from '../../lib/motion'
import { rankItems, type SearchItem } from './searchItems'

interface Props {
  readonly items: readonly SearchItem[]
  /** Escape, a click outside, or Mod+K again: put focus back where it was. */
  readonly onDismiss: () => void
  readonly onRun: (item: SearchItem) => void
}

const wrap = (i: number, n: number) => (n === 0 ? 0 : (i + n) % n)

function useModalSurface(onDismiss: () => void) {
  const inputRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    inputRef.current?.focus()
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [])
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onDismiss])
  return inputRef
}

function Result({
  item,
  id,
  selected,
  onPoint,
  onPick,
}: {
  item: SearchItem
  id: string
  selected: boolean
  onPoint: () => void
  onPick: () => void
}) {
  return (
    <li id={id} role="option" aria-selected={selected} className="search-option" onMouseMove={onPoint} onClick={onPick}>
      <Icon name={item.icon} size={16} />
      <span className="row-main">
        <span className="t-body search-option-label">{item.label}</span>
        <span className="t-caption">{item.hint}</span>
      </span>
      <Icon name="arrowRight" size={15} className="search-option-go" />
    </li>
  )
}

/**
 * The command bar: one field that finds any section, setting, task, course or
 * event and jumps to it. Arrow keys move, Enter opens, Escape closes.
 */
/** Drops in from where the search field sits, never from the middle of the screen. */
const PANEL_MOTION = {
  initial: { opacity: 0, y: -6, scale: 0.985 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: -4, scale: 0.99, transition: { duration: 0.12 } },
  transition: SETTLE,
} as const

export function CommandSearch({ items, onDismiss, onRun }: Props) {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useModalSurface(onDismiss)
  const listId = useId()
  const results = useMemo(() => rankItems(items, query), [items, query])
  const optionId = (i: number) => `${listId}-${i}`
  const current = results[active]

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => wrap(i + (e.key === 'ArrowDown' ? 1 : -1), results.length))
    } else if (e.key === 'Enter' && current) {
      e.preventDefault()
      onRun(current)
    }
  }

  return (
    <motion.div {...FADE_MOTION} className="search-layer" onMouseDown={(e) => e.target === e.currentTarget && onDismiss()}>
      <motion.div {...PANEL_MOTION} className="search-panel" role="dialog" aria-modal="true" aria-label="Search CAMP">
        <div className="search-field">
          <Icon name="search" size={18} />
          <input
            ref={inputRef}
            className="search-input"
            role="combobox"
            aria-expanded={results.length > 0}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={current ? optionId(active) : undefined}
            aria-label="Search sections, settings, tasks, courses and events"
            placeholder="Search sections, tasks, courses…"
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setActive(0)
            }}
            onKeyDown={onKeyDown}
          />
          <kbd className="search-esc">Esc</kbd>
        </div>
        {results.length > 0 ? (
          <ul className="search-results" role="listbox" id={listId} aria-label="Results">
            {results.map((item, i) => (
              <Result
                key={item.id}
                item={item}
                id={optionId(i)}
                selected={i === active}
                onPoint={() => setActive(i)}
                onPick={() => onRun(item)}
              />
            ))}
          </ul>
        ) : (
          <p className="search-empty t-caption">
            No matches for “{query.trim()}”. Try a section like Timetable or Budget, a course code, or the name of a task.
          </p>
        )}
        <p className="search-foot t-caption" aria-hidden="true">
          <span>
            <kbd>↑</kbd>
            <kbd>↓</kbd> move
          </span>
          <span>
            <kbd>Enter</kbd> open
          </span>
          <span>
            <kbd>Esc</kbd> close
          </span>
        </p>
      </motion.div>
    </motion.div>
  )
}
