export interface FormProps {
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
