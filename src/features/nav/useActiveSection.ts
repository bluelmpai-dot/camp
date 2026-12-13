import { useCallback, useEffect, useRef, useState } from 'react'
import { focusTile, type TileArea } from '../board/areas'
import { NAV_SECTIONS, activeSectionAt, readingLine, sectionById, sectionOfArea, type SectionId, type TileBox } from './sections'

/** After a nav jump, wait this long for the smooth scroll to start before listening again. */
const JUMP_SETTLE_MS = 700
/** A jump's scroll counts as finished once no scroll event has arrived for this long. */
const SCROLL_IDLE_MS = 160

function headerHeight(): number {
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--header-h')
  const value = Number.parseFloat(raw)
  return Number.isFinite(value) ? value : 0
}

function measureTiles(): TileBox[] {
  const tiles = document.querySelectorAll<HTMLElement>('.board > [data-area]')
  return Array.from(tiles).flatMap((el) => {
    const area = el.dataset.area as TileArea
    if (!sectionOfArea(area)) return []
    const box = el.getBoundingClientRect()
    return [{ area, top: box.top, bottom: box.bottom }]
  })
}

function currentSection(): SectionId {
  const doc = document.documentElement
  const line = readingLine({
    top: headerHeight(),
    height: window.innerHeight,
    remaining: doc.scrollHeight - (window.scrollY + window.innerHeight),
  })
  return activeSectionAt(measureTiles(), line)
}

/**
 * Scroll-spy for the section nav: which section is on screen, and a jump that
 * scrolls to a section. While a jump's scroll is running the spy holds still,
 * so the item you tapped stays lit instead of flickering through the ones passed.
 */
export function useActiveSection() {
  const [active, setActive] = useState<SectionId>(NAV_SECTIONS[0].id)
  const lock = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const holdFor = useCallback((ms: number) => {
    clearTimeout(lock.current)
    lock.current = setTimeout(() => {
      lock.current = undefined
    }, ms)
  }, [])

  useEffect(() => {
    let frame = 0
    const measure = () => {
      frame = 0
      setActive(currentSection())
    }
    const onScroll = () => {
      if (lock.current !== undefined) {
        holdFor(SCROLL_IDLE_MS)
        return
      }
      if (!frame) frame = requestAnimationFrame(measure)
    }
    measure()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(lock.current)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [holdFor])

  const jump = useCallback(
    (id: SectionId) => {
      setActive(id)
      holdFor(JUMP_SETTLE_MS)
      focusTile(sectionById(id).areas[0], { block: 'start' })
    },
    [holdFor],
  )

  return { active, jump }
}
