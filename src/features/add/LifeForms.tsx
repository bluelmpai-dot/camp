import { SelectField, TextField } from '../../components/ui/Field'
import { EVENT_KINDS, EXPENSE_CATEGORIES, SESSION_KINDS, type ClassSession, type Expense, type LifeEvent } from '../../domain/types'
import { useStore } from '../../state/StoreProvider'
import { formCopy, FormActions, type FormProps } from './FormActions'
import { useFields } from './useFields'
import { validateClass, validateEvent, validateExpense } from './validation'

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const

const expenseFields = (e: Expense | undefined, today: string) =>
  e
    ? { amount: String(e.amount), category: e.category, note: e.note, date: e.date }
    : { amount: '', category: 'Food', note: '', date: today }

export function ExpenseForm({ editing, today, onDone, onSaved }: FormProps<Expense>) {
  const { state, dispatch } = useStore()
  const { bind, submit } = useFields(expenseFields(editing, today))
  const copy = formCopy(editing, 'Log expense', 'Expense added')
  const save = (expense: Expense) => {
    dispatch(editing ? { type: 'expense/update', expense: { ...expense, id: editing.id } } : { type: 'expense/add', expense })
    onSaved(copy.saved)
  }

  return (
    <form className="form" noValidate onSubmit={submit(validateExpense, save)}>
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
      <FormActions submitLabel={copy.submit} onCancel={onDone} />
    </form>
  )
}

const eventFields = (e: LifeEvent | undefined, today: string) =>
  e
    ? { title: e.title, date: e.date, start: e.start, end: e.end, location: e.location, kind: e.kind }
    : { title: '', date: today, start: '18:00', end: '19:00', location: '', kind: 'Social' }

export function EventForm({ editing, today, onDone, onSaved }: FormProps<LifeEvent>) {
  const { dispatch } = useStore()
  const { bind, submit } = useFields(eventFields(editing, today))
  const save = (event: LifeEvent) => {
    dispatch(editing ? { type: 'event/update', event: { ...event, id: editing.id } } : { type: 'event/add', event })
    onSaved(formCopy(editing, '', `Added "${event.title}"`).saved)
  }

  return (
    <form className="form" noValidate onSubmit={submit(validateEvent, save)}>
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
      <FormActions submitLabel={formCopy(editing, 'Add to schedule', '').submit} onCancel={onDone} />
    </form>
  )
}

const classFields = (c: ClassSession | undefined, firstCourse: string) =>
  c
    ? { courseId: c.courseId, weekday: String(c.weekday), start: c.start, end: c.end, location: c.location, kind: c.kind }
    : { courseId: firstCourse, weekday: '1', start: '09:00', end: '10:00', location: '', kind: 'Lecture' }

export function ClassForm({ editing, onDone, onSaved }: FormProps<ClassSession>) {
  const { state, dispatch } = useStore()
  const { bind, submit } = useFields(classFields(editing, state.courses[0]?.id ?? ''))
  const copy = formCopy(editing, 'Add to timetable', 'Class added to your timetable')
  const save = (session: ClassSession) => {
    dispatch(editing ? { type: 'class/update', session: { ...session, id: editing.id } } : { type: 'class/add', session })
    onSaved(copy.saved)
  }

  if (state.courses.length === 0) return <p className="empty">Add a course first, then put its classes on your timetable.</p>

  return (
    <form className="form" noValidate onSubmit={submit((v) => validateClass(v, state.courses), save)}>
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
      <FormActions submitLabel={copy.submit} onCancel={onDone} />
    </form>
  )
}
