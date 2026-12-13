import { useCallback, useEffect, useState } from 'react'
import { hashOf, parseRoute, type Route } from './route'

interface NavigateOptions {
  /** Swap the current history entry instead of adding one (moving between settings sections). */
  readonly replace?: boolean
}

/**
 * The current page, read from the URL hash. Navigating writes the hash with
 * the History API, so Back and Forward step between pages and a reload or a
 * shared link lands on the same page.
 */
export function useRoute() {
  const [route, setRoute] = useState<Route>(() => parseRoute(window.location.hash))

  useEffect(() => {
    const sync = () => setRoute(parseRoute(window.location.hash))
    window.addEventListener('popstate', sync)
    window.addEventListener('hashchange', sync)
    return () => {
      window.removeEventListener('popstate', sync)
      window.removeEventListener('hashchange', sync)
    }
  }, [])

  const navigate = useCallback((next: Route, { replace = false }: NavigateOptions = {}) => {
    const url = hashOf(next) || `${window.location.pathname}${window.location.search}`
    if (replace) window.history.replaceState(null, '', url)
    else window.history.pushState(null, '', url)
    setRoute(next)
  }, [])

  return { route, navigate }
}
