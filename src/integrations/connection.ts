import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

/**
 * One connection lifecycle shared by every provider (Teams, Google Calendar):
 * restore a cached sign-in, connect, sync on demand, disconnect. Providers plug
 * in a sign-in client and a sync function; the UI only ever sees ConnectionApi.
 */

export interface ConnectionAccount {
  readonly name: string
  readonly username: string
}

export interface ConnectionClient {
  /** False when this deployment has no app/client ID for the provider. */
  readonly configured: boolean
  /** True when a token can be refreshed without a click (so it's safe to sync on load). */
  readonly canRefreshSilently: boolean
  /** The previously connected account, if this device remembers one. */
  restore(): Promise<ConnectionAccount | null>
  signIn(): Promise<ConnectionAccount>
  /** Forget the account on this device. */
  signOut(): Promise<void>
  getToken(): Promise<string>
}

export type ConnectionStatus = 'idle' | 'connecting' | 'syncing'

export interface SyncSummary {
  readonly at: Date
  readonly imported: number
  readonly skipped: number
}

export interface ConnectionApi {
  readonly configured: boolean
  readonly account: ConnectionAccount | null
  readonly status: ConnectionStatus
  readonly error: string | null
  readonly lastSync: SyncSummary | null
  connect(): Promise<void>
  sync(): Promise<void>
  disconnect(): Promise<void>
}

export interface ConnectionOptions {
  readonly client: ConnectionClient
  /** Fetch and store the provider's data; resolves with what was imported. */
  readonly sync: (getToken: () => Promise<string>) => Promise<{ imported: number; skipped: number }>
  /** Remove everything this provider imported. */
  readonly clear: () => void
  readonly describeError: (error: unknown) => string
  /** Name used in console warnings. */
  readonly label: string
}

export function useConnection({ client, sync, clear, describeError, label }: ConnectionOptions): ConnectionApi {
  const [account, setAccount] = useState<ConnectionAccount | null>(null)
  const [status, setStatus] = useState<ConnectionStatus>('idle')
  const [error, setError] = useState<string | null>(null)
  const [lastSync, setLastSync] = useState<SyncSummary | null>(null)
  const busy = useRef(false)

  // Always call the latest sync/clear (they close over fresh app state) without re-creating callbacks.
  const handlers = useRef({ sync, clear, describeError })
  useEffect(() => {
    handlers.current = { sync, clear, describeError }
  }, [sync, clear, describeError])

  const runSync = useCallback(async () => {
    if (busy.current) return
    busy.current = true
    setStatus('syncing')
    setError(null)
    try {
      const result = await handlers.current.sync(() => client.getToken())
      setLastSync({ at: new Date(), ...result })
    } catch (e) {
      setError(handlers.current.describeError(e))
    } finally {
      busy.current = false
      setStatus('idle')
    }
  }, [client])

  useEffect(() => {
    if (!client.configured) return
    let cancelled = false
    client
      .restore()
      .then((restored) => {
        if (cancelled || !restored) return
        setAccount(restored)
        if (client.canRefreshSilently) void runSync()
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(handlers.current.describeError(e))
      })
    return () => {
      cancelled = true
    }
  }, [client, runSync])

  const connect = useCallback(async () => {
    setStatus('connecting')
    setError(null)
    try {
      setAccount(await client.signIn())
    } catch (e) {
      setError(handlers.current.describeError(e))
      setStatus('idle')
      return
    }
    setStatus('idle')
    await runSync()
  }, [client, runSync])

  const disconnect = useCallback(async () => {
    try {
      await client.signOut()
    } catch (e) {
      // Still forget locally: the person asked to disconnect.
      console.warn(`[student-dashboard] ${label} sign-out did not complete cleanly.`, e)
    }
    handlers.current.clear()
    setAccount(null)
    setLastSync(null)
    setError(null)
  }, [client, label])

  return useMemo(
    () => ({ configured: client.configured, account, status, error, lastSync, connect, sync: runSync, disconnect }),
    [client.configured, account, status, error, lastSync, connect, runSync, disconnect],
  )
}
