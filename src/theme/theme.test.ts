import { describe, expect, it } from 'vitest'
import {
  applyTheme,
  readThemePreference,
  readThemeStyle,
  resolveTheme,
  STYLE_KEY,
  THEME_KEY,
  writeThemePreference,
  writeThemeStyle,
} from './theme'

const memoryStorage = (initial: Record<string, string> = {}) => {
  const data = new Map(Object.entries(initial))
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  }
}

describe('theme preference', () => {
  it('defaults to following the system, and ignores anything unexpected in storage', () => {
    expect(readThemePreference(memoryStorage())).toBe('system')
    expect(readThemePreference(memoryStorage({ [THEME_KEY]: 'neon' }))).toBe('system')
    expect(readThemePreference(memoryStorage({ [THEME_KEY]: 'dark' }))).toBe('dark')
  })

  it('remembers an explicit choice and forgets it when going back to system', () => {
    const storage = memoryStorage()
    writeThemePreference(storage, 'light')
    expect(storage.getItem(THEME_KEY)).toBe('light')
    writeThemePreference(storage, 'system')
    expect(storage.getItem(THEME_KEY)).toBeNull()
  })

  it('resolves system to whatever the device prefers', () => {
    expect(resolveTheme('system', true)).toBe('dark')
    expect(resolveTheme('system', false)).toBe('light')
    expect(resolveTheme('light', true)).toBe('light')
    expect(resolveTheme('dark', false)).toBe('dark')
  })

  it('applies the resolved theme to the document and the browser chrome colour', () => {
    applyTheme(document, 'dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute('content')).toBe('#222222')
    applyTheme(document, 'light')
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(document.querySelectorAll('meta[name="theme-color"]')).toHaveLength(1)
  })

  it('remembers a style, defaults to CAMP, and ignores anything unexpected', () => {
    const storage = memoryStorage()
    expect(readThemeStyle(storage)).toBe('camp')
    writeThemeStyle(storage, 'pink')
    expect(readThemeStyle(storage)).toBe('pink')
    writeThemeStyle(storage, 'camp')
    expect(storage.getItem(STYLE_KEY)).toBeNull()
    expect(readThemeStyle(memoryStorage({ [STYLE_KEY]: 'vaporwave' }))).toBe('camp')
  })

  it('carries the style on the document, with its own browser chrome colour, and drops it for CAMP', () => {
    applyTheme(document, 'light', 'blue')
    expect(document.documentElement.dataset.style).toBe('blue')
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute('content')).toBe('#d9dfe7')
    applyTheme(document, 'dark', 'pink')
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute('content')).toBe('#170d12')
    applyTheme(document, 'dark', 'camp')
    expect(document.documentElement.dataset.style).toBeUndefined()
  })
})
