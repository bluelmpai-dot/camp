/**
 * Appearance: System, Light or Dark. The document always carries the *resolved*
 * mode as data-theme="light|dark"; index.html applies it before first paint to
 * avoid a flash.
 */

export const THEME_KEY = 'student-dashboard:theme'
export const THEME_PREFERENCES = ['system', 'light', 'dark'] as const
export type ThemePreference = (typeof THEME_PREFERENCES)[number]
export type Theme = 'light' | 'dark'

export const DARK_QUERY = '(prefers-color-scheme: dark)'

/** Browser chrome colour per mode: matches --bg in tokens.css. */
const CHROME_COLOR: Record<Theme, string> = { light: '#efefef', dark: '#222222' }

interface PreferenceStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

const isPreference = (v: unknown): v is ThemePreference => THEME_PREFERENCES.includes(v as ThemePreference)

export function readThemePreference(storage: Pick<PreferenceStorage, 'getItem'>): ThemePreference {
  try {
    const stored = storage.getItem(THEME_KEY)
    return isPreference(stored) ? stored : 'system'
  } catch {
    return 'system' // storage can be blocked (private mode); following the system is a safe default
  }
}

export function writeThemePreference(storage: PreferenceStorage, preference: ThemePreference): void {
  try {
    if (preference === 'system') storage.removeItem(THEME_KEY)
    else storage.setItem(THEME_KEY, preference)
  } catch (error) {
    console.warn('[student-dashboard] Could not save the appearance setting.', error)
  }
}

export function resolveTheme(preference: ThemePreference, systemPrefersDark: boolean): Theme {
  if (preference === 'system') return systemPrefersDark ? 'dark' : 'light'
  return preference
}

export function systemPrefersDark(win: Window = window): boolean {
  return win.matchMedia?.(DARK_QUERY).matches ?? false
}

export function applyTheme(doc: Document, theme: Theme): void {
  doc.documentElement.dataset.theme = theme
  // One theme-color tag that we own, instead of the static per-media pair.
  doc.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.remove())
  const meta = doc.createElement('meta')
  meta.name = 'theme-color'
  meta.content = CHROME_COLOR[theme]
  doc.head.append(meta)
}
