import type { ConnectionAccount, ConnectionClient } from '../connection'
import { defaultMicrosoftConfig, microsoftConfigFromEnv, msalLoader, type MicrosoftConfig } from '../microsoft/msal'
import { createMsalFeatureClient } from '../microsoft/msalFeature'

/**
 * Microsoft sign-in for Teams, behind a tiny interface so the UI never touches MSAL
 * (and tests can swap in a fake).
 *
 * Read-only, least-privilege delegated scopes: assignment basics and the class list.
 */
export const TEAMS_SCOPES = ['EduAssignments.ReadBasic', 'EduRoster.ReadBasic'] as const

export type TeamsAccount = ConnectionAccount
export type TeamsClient = ConnectionClient
export type TeamsConfig = MicrosoftConfig

export const teamsConfigFromEnv = microsoftConfigFromEnv

const notConfigured = () => Promise.reject(new Error('Microsoft Teams is not configured for this app.'))

export const unconfiguredTeamsClient: TeamsClient = {
  configured: false,
  canRefreshSilently: false,
  restore: async () => null,
  signIn: notConfigured,
  signOut: async () => undefined,
  getToken: notConfigured,
}

export const createMsalTeamsClient = (config: TeamsConfig): TeamsClient =>
  createMsalFeatureClient('teams', TEAMS_SCOPES, msalLoader(config))

/** The client this deployment should use, decided once from env. */
export function defaultTeamsClient(): TeamsClient {
  const config = defaultMicrosoftConfig()
  return config ? createMsalTeamsClient(config) : unconfiguredTeamsClient
}
