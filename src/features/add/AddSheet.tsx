import { useState, type ComponentType } from 'react'
import { useToast } from '../../components/feedback/ToastProvider'
import { Segmented } from '../../components/ui/Segmented'
import { Swap } from '../../components/ui/Swap'
import { Sheet } from '../../components/ui/Sheet'
import { focusOf, studies } from '../../domain/focus'
import { useStore } from '../../state/StoreProvider'
import { ADD_KINDS, STUDY_ONLY_KINDS, type AddKind } from './addKinds'
import type { FormProps } from './FormActions'
import { ClassForm, EventForm, ExpenseForm } from './LifeForms'
import { CourseForm, TaskForm } from './StudyForms'

const FORMS: Record<AddKind, ComponentType<FormProps>> = {
  Task: TaskForm,
  Expense: ExpenseForm,
  Event: EventForm,
  Class: ClassForm,
  Course: CourseForm,
}

interface Props {
  readonly open: boolean
  readonly initialKind: AddKind
  readonly today: string
  readonly onClose: () => void
}

function AddSheetBody({ initialKind, today, onClose }: Omit<Props, 'open'>) {
  const { state } = useStore()
  const forStudy = studies(focusOf(state.settings))
  const kinds = forStudy ? ADD_KINDS : ADD_KINDS.filter((k) => !STUDY_ONLY_KINDS.includes(k))
  const [kind, setKind] = useState<AddKind>(kinds.includes(initialKind) ? initialKind : kinds[0])
  const Form = FORMS[kind]
  const toast = useToast()
  const saved = (message: string) => {
    toast({ message })
    onClose()
  }
  return (
    <div className="add-sheet">
      <Segmented options={kinds} value={kind} onChange={setKind} label="What to add" />
      <Swap id={kind}>
        <Form today={today} onDone={onClose} onSaved={saved} />
      </Swap>
    </div>
  )
}

export function AddSheet({ open, initialKind, today, onClose }: Props) {
  return (
    <Sheet open={open} onClose={onClose} title="Add">
      <AddSheetBody key={initialKind} initialKind={initialKind} today={today} onClose={onClose} />
    </Sheet>
  )
}
