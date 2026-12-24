import type { GroupId } from '../features/nav/sections'
import { useEffect, useRef, useState } from 'react'
import { formatLongDate } from '../domain/time'
import { useTheme } from '../theme/ThemeProvider'
import { keyLabel } from '../app/shortcuts'
import { Logo } from './Logo'
import { ShapeRange } from './ShapeRange'
import { Icon } from './ui/Icon'

const SCROLL_EDGE_PX = 4
const MORNING_END = 12
const AFTERNOON_END = 18

/** Today's title. */
export function greeting(now: Date, name: string): string {
  const h = now.getHours()
  const part = h < MORNING_END ? 'Good morning' : h < AFTERNOON_END ? 'Good afternoon' : 'Good evening'
  return `${part}, ${name}`
}

interface IntroProps {
  readonly now: Date
  readonly title: string
  readonly page: GroupId
}

/** The page's title, under today's date and beside its own scene. Lives in the page, not the bar. */
export function PageIntro({ now, title, page }: IntroProps) {
  return (
    <div className="page-intro">
      <div>
        <p className="t-caption page-intro-date">{formatLongDate(now)}</p>
        <h1 className="page-intro-title" tabIndex={-1}>
          {title}
        </h1>
      </div>
      <ShapeRange page={page} />
    </div>
  )
}

interface Props {
  readonly onSearch: () => void
  readonly onAdd: () => void
  readonly onSettings: () => void
}

/** Brand, search and actions: the head of the sidebar, or a slim top bar on phones, where there is no sidebar. */
export function Header({ onSearch, onAdd, onSettings }: Props) {
  const [scrolled, setScrolled] = useState(false)
  const { theme, toggle } = useTheme()
  const next = theme === 'dark' ? 'light' : 'dark'
  const ref = useRef<HTMLElement>(null)

  // Publish the phone bar's height so sticky and scroll targets sit just below it; in the sidebar it covers nothing
  useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const root = document.documentElement
    const observer = new ResizeObserver(() => {
      const isBar = getComputedStyle(el).position === 'sticky'
      root.style.setProperty('--header-h', isBar ? `${el.offsetHeight}px` : '0px')
    })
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
          <button type="button" className="btn btn-primary btn-compact pressable" onClick={onAdd}>
            <Icon name="plus" size={15} strokeWidth={2.4} />
            <span className="add-label">Add</span>
          </button>
        </div>
      </div>
    </header>
  )
}
