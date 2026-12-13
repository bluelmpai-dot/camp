import type { ConnectionAccount, ConnectionClient } from '../connection'
import { EVENTS_URL } from './calendar'
import { createGoogleGet } from './googleApi'

/**
 * Google sign-in via Google Identity Services (token model). The GIS script is
 * loaded only when the person connects. Access tokens live in memory, never in
 * storage; after a reload "Sync now" asks Google for a fresh one.
 *
 * Least privilege: read-only access to calendar events, nothing else.
 */
export const GOOGLE_SCOPE = 'https://www.googleapis.com/auth/calendar.events.readonly'
const GIS_SRC = 'https://accounts.google.com/gsi/client'
const ACCOUNT_KEY = 'student-dashboard:google-account'
const CLIENT_ID = /^[0-9]+-[a-z0-9]+\.apps\.googleusercontent\.com$/
/** Refresh a minute early so a request never goes out with an expiring token. */
const EXPIRY_MARGIN_MS = 60_000
const MS_PER_SECOND = 1000
const MAX_ACCOUNT_CHARS = 200

export interface GoogleConfig {
  readonly clientId: string
}

interface GoogleEnv {
  readonly VITE_GOOGLE_CLIENT_ID?: string
}

/** Validated config from Vite env vars; null (feature off) when missing or malformed. */
export function googleConfigFromEnv(env: GoogleEnv): GoogleConfig | null {
  const clientId = env.VITE_GOOGLE_CLIENT_ID?.trim() ?? ''
  return CLIENT_ID.test(clientId) ? { clientId } : null
}

/* The slice of the GIS API we use. */
interface TokenResponse {
  readonly access_token?: string
  readonly expires_in?: number | string
  readonly error?: string
}
interface TokenClient {
  requestAccessToken(overrides?: { prompt?: string }): void
}
export interface GoogleOAuth2 {
  initTokenClient(config: {
    client_id: string
    scope: string
    callback: (response: TokenResponse) => void
    error_callback?: (error: { type: string }) => void
  }): TokenClient
  hasGrantedAllScopes(response: TokenResponse, scope: string): boolean
  revoke(token: string, done?: () => void): void
}
declare global {
  interface Window {
    google?: { accounts?: { oauth2?: GoogleOAuth2 } }
  }
}

let gisPromise: Promise<GoogleOAuth2> | null = null

/** Loads Google Identity Services once, on first use. */
export function loadGis(): Promise<GoogleOAuth2> {
  const loaded = window.google?.accounts?.oauth2
  if (loaded) return Promise.resolve(loaded)
  gisPromise ??= new Promise<GoogleOAuth2>((resolve, reject) => {
    const ready = () =>
      window.google?.accounts?.oauth2 ? resolve(window.google.accounts.oauth2) : reject(new Error('Google sign-in failed to load.'))
    const script = document.createElement('script')
    script.src = GIS_SRC
    script.async = true
    script.onload = ready
    script.onerror = () => {
      gisPromise = null
      reject(new Error('Google sign-in failed to load.'))
    }
    document.head.append(script)
  })
  return gisPromise
}

function readStoredAccount(): ConnectionAccount | null {
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(ACCOUNT_KEY) ?? 'null')
    if (typeof raw !== 'object' || raw === null) return null
    const { name, username } = raw as Record<string, unknown>
    if (typeof name !== 'string' || typeof username !== 'string') return null
    return { name: name.slice(0, MAX_ACCOUNT_CHARS), username: username.slice(0, MAX_ACCOUNT_CHARS) }
  } catch {
    return null
  }
}

export function createGoogleCalendarClient(config: GoogleConfig): ConnectionClient {
  let token: { value: string; expiresAt: number } | null = null

  const requestToken = async (prompt: string): Promise<string> => {
    const oauth2 = await loadGis()
    const response = await new Promise<TokenResponse>((resolve, reject) => {
      const client = oauth2.initTokenClient({
        client_id: config.clientId,
        scope: GOOGLE_SCOPE,
        callback: (r) => (r.error ? reject(r) : resolve(r)),
        error_callback: reject,
      })
      client.requestAccessToken({ prompt })
    })
    if (!response.access_token) throw new Error('Google returned no access token.')
    if (!oauth2.hasGrantedAllScopes(response, GOOGLE_SCOPE))
      throw Object.assign(new Error('Calendar access not granted.'), { code: 'scope_not_granted' })
    token = { value: response.access_token, expiresAt: Date.now() + Number(response.expires_in ?? 0) * MS_PER_SECOND }
    return token.value
  }

  const getToken = async () => (token && token.expiresAt - EXPIRY_MARGIN_MS > Date.now() ? token.value : requestToken(''))

  return {
    configured: true,
    // Browsers block pop-ups without a click, so syncing after a reload waits for "Sync now".
    canRefreshSilently: false,
    restore: async () => readStoredAccount(),
    async signIn() {
      await requestToken('consent')
      // The primary calendar's name is the account's email address.
      const body = (await createGoogleGet(getToken)(`${EVENTS_URL}?maxResults=1&fields=summary`)) as { summary?: unknown }
      const email = typeof body?.summary === 'string' ? body.summary.slice(0, MAX_ACCOUNT_CHARS) : 'Google account'
      const account = { name: 'Google Calendar', username: email }
      window.localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account))
      return account
    },
    async signOut() {
      window.localStorage.removeItem(ACCOUNT_KEY)
      const current = token
      token = null
      if (current) (await loadGis()).revoke(current.value)
    },
    getToken,
  }
}

const notConfigured = () => Promise.reject(new Error('Google Calendar is not configured for this app.'))

export const unconfiguredGoogleClient: ConnectionClient = {
  configured: false,
  canRefreshSilently: false,
  restore: async () => null,
  signIn: notConfigured,
  signOut: async () => undefined,
  getToken: notConfigured,
}

export function defaultGoogleClient(): ConnectionClient {
  const config = googleConfigFromEnv(import.meta.env)
  return config ? createGoogleCalendarClient(config) : unconfiguredGoogleClient
}
