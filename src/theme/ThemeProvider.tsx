import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react'
import { runViewTransition } from '../lib/viewTransition'
import {
  applyTheme,
  DARK_QUERY,
  readThemePreference,
  resolveTheme,
  systemPrefersDark,
  writeThemePreference,
  type Theme,
  type ThemePreference,
} from './theme'

interface ThemeApi {
  readonly preference: ThemePreference
  /** What's actually showing right now. */
  readonly theme: Theme
  setPreference(preference: ThemePreference): void
  /** Flip to the opposite of what's showing (an explicit choice, not System). */
  toggle(): void
}

const ThemeContext = createContext<ThemeApi | null>(null)

/** Cross-fade the switch where the browser can, so the whole screen doesn't snap from white to black. */
const withTransition = (update: () => void) => runViewTransition(update, 'theme')

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreferenceState] = useState<ThemePreference>(() => readThemePreference(window.localStorage))
  const [prefersDark, setPrefersDark] = useState(() => systemPrefersDark())
  const theme = resolveTheme(preference, prefersDark)

  // Follow the device when it switches (e.g. sunset auto-dark) while on System.
  useEffect(() => {
    const query = window.matchMedia?.(DARK_QUERY)
    if (!query) return
    const onChange = (e: MediaQueryListEvent) => setPrefersDark(e.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  // Layout effect: the new colours must be on <html> before the cross-fade takes its snapshot
  useLayoutEffect(() => {
    applyTheme(document, theme)
  }, [theme])

  const setPreference = useCallback((next: ThemePreference) => {
    writeThemePreference(window.localStorage, next)
    withTransition(() => setPreferenceState(next))
  }, [])

  const toggle = useCallback(() => setPreference(theme === 'dark' ? 'light' : 'dark'), [setPreference, theme])

  const api = useMemo(() => ({ preference, theme, setPreference, toggle }), [preference, theme, setPreference, toggle])
  return <ThemeContext.Provider value={api}>{children}</ThemeContext.Provider>
}

export function useTheme(): ThemeApi {
  const api = useContext(ThemeContext)
  if (!api) throw new Error('useTheme must be used inside <ThemeProvider>')
  return api
}
