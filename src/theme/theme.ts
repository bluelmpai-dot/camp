/**
 * Appearance has two independent parts:
 * - the mode: System, Light or Dark. The document always carries the *resolved*
 *   mode as data-theme="light|dark";
 * - the style: CAMP's greys, Blue or Pink. Carried as data-style (absent for
 *   CAMP); every style has both modes.
 * index.html applies both before first paint to avoid a flash.
 */

export const THEME_KEY = 'student-dashboard:theme'
export const THEME_PREFERENCES = ['system', 'light', 'dark'] as const
export type ThemePreference = (typeof THEME_PREFERENCES)[number]
export type Theme = 'light' | 'dark'

export const STYLE_KEY = 'student-dashboard:style'
export const THEME_STYLES = ['camp', 'blue', 'pink'] as const
export type ThemeStyle = (typeof THEME_STYLES)[number]
export const DEFAULT_STYLE: ThemeStyle = 'camp'

export const DARK_QUERY = '(prefers-color-scheme: dark)'

/** Browser chrome colour per style and mode: matches --bg in tokens.css and themes.css. */
const CHROME_COLOR: Record<ThemeStyle, Record<Theme, string>> = {
  camp: { light: '#dcdbd7', dark: '#101010' },
  blue: { light: '#d9dfe7', dark: '#0b111b' },
  pink: { light: '#e9dce2', dark: '#170d12' },
}

interface PreferenceStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

const isPreference = (v: unknown): v is ThemePreference => THEME_PREFERENCES.includes(v as ThemePreference)
const isStyle = (v: unknown): v is ThemeStyle => THEME_STYLES.includes(v as ThemeStyle)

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

export function readThemeStyle(storage: Pick<PreferenceStorage, 'getItem'>): ThemeStyle {
  try {
    const stored = storage.getItem(STYLE_KEY)
    return isStyle(stored) ? stored : DEFAULT_STYLE
  } catch {
    return DEFAULT_STYLE
  }
}

export function writeThemeStyle(storage: PreferenceStorage, style: ThemeStyle): void {
  try {
    if (style === DEFAULT_STYLE) storage.removeItem(STYLE_KEY)
    else storage.setItem(STYLE_KEY, style)
  } catch (error) {
    console.warn('[student-dashboard] Could not save the style setting.', error)
  }
}

export function resolveTheme(preference: ThemePreference, systemPrefersDark: boolean): Theme {
  if (preference === 'system') return systemPrefersDark ? 'dark' : 'light'
  return preference
}

export function systemPrefersDark(win: Window = window): boolean {
  return win.matchMedia?.(DARK_QUERY).matches ?? false
}

export function applyTheme(doc: Document, theme: Theme, style: ThemeStyle = DEFAULT_STYLE): void {
  doc.documentElement.dataset.theme = theme
  if (style === DEFAULT_STYLE) delete doc.documentElement.dataset.style
  else doc.documentElement.dataset.style = style
  // One theme-color tag that we own, instead of the static per-media pair.
  doc.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.remove())
  const meta = doc.createElement('meta')
  meta.name = 'theme-color'
  meta.content = CHROME_COLOR[style][theme]
  doc.head.append(meta)
}
