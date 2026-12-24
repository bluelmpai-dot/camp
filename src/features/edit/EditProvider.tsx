import { useCallback, useState, type ReactNode } from 'react'
import { useToast } from '../../components/feedback/ToastProvider'
import { Sheet } from '../../components/ui/Sheet'
import { EditContext, type EditTarget } from './EditContext'
import { EditForm } from './EditForm'

const TITLES: Record<EditTarget['kind'], string> = {
  task: 'Edit task',
  expense: 'Edit expense',
  event: 'Edit event',
  class: 'Edit class',
  course: 'Edit course',
  budget: 'Edit budget',
  sleep: 'Edit sleep',
}

const keyOf = (target: EditTarget) => ('id' in target ? `${target.kind}:${target.id}` : target.kind)

/** One edit sheet for the whole board; anything inside can open it with useEdit(). */
export function EditProvider({ today, children }: { today: string; children: ReactNode }) {
  const [target, setTarget] = useState<EditTarget | null>(null)
  const toast = useToast()
  const close = useCallback(() => setTarget(null), [])
  const saved = useCallback(
    (message: string) => {
      toast({ message })
      setTarget(null)
    },
    [toast],
  )

  return (
    <EditContext value={setTarget}>
      {children}
      <Sheet open={target !== null} onClose={close} title={target ? TITLES[target.kind] : ''}>
        {target && <EditForm key={keyOf(target)} target={target} today={today} onDone={close} onSaved={saved} />}
      </Sheet>
    </EditContext>
  )
}
