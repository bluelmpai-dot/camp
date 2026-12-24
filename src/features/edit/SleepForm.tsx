import { TextField } from '../../components/ui/Field'
import { formatShortDate } from '../../domain/time'
import { SLEEP_WINDOW_DAYS, sleepSeries, type SleepPoint } from '../../domain/wellbeing'
import { useStore } from '../../state/StoreProvider'
import { CHANGES_SAVED, FormActions, SAVE_CHANGES, type FormProps } from '../add/FormActions'
import { useFields } from '../add/useFields'
import { validateSleep } from '../add/validation'

/** The week's nights in one form. A blank night is one that wasn't logged. */
export function SleepForm({ today, onDone, onSaved }: FormProps) {
  const { state, dispatch } = useStore()
  const nights = sleepSeries(state.logs, today, SLEEP_WINDOW_DAYS)
  const { bind, submit } = useFields<Record<string, string>>(Object.fromEntries(nights.map((n) => [n.date, n.hours?.toString() ?? ''])))
  const save = (next: readonly SleepPoint[]) => {
    const before = new Map(nights.map((n) => [n.date, n.hours]))
    next
      .filter((n) => n.hours !== before.get(n.date))
      .forEach((n) => dispatch({ type: 'log/upsert', log: { date: n.date, sleepHours: n.hours ?? undefined } }))
    onSaved(CHANGES_SAVED)
  }

  return (
    <form className="form" noValidate onSubmit={submit(validateSleep, save)}>
      <div className="form-grid">
        {nights.map((n) => (
          <TextField
            key={n.date}
            label={n.date === today ? 'Today (hours)' : formatShortDate(n.date)}
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            placeholder="Not logged"
            {...bind(n.date)}
          />
        ))}
      </div>
      <FormActions submitLabel={SAVE_CHANGES} onCancel={onDone} />
    </form>
  )
}
