import { GoogleApiError } from './googleApi'

const HTTP_UNAUTHORIZED = 401
const HTTP_FORBIDDEN = 403

const field = (error: unknown, key: string): string =>
  typeof error === 'object' && error !== null && key in error ? String((error as Record<string, unknown>)[key]) : ''

/** One plain sentence telling the person what happened and what to do next. Never a stack trace. */
export function describeGoogleError(error: unknown): string {
  if (error instanceof GoogleApiError) {
    if (error.status === HTTP_UNAUTHORIZED) return 'Your Google session expired — sign in again.'
    if (error.status === HTTP_FORBIDDEN)
      return "Google didn't allow access to your calendar. Disconnect, reconnect, and allow calendar access."
    if (error.status === null) return "Couldn't reach Google. Check your connection and try again."
    return `Google Calendar didn't answer properly (${error.status}). Try again in a minute.`
  }
  const type = field(error, 'type')
  if (type === 'popup_closed' || field(error, 'error') === 'access_denied') return 'Sign-in was cancelled.'
  if (type === 'popup_failed_to_open') return 'Your browser blocked the Google sign-in window. Allow pop-ups for this site and try again.'
  if (field(error, 'code') === 'scope_not_granted')
    return 'Google Calendar needs calendar access to sync. Connect again and tick the calendar box.'
  return 'Something went wrong talking to Google Calendar. Try again.'
}
