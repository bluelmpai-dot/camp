import { describe, expect, it } from 'vitest'
import { applyTheme, readThemePreference, resolveTheme, THEME_KEY, writeThemePreference } from './theme'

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
})
