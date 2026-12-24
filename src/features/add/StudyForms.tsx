import { SelectField, TextField } from '../../components/ui/Field'
import { defaultTaskKind, focusOf, studies, TASK_PLACEHOLDER, taskKindsFor } from '../../domain/focus'
import type { Course, Task } from '../../domain/types'
import { useStore } from '../../state/StoreProvider'
import { formCopy, FormActions, type FormProps } from './FormActions'
import { useFields } from './useFields'
import { validateCourse, validateTask } from './validation'

const DATE_LENGTH = 10
const TIME_START = 11
const TIME_END = 16

const taskFields = (t: Task | undefined, today: string, kind: string) =>
  t
    ? {
        title: t.title,
        courseId: t.courseId ?? '',
        kind: t.kind,
        date: t.due.slice(0, DATE_LENGTH),
        time: t.due.slice(TIME_START, TIME_END),
      }
    : { title: '', courseId: '', kind, date: today, time: '23:59' }

export function TaskForm({ editing, today, onDone, onSaved }: FormProps<Task>) {
  const { state, dispatch } = useStore()
  const focus = focusOf(state.settings)
  const { bind, submit } = useFields(taskFields(editing, today, defaultTaskKind(focus)))
  const kinds = taskKindsFor(focus)
  // An edited task keeps its kind even if this focus doesn't list it
  const kindOptions = editing && !kinds.includes(editing.kind) ? [...kinds, editing.kind] : kinds
  const save = (task: Task) => {
    // Editing keeps what the form doesn't show: whether it's done, and where it came from
    dispatch(
      editing ? { type: 'task/update', task: { ...editing, ...task, id: editing.id, done: editing.done } } : { type: 'task/add', task },
    )
    onSaved(formCopy(editing, '', `Added "${task.title}"`).saved)
  }

  return (
    <form className="form" noValidate onSubmit={submit(validateTask, save)}>
      <TextField label="What needs doing?" placeholder={TASK_PLACEHOLDER[focus]} autoComplete="off" {...bind('title')} />
      <div className="form-grid">
        {studies(focus) && (
          <SelectField label="Course" {...bind('courseId')}>
            <option value="">No course</option>
            {state.courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} — {c.name}
              </option>
            ))}
          </SelectField>
        )}
        <SelectField label="Type" {...bind('kind')}>
          {kindOptions.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </SelectField>
        <TextField label="Due date" type="date" {...bind('date')} />
        <TextField label="Due time" type="time" {...bind('time')} />
      </div>
      <FormActions submitLabel={formCopy(editing, 'Add task', '').submit} onCancel={onDone} />
    </form>
  )
}

export function CourseForm({ editing, onDone, onSaved }: FormProps<Course>) {
  const { state, dispatch } = useStore()
  const { bind, submit } = useFields({ code: editing?.code ?? '', name: editing?.name ?? '' })
  const save = (course: Course) => {
    // Editing keeps the course's colour, so its classes and tasks keep matching
    dispatch(
      editing ? { type: 'course/update', course: { ...editing, code: course.code, name: course.name } } : { type: 'course/add', course },
    )
    onSaved(formCopy(editing, '', `Added ${course.code}`).saved)
  }

  return (
    <form className="form" noValidate onSubmit={submit((v) => validateCourse(v, state.courses, editing?.id), save)}>
      <div className="form-grid">
        <TextField label="Code" placeholder="e.g. BIO110" autoComplete="off" {...bind('code')} />
        <TextField label="Course name" placeholder="e.g. Cell Biology" {...bind('name')} />
      </div>
      <FormActions submitLabel={formCopy(editing, 'Add course', '').submit} onCancel={onDone} />
    </form>
  )
}
