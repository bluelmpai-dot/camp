import { SelectField, TextField } from '../../components/ui/Field'
import { EVENT_KINDS, EXPENSE_CATEGORIES, SESSION_KINDS } from '../../domain/types'
import { useStore } from '../../state/StoreProvider'
import { FormActions, type FormProps } from './FormActions'
import { useFields } from './useFields'
import { validateClass, validateEvent, validateExpense } from './validation'

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const

export function ExpenseForm({ today, onDone, onSaved }: FormProps) {
  const { state, dispatch } = useStore()
  const { bind, submit } = useFields({ amount: '', category: 'Food', note: '', date: today })

  return (
    <form
      className="form"
      noValidate
      onSubmit={submit(validateExpense, (expense) => (dispatch({ type: 'expense/add', expense }), onSaved('Expense added')))}
    >
      <TextField
        label={`Amount (${state.settings.currency})`}
        type="number"
        inputMode="decimal"
        min={0}
        step="0.01"
        placeholder="0.00"
        {...bind('amount')}
      />
      <div className="form-grid">
        <SelectField label="Category" {...bind('category')}>
          {EXPENSE_CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </SelectField>
        <TextField label="Date" type="date" {...bind('date')} />
        <TextField className="full" label="Note (optional)" placeholder="e.g. Lunch with Sam" autoComplete="off" {...bind('note')} />
      </div>
      <FormActions submitLabel="Log expense" onCancel={onDone} />
    </form>
  )
}

export function EventForm({ today, onDone, onSaved }: FormProps) {
  const { dispatch } = useStore()
  const { bind, submit } = useFields({ title: '', date: today, start: '18:00', end: '19:00', location: '', kind: 'Social' })

  return (
    <form
      className="form"
      noValidate
      onSubmit={submit(validateEvent, (event) => (dispatch({ type: 'event/add', event }), onSaved(`Added "${event.title}"`)))}
    >
      <TextField label="What's happening?" placeholder="e.g. Shift at the café" autoComplete="off" {...bind('title')} />
      <div className="form-grid">
        <SelectField label="Type" {...bind('kind')}>
          {EVENT_KINDS.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </SelectField>
        <TextField label="Date" type="date" {...bind('date')} />
        <TextField label="Starts" type="time" {...bind('start')} />
        <TextField label="Ends" type="time" {...bind('end')} />
        <TextField className="full" label="Where (optional)" autoComplete="off" {...bind('location')} />
      </div>
      <FormActions submitLabel="Add to schedule" onCancel={onDone} />
    </form>
  )
}

export function ClassForm({ onDone, onSaved }: FormProps) {
  const { state, dispatch } = useStore()
  const { bind, submit } = useFields({
    courseId: state.courses[0]?.id ?? '',
    weekday: '1',
    start: '09:00',
    end: '10:00',
    location: '',
    kind: 'Lecture',
  })

  if (state.courses.length === 0) return <p className="empty">Add a course first, then put its classes on your timetable.</p>

  return (
    <form
      className="form"
      noValidate
      onSubmit={submit(
        (v) => validateClass(v, state.courses),
        (session) => (dispatch({ type: 'class/add', session }), onSaved('Class added to your timetable')),
      )}
    >
      <div className="form-grid">
        <SelectField className="full" label="Course" {...bind('courseId')}>
          {state.courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code} — {c.name}
            </option>
          ))}
        </SelectField>
        <SelectField label="Every" {...bind('weekday')}>
          {WEEKDAYS.map((d, i) => (
            <option key={d} value={i}>
              {d}
            </option>
          ))}
        </SelectField>
        <SelectField label="Type" {...bind('kind')}>
          {SESSION_KINDS.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </SelectField>
        <TextField label="Starts" type="time" {...bind('start')} />
        <TextField label="Ends" type="time" {...bind('end')} />
        <TextField className="full" label="Room (optional)" autoComplete="off" {...bind('location')} />
      </div>
      <FormActions submitLabel="Add to timetable" onCancel={onDone} />
    </form>
  )
}
