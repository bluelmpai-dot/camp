import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Icon } from '../ui/Icon'

/** Long enough to read and reach Undo; pauses while the pointer or focus is on the toast. */
export const TOAST_MS = 5000
export const TOAST_WITH_ACTION_MS = 7000

export interface ToastAction {
  readonly label: string
  readonly run: () => void
}

export interface Toast {
  readonly message: string
  readonly action?: ToastAction
}

interface Shown extends Toast {
  readonly id: number
}

type Show = (toast: Toast) => void

const ToastContext = createContext<Show | null>(null)

/** Confirms what just happened (and offers Undo) without moving focus or covering work. */
export function ToastProvider({ children }: { readonly children: ReactNode }) {
  const [toast, setToast] = useState<Shown | null>(null)
  const nextId = useRef(0)
  const show = useCallback<Show>((t) => {
    nextId.current += 1
    setToast({ ...t, id: nextId.current })
  }, [])
  const dismiss = useCallback(() => setToast(null), [])
  const value = useMemo(() => show, [show])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-region" role="status" aria-live="polite">
        {toast && <ToastView key={toast.id} toast={toast} onDismiss={dismiss} />}
      </div>
    </ToastContext.Provider>
  )
}

function ToastView({ toast, onDismiss }: { readonly toast: Toast; readonly onDismiss: () => void }) {
  const [paused, setPaused] = useState(false)
  useEffect(() => {
    if (paused) return
    const timer = window.setTimeout(onDismiss, toast.action ? TOAST_WITH_ACTION_MS : TOAST_MS)
    return () => window.clearTimeout(timer)
  }, [paused, toast.action, onDismiss])

  const act = () => {
    toast.action?.run()
    onDismiss()
  }

  return (
    <div
      className="toast"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <span className="toast-message">{toast.message}</span>
      {toast.action && (
        <button type="button" className="toast-action pressable" onClick={act}>
          {toast.action.label}
        </button>
      )}
      <button type="button" className="toast-close pressable" aria-label="Dismiss" onClick={onDismiss}>
        <Icon name="close" size={14} />
      </button>
    </div>
  )
}

/** Shows a toast. Outside a provider (some isolated tests) it does nothing. */
export function useToast(): Show {
  return useContext(ToastContext) ?? noop
}

const noop: Show = () => {}
