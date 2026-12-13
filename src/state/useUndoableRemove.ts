import { useCallback, useMemo } from 'react'
import { useToast } from '../components/feedback/ToastProvider'
import { useStore } from './StoreProvider'

export interface UndoableRemove {
  readonly task: (id: string) => void
  readonly expense: (id: string) => void
  readonly event: (id: string) => void
  readonly session: (id: string) => void
}

/**
 * Deletes happen at once, with no "are you sure?", and a toast offers Undo
 * that puts the exact item back.
 */
export function useUndoableRemove(): UndoableRemove {
  const { state, dispatch } = useStore()
  const toast = useToast()

  const offerUndo = useCallback(
    (message: string, restore: () => void) => toast({ message, action: { label: 'Undo', run: restore } }),
    [toast],
  )

  const task = useCallback(
    (id: string) => {
      const item = state.tasks.find((t) => t.id === id)
      if (!item) return
      dispatch({ type: 'task/remove', id })
      offerUndo(`Deleted "${item.title}"`, () => dispatch({ type: 'task/add', task: item }))
    },
    [state.tasks, dispatch, offerUndo],
  )

  const expense = useCallback(
    (id: string) => {
      const item = state.expenses.find((e) => e.id === id)
      if (!item) return
      dispatch({ type: 'expense/remove', id })
      offerUndo(`Deleted ${item.note || item.category} expense`, () => dispatch({ type: 'expense/add', expense: item }))
    },
    [state.expenses, dispatch, offerUndo],
  )

  const event = useCallback(
    (id: string) => {
      const item = state.events.find((e) => e.id === id)
      if (!item) return
      dispatch({ type: 'event/remove', id })
      offerUndo(`Removed "${item.title}"`, () => dispatch({ type: 'event/add', event: item }))
    },
    [state.events, dispatch, offerUndo],
  )

  const session = useCallback(
    (id: string) => {
      const item = state.classes.find((c) => c.id === id)
      if (!item) return
      dispatch({ type: 'class/remove', id })
      offerUndo('Removed the class from your timetable', () => dispatch({ type: 'class/add', session: item }))
    },
    [state.classes, dispatch, offerUndo],
  )

  return useMemo(() => ({ task, expense, event, session }), [task, expense, event, session])
}
