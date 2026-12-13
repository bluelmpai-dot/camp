import type { IPublicClientApplication } from '@azure/msal-browser'
import type { MsalLike, MsalLoader } from './msalFeature'

/**
 * The app's one Microsoft sign-in (MSAL), configured from env and loaded on first
 * use, not in the main bundle. Teams, Outlook and the CAMP account all share it.
 */

export interface MicrosoftConfig {
  readonly clientId: string
  readonly authority: string
  readonly redirectUri: string
}

const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const TENANT = /^[A-Za-z0-9.-]+$/
const DEFAULT_TENANT = 'organizations'

interface MicrosoftEnv {
  readonly VITE_MS_CLIENT_ID?: string
  readonly VITE_MS_TENANT?: string
}

/** Validated config from Vite env vars; null (feature off) when they're missing or malformed. */
export function microsoftConfigFromEnv(env: MicrosoftEnv, origin: string): MicrosoftConfig | null {
  const clientId = env.VITE_MS_CLIENT_ID?.trim() ?? ''
  if (!GUID.test(clientId)) return null
  const tenant = env.VITE_MS_TENANT?.trim() || DEFAULT_TENANT
  if (!TENANT.test(tenant)) return null
  return { clientId, authority: `https://login.microsoftonline.com/${tenant}`, redirectUri: origin }
}

const loaders = new Map<string, MsalLoader>()

/** One MSAL instance per app registration, shared by every feature that signs in with it. */
export function msalLoader(config: MicrosoftConfig): MsalLoader {
  const key = `${config.clientId}|${config.authority}`
  const existing = loaders.get(key)
  if (existing) return existing

  let ready: ReturnType<MsalLoader> | null = null
  const load: MsalLoader = () => {
    ready ??= import('@azure/msal-browser').then(async (msal) => {
      const pca: IPublicClientApplication = new msal.PublicClientApplication({
        auth: { clientId: config.clientId, authority: config.authority, redirectUri: config.redirectUri },
        cache: { cacheLocation: 'localStorage' },
      })
      await pca.initialize()
      return {
        pca: pca as unknown as MsalLike,
        isInteractionRequired: (error: unknown) => error instanceof msal.InteractionRequiredAuthError,
      }
    })
    return ready
  }
  loaders.set(key, load)
  return load
}

/** The deployment's Microsoft config, decided once from env. */
export const defaultMicrosoftConfig = (): MicrosoftConfig | null => microsoftConfigFromEnv(import.meta.env, window.location.origin)
