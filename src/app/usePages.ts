import { useCallback, useEffect, useRef, useState } from 'react'
import { firstSectionOf, sectionById, sectionOfArea, type GroupId, type SectionId } from '../features/nav/sections'
import { useNavModel } from '../features/nav/useNavModel'
import { focusTile, type TileArea } from '../features/board/areas'
import { HOME, parseRoute, type Route, type SettingsSectionId } from './route'
import { useRoute } from './useRoute'

const BASE_TITLE = 'CAMP'

function scrollToTop() {
  if (document.scrollingElement) document.scrollingElement.scrollTop = 0
}

/** The page being opened: the address changes at once, the screen a moment later when the change is animated. */
const addressedPage = () => parseRoute(window.location.hash).page

const focusTitle = () => document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true })

function revealSettingsSection(section: SettingsSectionId, smooth: boolean) {
  const el = document.getElementById(`settings-${section}`)
  const first = el?.parentElement?.firstElementChild === el
  if (!el || first) return scrollToTop()
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  el.scrollIntoView?.({ behavior: smooth && !reduce ? 'smooth' : 'auto', block: 'start' })
}

/**
 * Ties the pages together: which one is open, jumps that
 * cross pages, and the page title. Arriving on a page moves
 * focus to its heading so screen readers announce it.
 */
export function usePages() {
  const { route, navigate } = useRoute()
  const { groups } = useNavModel()
  const title = route.page === 'settings' ? 'Settings' : (groups.find((g) => g.id === route.page)?.label ?? '')
  const [pendingTile, setPendingTile] = useState<TileArea | null>(null)
  const lastPage = useRef(route.page)
  const lastSection = useRef(route.page === 'settings' ? route.section : null)

  useEffect(() => {
    document.title = route.page === 'today' ? BASE_TITLE : `${title} · ${BASE_TITLE}`
  }, [route.page, title])

  useEffect(() => {
    const pageChanged = lastPage.current !== route.page
    const section = route.page === 'settings' ? route.section : null
    const sectionChanged = lastSection.current !== section
    lastPage.current = route.page
    lastSection.current = section
    if (pendingTile && sectionOfArea(pendingTile)?.group === route.page) {
      setPendingTile(null)
      focusTile(pendingTile, { block: 'start' })
      return
    }
    if (pageChanged) focusTitle()
    if (section && (pageChanged || sectionChanged)) revealSettingsSection(section, !pageChanged)
    else if (pageChanged) scrollToTop()
  }, [route, pendingTile])

  const openPage = useCallback(
    (page: GroupId) => {
      setPendingTile(null)
      if (addressedPage() !== page) return navigate({ page })
      scrollToTop()
      focusTitle()
    },
    [navigate],
  )

  const openTile = useCallback(
    (area: TileArea) => {
      const page = sectionOfArea(area)?.group
      if (!page || (route.page === page && addressedPage() === page)) return focusTile(area, { block: 'start' })
      setPendingTile(area)
      if (addressedPage() !== page) navigate({ page })
    },
    [route.page, navigate],
  )

  /** A section picked in search: its page's first section opens the page from the top, the rest land on their tile. */
  const jump = useCallback(
    (id: SectionId) => {
      const { group, areas } = sectionById(id)
      if (firstSectionOf(group).id === id) openPage(group)
      else openTile(areas[0])
    },
    [openPage, openTile],
  )

  const openSettings = useCallback(
    (section: SettingsSectionId = 'account') => {
      const route: Route = { page: 'settings', section }
      navigate(route, { replace: lastPage.current === 'settings' })
    },
    [navigate],
  )

  const goHome = useCallback(() => navigate(HOME), [navigate])

  return { route, title, active: route.page === 'settings' ? null : route.page, jump, openPage, openTile, openSettings, goHome }
}
