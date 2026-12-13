import type { ConnectionClient } from '../connection'
import { defaultMicrosoftConfig, msalLoader } from '../microsoft/msal'
import { createMsalFeatureClient } from '../microsoft/msalFeature'

/** Least privilege: read message headers only (no bodies, no attachments, no sending). */
export const OUTLOOK_SCOPES = ['Mail.ReadBasic'] as const

const notConfigured = () => Promise.reject(new Error('Outlook is not configured for this app.'))

export const unconfiguredOutlookClient: ConnectionClient = {
  configured: false,
  canRefreshSilently: false,
  restore: async () => null,
  signIn: notConfigured,
  signOut: async () => undefined,
  getToken: notConfigured,
}

export function defaultOutlookClient(): ConnectionClient {
  const config = defaultMicrosoftConfig()
  return config ? createMsalFeatureClient('outlook', OUTLOOK_SCOPES, msalLoader(config)) : unconfiguredOutlookClient
}
