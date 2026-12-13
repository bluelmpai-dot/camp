import { GraphError } from './graph'

const HTTP_UNAUTHORIZED = 401
const HTTP_FORBIDDEN = 403

const CONSENT_CODES = new Set(['consent_required', 'interaction_required', 'invalid_grant', 'access_denied'])

/** One plain sentence telling the person what happened and what to do next. Never a stack trace. */
export function describeTeamsError(error: unknown): string {
  if (error instanceof GraphError) {
    if (error.status === HTTP_UNAUTHORIZED) return 'Your Microsoft session expired — sign in again.'
    if (error.status === HTTP_FORBIDDEN)
      return "Your school hasn't allowed this app to read Teams assignments yet. Ask IT to approve it (EduAssignments.ReadBasic)."
    if (error.status === null) return "Couldn't reach Microsoft. Check your connection and try again."
    return `Microsoft Teams didn't answer properly (${error.status}). Try again in a minute.`
  }
  const code =
    typeof error === 'object' && error !== null && 'errorCode' in error ? String((error as { errorCode: unknown }).errorCode) : ''
  if (code === 'user_cancelled') return 'Sign-in was cancelled.'
  if (code === 'popup_window_error' || code === 'empty_window_error')
    return 'Your browser blocked the Microsoft sign-in window. Allow pop-ups for this site and try again.'
  if (CONSENT_CODES.has(code))
    return 'Microsoft needs consent before sharing your assignments. Your school may need to approve the app first.'
  return 'Something went wrong talking to Microsoft Teams. Try again.'
}
