import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  applyTheme,
  DARK_QUERY,
  readThemePreference,
  readThemeStyle,
  resolveTheme,
  systemPrefersDark,
  writeThemePreference,
  writeThemeStyle,
  type Theme,
  type ThemePreference,
  type ThemeStyle,
} from './theme'

interface ThemeApi {
  readonly preference: ThemePreference
  /** What's actually showing right now. */
  readonly theme: Theme
  setPreference(preference: ThemePreference): void
  /** CAMP, Blue or Pink: the palette, independent of light and dark. */
  readonly style: ThemeStyle
  setStyle(style: ThemeStyle): void
  /** Flip to the opposite of what's showing (an explicit choice, not System). */
  toggle(): void
}

const ThemeContext = createContext<ThemeApi | null>(null)

/** Cross-fade the switch where the browser can, so the whole screen doesn't snap from white to black. */
function withTransition(update: () => void): void {
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  if (reduceMotion || typeof document.startViewTransition !== 'function') return update()
  document.startViewTransition(update)
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreferenceState] = useState<ThemePreference>(() => readThemePreference(window.localStorage))
  const [style, setStyleState] = useState<ThemeStyle>(() => readThemeStyle(window.localStorage))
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

  useEffect(() => {
    applyTheme(document, theme, style)
  }, [theme, style])

  const setPreference = useCallback((next: ThemePreference) => {
    writeThemePreference(window.localStorage, next)
    withTransition(() => setPreferenceState(next))
  }, [])

  const setStyle = useCallback((next: ThemeStyle) => {
    writeThemeStyle(window.localStorage, next)
    withTransition(() => setStyleState(next))
  }, [])

  const toggle = useCallback(() => setPreference(theme === 'dark' ? 'light' : 'dark'), [setPreference, theme])

  const api = useMemo(
    () => ({ preference, theme, setPreference, style, setStyle, toggle }),
    [preference, theme, setPreference, style, setStyle, toggle],
  )
  return <ThemeContext.Provider value={api}>{children}</ThemeContext.Provider>
}

export function useTheme(): ThemeApi {
  const api = useContext(ThemeContext)
  if (!api) throw new Error('useTheme must be used inside <ThemeProvider>')
  return api
}
