import { useState, type FormEvent } from 'react'
import { SelectField, TextField } from '../../components/ui/Field'
import { currencySymbol } from '../../domain/budget'
import { FOCUS_OPTIONS, focusOf, isFocus } from '../../domain/focus'
import type { Settings } from '../../domain/types'
import { useStore } from '../../state/StoreProvider'
import { SettingsSection } from './SettingsSection'

const CURRENCIES = ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'NZD', 'INR', 'JPY', 'SGD', 'MYR', 'ZAR'] as const
const LIMITS = { budget: 100_000, sleep: 14, water: 20, name: 40 } as const

type Draft = Record<'name' | 'focus' | 'currency' | 'weeklyBudget' | 'sleepGoalHours' | 'waterGoalGlasses', string>
type DraftErrors = Partial<Record<keyof Draft, string>>

function toDraft(s: Settings): Draft {
  return {
    name: s.name,
    focus: focusOf(s),
    currency: s.currency,
    weeklyBudget: String(s.weeklyBudget),
    sleepGoalHours: String(s.sleepGoalHours),
    waterGoalGlasses: String(s.waterGoalGlasses),
  }
}

export function validateSettings(d: Draft): { settings?: Settings; errors: DraftErrors } {
  const errors: DraftErrors = {}
  const num = (v: string) => (v.trim() === '' ? NaN : Number(v))
  const budget = num(d.weeklyBudget)
  const sleep = num(d.sleepGoalHours)
  const water = num(d.waterGoalGlasses)
  if (!d.name.trim()) errors.name = 'What should we call you?'
  if (!isFocus(d.focus)) errors.focus = 'Choose what you use CAMP for'
  if (!(budget > 0 && budget <= LIMITS.budget)) errors.weeklyBudget = 'Enter a weekly amount above zero'
  if (!(sleep > 0 && sleep <= LIMITS.sleep)) errors.sleepGoalHours = `Between 1 and ${LIMITS.sleep} hours`
  if (!(Number.isInteger(water) && water > 0 && water <= LIMITS.water)) errors.waterGoalGlasses = `Whole glasses, 1–${LIMITS.water}`
  if (Object.keys(errors).length > 0) return { errors }
  return {
    errors,
    settings: {
      name: d.name.trim().slice(0, LIMITS.name),
      focus: isFocus(d.focus) ? d.focus : undefined,
      currency: d.currency,
      weeklyBudget: budget,
      sleepGoalHours: sleep,
      waterGoalGlasses: water,
    },
  }
}

const sameDraft = (a: Draft, b: Draft) => (Object.keys(a) as (keyof Draft)[]).every((k) => a[k] === b[k])

export function PreferencesSection() {
  const { state, dispatch } = useStore()
  const saved = toDraft(state.settings)
  const [draft, setDraft] = useState<Draft>(saved)
  const [errors, setErrors] = useState<DraftErrors>({})
  const [justSaved, setJustSaved] = useState(false)
  const dirty = !sameDraft(draft, saved)

  const field = (key: keyof Draft) => ({
    value: draft[key],
    error: errors[key],
    onChange: (e: { target: { value: string } }) => {
      setJustSaved(false)
      setDraft((d) => ({ ...d, [key]: e.target.value }))
    },
  })

  const save = (e: FormEvent) => {
    e.preventDefault()
    const result = validateSettings(draft)
    setErrors(result.errors)
    if (!result.settings) return
    dispatch({ type: 'settings/update', settings: result.settings })
    setDraft(toDraft(result.settings))
    setJustSaved(true)
  }

  const discard = () => {
    setDraft(saved)
    setErrors({})
  }

  return (
    <SettingsSection
      id="preferences"
      description="What CAMP calls you, what you use it for, the money you plan around, and your daily goals. Grades and classes only show if you study."
    >
      <form className="form" noValidate onSubmit={save}>
        <div className="form-grid">
          <TextField label="Your name" autoComplete="given-name" maxLength={LIMITS.name} {...field('name')} />
          <SelectField label="I use CAMP for" {...field('focus')}>
            {FOCUS_OPTIONS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </SelectField>
          <SelectField label="Currency" {...field('currency')}>
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {`${c} — ${currencySymbol(c)}`}
              </option>
            ))}
          </SelectField>
          <TextField label="Weekly budget" type="number" inputMode="decimal" min={0} {...field('weeklyBudget')} />
          <TextField label="Sleep goal (hours)" type="number" inputMode="decimal" step="0.5" min={1} {...field('sleepGoalHours')} />
          <TextField label="Water goal (glasses)" type="number" inputMode="numeric" min={1} {...field('waterGoalGlasses')} />
        </div>
        <div className="form-actions settings-actions">
          <p className="t-caption settings-status" role="status">
            {justSaved ? 'Saved' : dirty ? 'Unsaved changes' : ''}
          </p>
          <button type="button" className="btn btn-secondary pressable" onClick={discard} disabled={!dirty}>
            Discard
          </button>
          <button type="submit" className="btn btn-primary pressable">
            Save
          </button>
        </div>
      </form>
    </SettingsSection>
  )
}
