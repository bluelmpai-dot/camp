import { TextField } from '../../components/ui/Field'
import { useStore } from '../../state/StoreProvider'
import { CHANGES_SAVED, FormActions, SAVE_CHANGES, type FormProps } from '../add/FormActions'
import { useFields } from '../add/useFields'
import { validateBudget } from '../add/validation'

export function BudgetForm({ onDone, onSaved }: FormProps) {
  const { state, dispatch } = useStore()
  const { currency, weeklyBudget } = state.settings
  const { bind, submit } = useFields({ weeklyBudget: String(weeklyBudget) })
  const save = (next: number) => {
    dispatch({ type: 'settings/update', settings: { weeklyBudget: next } })
    onSaved(CHANGES_SAVED)
  }

  return (
    <form className="form" noValidate onSubmit={submit(validateBudget, save)}>
      <TextField label={`Weekly budget (${currency})`} type="number" inputMode="decimal" min={0} step="any" {...bind('weeklyBudget')} />
      <FormActions submitLabel={SAVE_CHANGES} onCancel={onDone} />
    </form>
  )
}
