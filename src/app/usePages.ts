import { useCallback, useEffect, useRef, useState } from 'react'
import { useActiveSection } from '../features/nav/useActiveSection'
import type { SectionId } from '../features/nav/sections'
import { DASHBOARD, type Route, type SettingsSectionId } from './route'
import { useRoute } from './useRoute'

const BASE_TITLE = 'CAMP'

function scrollToTop() {
  if (document.scrollingElement) document.scrollingElement.scrollTop = 0
}

function revealSettingsSection(section: SettingsSectionId, smooth: boolean) {
  const el = document.getElementById(`settings-${section}`)
  const first = el?.parentElement?.firstElementChild === el
  if (!el || first) return scrollToTop()
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  el.scrollIntoView?.({ behavior: smooth && !reduce ? 'smooth' : 'auto', block: 'start' })
}

/**
 * Ties the two pages together: which one is open, the dashboard's section
 * spy, jumps that cross pages, and the page title. Arriving on a page moves
 * focus to its heading so screen readers announce it.
 */
export function usePages() {
  const { route, navigate } = useRoute()
  const sections = useActiveSection()
  const [pendingJump, setPendingJump] = useState<SectionId | null>(null)
  const lastPage = useRef(route.page)
  const lastSection = useRef(route.page === 'settings' ? route.section : null)

  useEffect(() => {
    document.title = route.page === 'settings' ? `Settings · ${BASE_TITLE}` : BASE_TITLE
  }, [route.page])

  useEffect(() => {
    const pageChanged = lastPage.current !== route.page
    const section = route.page === 'settings' ? route.section : null
    const sectionChanged = lastSection.current !== section
    lastPage.current = route.page
    lastSection.current = section
    if (pendingJump && route.page === 'dashboard') {
      setPendingJump(null)
      sections.jump(pendingJump)
      return
    }
    if (pageChanged) document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true })
    if (section && (pageChanged || sectionChanged)) revealSettingsSection(section, !pageChanged)
    else if (pageChanged) scrollToTop()
  }, [route, pendingJump, sections])

  const jump = useCallback(
    (id: SectionId) => {
      if (route.page === 'dashboard') return sections.jump(id)
      setPendingJump(id)
      navigate(DASHBOARD)
    },
    [route.page, sections, navigate],
  )

  const openSettings = useCallback(
    (section: SettingsSectionId = 'account') => {
      const route: Route = { page: 'settings', section }
      navigate(route, { replace: lastPage.current === 'settings' })
    },
    [navigate],
  )

  const goHome = useCallback(() => navigate(DASHBOARD), [navigate])

  return { route, active: route.page === 'dashboard' ? sections.active : null, jump, openSettings, goHome }
}
