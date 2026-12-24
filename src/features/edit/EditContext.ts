import { createContext, useContext } from 'react'

/** What is being edited. Items go by id, so the form always starts from what's stored now. */
export type EditTarget =
  { readonly kind: 'task' | 'expense' | 'event' | 'class' | 'course'; readonly id: string } | { readonly kind: 'budget' | 'sleep' }

export type OpenEdit = (target: EditTarget) => void

export const EditContext = createContext<OpenEdit | null>(null)

/** Opens the edit sheet for an item. */
export function useEdit(): OpenEdit {
  const open = useContext(EditContext)
  if (!open) throw new Error('useEdit must be used inside EditProvider')
  return open
}
