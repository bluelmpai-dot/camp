/** editing: the item to change. Without it, the form adds a new one. */
export interface FormProps<T = never> {
  readonly editing?: T
  readonly today: string
  /** Close without saving. */
  readonly onDone: () => void
  /** Saved: close and confirm with this message. */
  readonly onSaved: (message: string) => void
}

export function FormActions({ submitLabel, onCancel }: { submitLabel: string; onCancel: () => void }) {
  return (
    <div className="form-actions">
      <button type="button" className="btn btn-secondary pressable" onClick={onCancel}>
        Cancel
      </button>
      <button type="submit" className="btn btn-primary pressable">
        {submitLabel}
      </button>
    </div>
  )
}

export const SAVE_CHANGES = 'Save changes'
export const CHANGES_SAVED = 'Changes saved'

/** The submit label and the confirmation, for adding or for saving an edit. */
export function formCopy(editing: unknown, addLabel: string, addedMessage: string) {
  return editing === undefined ? { submit: addLabel, saved: addedMessage } : { submit: SAVE_CHANGES, saved: CHANGES_SAVED }
}
