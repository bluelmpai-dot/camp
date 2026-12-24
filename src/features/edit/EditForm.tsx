import type { ReactNode } from 'react'
import type { AppState } from '../../domain/types'
import { useStore } from '../../state/StoreProvider'
import type { FormProps } from '../add/FormActions'
import { ClassForm, EventForm, ExpenseForm } from '../add/LifeForms'
import { CourseForm, TaskForm } from '../add/StudyForms'
import { BudgetForm } from './BudgetForm'
import type { EditTarget } from './EditContext'
import { SleepForm } from './SleepForm'

const byId = <T extends { readonly id: string }>(items: readonly T[], id: string) => items.find((x) => x.id === id)

function formFor(target: EditTarget, state: AppState, form: FormProps): ReactNode {
  switch (target.kind) {
    case 'task': {
      const item = byId(state.tasks, target.id)
      return item && <TaskForm {...form} editing={item} />
    }
    case 'expense': {
      const item = byId(state.expenses, target.id)
      return item && <ExpenseForm {...form} editing={item} />
    }
    case 'event': {
      const item = byId(state.events, target.id)
      return item && <EventForm {...form} editing={item} />
    }
    case 'class': {
      const item = byId(state.classes, target.id)
      return item && <ClassForm {...form} editing={item} />
    }
    case 'course': {
      const item = byId(state.courses, target.id)
      return item && <CourseForm {...form} editing={item} />
    }
    case 'budget':
      return <BudgetForm {...form} />
    case 'sleep':
      return <SleepForm {...form} />
  }
}

export function EditForm({ target, ...form }: FormProps & { readonly target: EditTarget }) {
  const { state } = useStore()

  return <div className="edit-sheet">{formFor(target, state, form) ?? <p className="empty">This was deleted.</p>}</div>
}
