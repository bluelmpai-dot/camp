import { createContext, useContext, useEffect, useReducer, type Dispatch, type ReactNode } from 'react'
import { createDemoState } from '../domain/seed'
import type { AppState } from '../domain/types'
import { loadState, saveState, type KeyValueStorage } from './persistence'
import { reducer, type Action } from './reducer'

interface Store {
  readonly state: AppState
  readonly dispatch: Dispatch<Action>
}

const StoreContext = createContext<Store | null>(null)

function browserStorage(): KeyValueStorage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null
  } catch {
    return null // storage can be blocked (privacy mode, sandboxed iframe)
  }
}

interface Props {
  readonly children: ReactNode
  /** Override for tests; defaults to stored data, then demo data. */
  readonly initialState?: AppState
}

export function StoreProvider({ children, initialState }: Props) {
  const [state, dispatch] = useReducer(reducer, undefined, () => {
    if (initialState) return initialState
    const storage = browserStorage()
    return (storage && loadState(storage)) ?? createDemoState(new Date())
  })

  useEffect(() => {
    const storage = browserStorage()
    if (storage) saveState(storage, state)
  }, [state])

  return <StoreContext.Provider value={{ state, dispatch }}>{children}</StoreContext.Provider>
}

export function useStore(): Store {
  const store = useContext(StoreContext)
  if (!store) throw new Error('useStore must be used inside <StoreProvider>')
  return store
}
