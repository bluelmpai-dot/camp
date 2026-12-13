/** Minimal Google API reader: bearer auth, JSON, and nothing but www.googleapis.com. */

export const GOOGLE_API_ORIGIN = 'https://www.googleapis.com'

export class GoogleApiError extends Error {
  override readonly name = 'GoogleApiError'
  /** HTTP status, or null when the request never got a response. */
  readonly status: number | null

  constructor(message: string, status: number | null, options?: { cause?: unknown }) {
    super(message, options)
    this.status = status
  }
}

/** GET an absolute googleapis.com URL and return its parsed JSON. */
export type GoogleGet = (url: string) => Promise<unknown>

export function createGoogleGet(getToken: () => Promise<string>, fetchImpl: typeof fetch = (input, init) => fetch(input, init)): GoogleGet {
  return async (url) => {
    // The token must never leave Google's API host, whatever a response says.
    if (new URL(url).origin !== GOOGLE_API_ORIGIN)
      throw new GoogleApiError('Refused to send the Google token to a non-Google address.', null)
    const token = await getToken()
    let response: Response
    try {
      response = await fetchImpl(url, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } })
    } catch (cause) {
      throw new GoogleApiError("Couldn't reach Google.", null, { cause })
    }
    if (!response.ok) throw new GoogleApiError(`Google answered ${response.status}.`, response.status)
    return response.json()
  }
}
