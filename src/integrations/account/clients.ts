import { googleConfigFromEnv, loadGis } from '../google/client'
import { createGoogleGet, GOOGLE_API_ORIGIN } from '../google/googleApi'
import { defaultMicrosoftConfig, msalLoader } from '../microsoft/msal'
import { createMsalFeatureClient } from '../microsoft/msalFeature'
import type { AccountClient, AccountClients, AccountProfile } from './account'

/** Who you are, nothing more: name and email. */
export const GOOGLE_PROFILE_SCOPE = 'openid email profile'
export const MICROSOFT_PROFILE_SCOPES = ['User.Read'] as const
const USERINFO_URL = `${GOOGLE_API_ORIGIN}/oauth2/v3/userinfo`
const MAX_CHARS = 200

const text = (v: unknown): string => (typeof v === 'string' ? v.trim().slice(0, MAX_CHARS) : '')

/** Parse Google's userinfo answer; it's untrusted like any API response. */
export function parseGoogleProfile(raw: unknown): AccountProfile {
  const body = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {}
  const email = text(body.email)
  if (!email) throw new Error('Google did not share an email address.')
  return { name: text(body.name), email }
}

/** Reads the profile with a short-lived token, then revokes it: the account keeps no Google access. */
export function createGoogleAccountClient(clientId: string): AccountClient {
  return {
    configured: true,
    async signIn() {
      const oauth2 = await loadGis()
      const token = await new Promise<string>((resolve, reject) => {
        oauth2
          .initTokenClient({
            client_id: clientId,
            scope: GOOGLE_PROFILE_SCOPE,
            callback: (r) => (r.error || !r.access_token ? reject(r) : resolve(r.access_token)),
            error_callback: reject,
          })
          .requestAccessToken({ prompt: 'select_account' })
      })
      try {
        return parseGoogleProfile(await createGoogleGet(async () => token)(USERINFO_URL))
      } finally {
        oauth2.revoke(token)
      }
    },
    signOut: async () => undefined,
  }
}

export function createMicrosoftAccountClient(feature: ReturnType<typeof createMsalFeatureClient>): AccountClient {
  return {
    configured: true,
    async signIn() {
      const account = await feature.signIn()
      return { name: account.name === account.username ? '' : account.name, email: account.username }
    },
    signOut: () => feature.signOut(),
  }
}

const unconfigured = (provider: string): AccountClient => ({
  configured: false,
  signIn: () => Promise.reject(new Error(`${provider} sign-in is not configured for this app.`)),
  signOut: async () => undefined,
})

/** The sign-in options this deployment offers, decided once from env. */
export function defaultAccountClients(): AccountClients {
  const google = googleConfigFromEnv(import.meta.env)
  const microsoft = defaultMicrosoftConfig()
  return {
    google: google ? createGoogleAccountClient(google.clientId) : unconfigured('Google'),
    microsoft: microsoft
      ? createMicrosoftAccountClient(createMsalFeatureClient('account', MICROSOFT_PROFILE_SCOPES, msalLoader(microsoft)))
      : unconfigured('Microsoft'),
  }
}
