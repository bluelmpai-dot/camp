/**
 * The app's two pages, addressed by the URL hash so links, reloads and the
 * browser's Back button all work without a server: "" is the dashboard,
 * "#/settings/<section>" a section of Settings.
 */

export const SETTINGS_SECTIONS = [
  { id: 'account', label: 'Account' },
  { id: 'preferences', label: 'Preferences' },
  { id: 'appearance', label: 'Appearance' },
  { id: 'connections', label: 'Connections' },
  { id: 'data', label: 'Data & privacy' },
  { id: 'shortcuts', label: 'Shortcuts' },
  { id: 'about', label: 'About' },
] as const

export type SettingsSectionId = (typeof SETTINGS_SECTIONS)[number]['id']

export type Route = { readonly page: 'dashboard' } | { readonly page: 'settings'; readonly section: SettingsSectionId }

export const DASHBOARD: Route = { page: 'dashboard' }
const FIRST_SECTION: SettingsSectionId = SETTINGS_SECTIONS[0].id

const isSection = (v: string): v is SettingsSectionId => SETTINGS_SECTIONS.some((s) => s.id === v)

export function parseRoute(hash: string): Route {
  const [page, section = ''] = hash.replace(/^#\/?/, '').split('/')
  if (page !== 'settings') return DASHBOARD
  return { page: 'settings', section: isSection(section) ? section : FIRST_SECTION }
}

export function hashOf(route: Route): string {
  return route.page === 'settings' ? `#/settings/${route.section}` : ''
}

export const settingsSectionLabel = (id: SettingsSectionId): string => SETTINGS_SECTIONS.find((s) => s.id === id)?.label ?? id
