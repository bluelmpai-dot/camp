import { SelectField, TextField } from '../../components/ui/Field'
import { defaultTaskKind, focusOf, studies, TASK_PLACEHOLDER, taskKindsFor } from '../../domain/focus'
import { useStore } from '../../state/StoreProvider'
import { FormActions, type FormProps } from './FormActions'
import { useFields } from './useFields'
import { validateAssessment, validateCourse, validateTask } from './validation'

export function TaskForm({ today, onDone, onSaved }: FormProps) {
  const { state, dispatch } = useStore()
  const focus = focusOf(state.settings)
  const { bind, submit } = useFields({ title: '', courseId: '', kind: defaultTaskKind(focus), date: today, time: '23:59' })

  return (
    <form
      className="form"
      noValidate
      onSubmit={submit(validateTask, (task) => (dispatch({ type: 'task/add', task }), onSaved(`Added "${task.title}"`)))}
    >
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
          {taskKindsFor(focus).map((k) => (
            <option key={k}>{k}</option>
          ))}
        </SelectField>
        <TextField label="Due date" type="date" {...bind('date')} />
        <TextField label="Due time" type="time" {...bind('time')} />
      </div>
      <FormActions submitLabel="Add task" onCancel={onDone} />
    </form>
  )
}

export function GradeForm({ onDone, onSaved }: FormProps) {
  const { state, dispatch } = useStore()
  const { bind, submit } = useFields({ courseId: state.courses[0]?.id ?? '', title: '', weight: '', score: '' })

  if (state.courses.length === 0) return <p className="empty">Add a course first, then record its marks.</p>

  return (
    <form
      className="form"
      noValidate
      onSubmit={submit(
        (v) => validateAssessment(v, state),
        (assessment) => (dispatch({ type: 'assessment/add', assessment }), onSaved('Grade added')),
      )}
    >
      <SelectField label="Course" {...bind('courseId')}>
        {state.courses.map((c) => (
          <option key={c.id} value={c.id}>
            {c.code} — {c.name}
          </option>
        ))}
      </SelectField>
      <TextField label="Assessment" placeholder="e.g. Quiz 3" autoComplete="off" {...bind('title')} />
      <div className="form-grid">
        <TextField label="Weight (% of final grade)" type="number" inputMode="decimal" min={0} max={100} step="any" {...bind('weight')} />
        <TextField
          label="Score (%) — blank if not marked"
          type="number"
          inputMode="decimal"
          min={0}
          max={100}
          step="any"
          {...bind('score')}
        />
      </div>
      <FormActions submitLabel="Save mark" onCancel={onDone} />
    </form>
  )
}

export function CourseForm({ onDone, onSaved }: FormProps) {
  const { state, dispatch } = useStore()
  const { bind, submit } = useFields({ code: '', name: '', credits: '3', target: '80' })

  return (
    <form
      className="form"
      noValidate
      onSubmit={submit(
        (v) => validateCourse(v, state.courses),
        (course) => (dispatch({ type: 'course/add', course }), onSaved(`Added ${course.code}`)),
      )}
    >
      <div className="form-grid">
        <TextField label="Code" placeholder="e.g. BIO110" autoComplete="off" {...bind('code')} />
        <TextField label="Credits" type="number" inputMode="decimal" min={0} step="0.5" {...bind('credits')} />
        <TextField className="full" label="Course name" placeholder="e.g. Cell Biology" {...bind('name')} />
        <TextField className="full" label="Target grade (%)" type="number" inputMode="numeric" min={1} max={100} {...bind('target')} />
      </div>
      <FormActions submitLabel="Add course" onCancel={onDone} />
    </form>
  )
}
