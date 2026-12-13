/** Minimal Microsoft Graph reader: bearer auth, JSON, paging, and nothing but graph.microsoft.com. */

export const GRAPH_ORIGIN = 'https://graph.microsoft.com'
const GRAPH_BASE = `${GRAPH_ORIGIN}/v1.0`
/** A school with thousands of assignments is fine; a runaway nextLink loop is not. */
const MAX_PAGES = 25

export class GraphError extends Error {
  override readonly name = 'GraphError'
  /** HTTP status, or null when the request never got a response. */
  readonly status: number | null

  constructor(message: string, status: number | null, options?: { cause?: unknown }) {
    super(message, options)
    this.status = status
  }
}

/** GET a Graph path ("/education/me/classes") or an absolute Graph URL (an @odata.nextLink). */
export type GraphGet = (pathOrUrl: string) => Promise<unknown>

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

function resolveGraphUrl(pathOrUrl: string): string {
  const url = pathOrUrl.startsWith('https://') ? pathOrUrl : `${GRAPH_BASE}${pathOrUrl}`
  // The token must never leave Microsoft Graph, even if a response points elsewhere.
  if (new URL(url).origin !== GRAPH_ORIGIN) throw new GraphError('Refused to send the Microsoft token to a non-Graph address.', null)
  return url
}

export function createGraphGet(getToken: () => Promise<string>, fetchImpl: typeof fetch = (input, init) => fetch(input, init)): GraphGet {
  return async (pathOrUrl) => {
    const url = resolveGraphUrl(pathOrUrl)
    const token = await getToken()
    let response: Response
    try {
      response = await fetchImpl(url, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } })
    } catch (cause) {
      throw new GraphError("Couldn't reach Microsoft. Check your connection and try again.", null, { cause })
    }
    if (!response.ok) throw new GraphError(`Microsoft Graph answered ${response.status}.`, response.status)
    return response.json()
  }
}

/** Follow @odata.nextLink until the collection is exhausted. */
export async function getAllPages(get: GraphGet, path: string): Promise<unknown[]> {
  const items: unknown[] = []
  let next: string | null = path
  for (let page = 0; next !== null && page < MAX_PAGES; page += 1) {
    const body: unknown = await get(next)
    if (!isRecord(body)) break
    if (Array.isArray(body.value)) items.push(...body.value)
    next = typeof body['@odata.nextLink'] === 'string' ? body['@odata.nextLink'] : null
  }
  return items
}
