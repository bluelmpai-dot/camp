import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { toISODate } from '../domain/time'
import { useStore } from '../state/StoreProvider'
import { useConnection, type ConnectionApi, type ConnectionClient } from './connection'
import { fetchGoogleEvents } from './google/calendar'
import { describeGoogleError } from './google/errors'
import { describeOutlookError } from './outlook/errors'
import { fetchInbox, type Inbox } from './outlook/inbox'
import { createGoogleGet } from './google/googleApi'
import { fetchTeamsTasks } from './teams/assignments'
import { describeTeamsError } from './teams/errors'
import { createGraphGet } from './teams/graph'

export interface OutlookApi extends ConnectionApi {
  /** The newest mail, in memory only; null until the first sync. */
  readonly inbox: Inbox | null
}

interface Connections {
  readonly teams: ConnectionApi
  readonly google: ConnectionApi
  readonly outlook: OutlookApi
}

const ConnectionsContext = createContext<Connections | null>(null)

interface ConnectionsProviderProps {
  readonly teamsClient: ConnectionClient
  readonly googleClient: ConnectionClient
  readonly outlookClient: ConnectionClient
  readonly children: ReactNode
}

/** Owns every outside connection: Teams assignments → tasks, Google Calendar → schedule events, Outlook → inbox. */
export function ConnectionsProvider({ teamsClient, googleClient, outlookClient, children }: ConnectionsProviderProps) {
  const { state, dispatch } = useStore()
  const [inbox, setInbox] = useState<Inbox | null>(null)

  const syncTeams = useCallback(
    async (getToken: () => Promise<string>) => {
      const result = await fetchTeamsTasks(createGraphGet(getToken), state.courses)
      dispatch({ type: 'tasks/sync', provider: 'teams', tasks: result.tasks })
      return { imported: result.tasks.length, skipped: result.skipped }
    },
    [state.courses, dispatch],
  )
  const clearTeams = useCallback(() => dispatch({ type: 'tasks/sync', provider: 'teams', tasks: [] }), [dispatch])

  const syncGoogle = useCallback(
    async (getToken: () => Promise<string>) => {
      const schedule = { courses: state.courses, classes: state.classes }
      const result = await fetchGoogleEvents(createGoogleGet(getToken), schedule, toISODate(new Date()))
      dispatch({ type: 'events/sync', provider: 'google', events: result.events })
      return { imported: result.events.length, skipped: result.skipped }
    },
    [state.courses, state.classes, dispatch],
  )
  const clearGoogle = useCallback(() => dispatch({ type: 'events/sync', provider: 'google', events: [] }), [dispatch])

  const teams = useConnection({
    client: teamsClient,
    sync: syncTeams,
    clear: clearTeams,
    describeError: describeTeamsError,
    label: 'Microsoft',
  })
  const google = useConnection({
    client: googleClient,
    sync: syncGoogle,
    clear: clearGoogle,
    describeError: describeGoogleError,
    label: 'Google',
  })

  const syncOutlook = useCallback(async (getToken: () => Promise<string>) => {
    const next = await fetchInbox(createGraphGet(getToken))
    setInbox(next)
    return { imported: next.messages.length, skipped: 0 }
  }, [])
  const clearOutlook = useCallback(() => setInbox(null), [])
  const outlookConnection = useConnection({
    client: outlookClient,
    sync: syncOutlook,
    clear: clearOutlook,
    describeError: describeOutlookError,
    label: 'Outlook',
  })
  const outlook = useMemo(() => ({ ...outlookConnection, inbox }), [outlookConnection, inbox])

  const value = useMemo(() => ({ teams, google, outlook }), [teams, google, outlook])
  return <ConnectionsContext.Provider value={value}>{children}</ConnectionsContext.Provider>
}

function useConnections(): Connections {
  const value = useContext(ConnectionsContext)
  if (!value) throw new Error('Connections must be used inside <ConnectionsProvider>')
  return value
}

export const useTeams = (): ConnectionApi => useConnections().teams
export const useGoogleCalendar = (): ConnectionApi => useConnections().google
export const useOutlook = (): OutlookApi => useConnections().outlook
