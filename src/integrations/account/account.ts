/**
 * The CAMP account: who's using this dashboard, signed in with Google (Gmail or a
 * work or school Google account) or a Microsoft account (Outlook, or work or school Microsoft 365).
 * Only the name, email and provider are kept, in this browser; no tokens.
 */

export type AccountProvider = 'google' | 'microsoft'

export interface AccountProfile {
  readonly name: string
  readonly email: string
}

export interface Account extends AccountProfile {
  readonly provider: AccountProvider
}

/** Signs in once to read the profile; the UI never touches the provider's SDK. */
export interface AccountClient {
  /** False when this deployment has no client ID for the provider. */
  readonly configured: boolean
  signIn(): Promise<AccountProfile>
  signOut(): Promise<void>
}

export type AccountClients = Readonly<Record<AccountProvider, AccountClient>>

const STORAGE_KEY = 'camp:account'
const MAX_CHARS = 200
const PROVIDERS: readonly AccountProvider[] = ['google', 'microsoft']

const isProvider = (v: unknown): v is AccountProvider => PROVIDERS.includes(v as AccountProvider)

export function readStoredAccount(): Account | null {
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null')
    if (typeof raw !== 'object' || raw === null) return null
    const { provider, name, email } = raw as Record<string, unknown>
    if (!isProvider(provider) || typeof name !== 'string' || typeof email !== 'string') return null
    return { provider, name: name.slice(0, MAX_CHARS), email: email.slice(0, MAX_CHARS) }
  } catch {
    return null
  }
}

export function storeAccount(account: Account): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(account))
}

export function clearStoredAccount(): void {
  window.localStorage.removeItem(STORAGE_KEY)
}

/** "Alex" from "Alex Rivera"; the email's name part when there's no display name. */
export function firstName(profile: AccountProfile): string {
  return profile.name.trim().split(/\s+/)[0] || profile.email.split('@')[0]
}

export function initialOf(profile: AccountProfile): string {
  return (profile.name.trim() || profile.email.trim()).charAt(0).toUpperCase() || '?'
}

export const PROVIDER_LABEL: Readonly<Record<AccountProvider, string>> = { google: 'Google', microsoft: 'Microsoft' }
