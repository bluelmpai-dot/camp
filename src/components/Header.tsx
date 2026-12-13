import { useEffect, useRef, useState } from 'react'
import { formatLongDate } from '../domain/time'
import { useTheme } from '../theme/ThemeProvider'
import { keyLabel } from '../app/shortcuts'
import { Logo } from './Logo'
import { Icon } from './ui/Icon'

const SCROLL_EDGE_PX = 4
const MORNING_END = 12
const AFTERNOON_END = 18

function greeting(now: Date, name: string): string {
  const h = now.getHours()
  const part = h < MORNING_END ? 'Good morning' : h < AFTERNOON_END ? 'Good afternoon' : 'Good evening'
  return `${part}, ${name}`
}

interface GreetingProps {
  readonly now: Date
  readonly name: string
}

/** The page's title: today's date over a time-of-day greeting. Lives in the page, not the bar. */
export function PageGreeting({ now, name }: GreetingProps) {
  return (
    <div className="page-intro">
      <p className="t-caption page-intro-date">{formatLongDate(now)}</p>
      <h1 className="page-intro-title" tabIndex={-1}>
        {greeting(now, name)}
      </h1>
    </div>
  )
}

interface Props {
  readonly onSearch: () => void
  readonly onAdd: () => void
  readonly onSettings: () => void
}

/** The top bar: brand on the left; search and three quiet actions on the right. */
export function Header({ onSearch, onAdd, onSettings }: Props) {
  const [scrolled, setScrolled] = useState(false)
  const { theme, toggle } = useTheme()
  const next = theme === 'dark' ? 'light' : 'dark'
  const ref = useRef<HTMLElement>(null)

  // Publish the header's height so sticky nav and scroll targets can sit just below it
  useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const root = document.documentElement
    const observer = new ResizeObserver(() => root.style.setProperty('--header-h', `${el.offsetHeight}px`))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > SCROLL_EDGE_PX)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header ref={ref} className="app-header" data-scrolled={scrolled}>
      <div className="app-header-inner">
        <p className="brand">
          <Logo className="brand-logo" />
        </p>
        <div className="header-actions">
          <button
            type="button"
            className="search-trigger pressable"
            aria-label="Search"
            aria-keyshortcuts="Control+K Meta+K /"
            onClick={onSearch}
          >
            <Icon name="search" size={16} />
            <span className="search-trigger-label">Search</span>
            <kbd className="search-trigger-key">{keyLabel('Mod')} K</kbd>
          </button>
          <button
            type="button"
            className="icon-btn ghost pressable"
            aria-label={`Switch to ${next} mode`}
            title={`Switch to ${next} mode`}
            onClick={toggle}
          >
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={17} />
          </button>
          <button type="button" className="icon-btn ghost pressable" aria-label="Settings" title="Settings" onClick={onSettings}>
            <Icon name="gear" size={17} />
          </button>
          <button type="button" className="btn btn-primary btn-compact pressable" onClick={onAdd}>
            <Icon name="plus" size={15} strokeWidth={2.4} />
            <span className="add-label">Add</span>
          </button>
        </div>
      </div>
    </header>
  )
}
