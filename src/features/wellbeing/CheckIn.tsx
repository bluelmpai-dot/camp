import { Card } from '../../components/ui/Card'
import { Icon, type IconName } from '../../components/ui/Icon'
import type { DayLog } from '../../domain/types'
import { logFor } from '../../domain/wellbeing'
import { useStore } from '../../state/StoreProvider'

const MOODS = ['Rough', 'Low', 'Okay', 'Good', 'Great'] as const
const SLEEP_STEP = 0.5
const SLEEP_MAX = 14
const EXERCISE_STEP = 15
const EXERCISE_MAX = 300
const WATER_MAX = 16

interface StepperProps {
  readonly icon: IconName
  readonly label: string
  readonly value: number
  readonly display: string
  readonly step: number
  readonly max: number
  readonly onChange: (value: number) => void
}

function Stepper({ icon, label, value, display, step, max, onChange }: StepperProps) {
  const noun = label.toLowerCase()
  return (
    <div className="stepper">
      <span className="stepper-label">
        <Icon name={icon} size={16} /> {label}
      </span>
      <div className="stepper-controls">
        <button
          type="button"
          className="icon-btn pressable"
          aria-label={`Less ${noun}`}
          disabled={value <= 0}
          onClick={() => onChange(Math.max(0, value - step))}
        >
          <Icon name="minus" size={14} />
        </button>
        <output className="stepper-value tabular" aria-live="polite" aria-label={`${label}: ${display}`}>
          {display}
        </output>
        <button
          type="button"
          className="icon-btn pressable"
          aria-label={`More ${noun}`}
          disabled={value >= max}
          onClick={() => onChange(Math.min(max, value + step))}
        >
          <Icon name="plus" size={14} />
        </button>
      </div>
    </div>
  )
}

export function CheckIn({ today }: { today: string }) {
  const { state, dispatch } = useStore()
  const log: DayLog = logFor(state.logs, today) ?? { date: today }
  const goal = state.settings.waterGoalGlasses
  const update = (patch: Omit<DayLog, 'date'>) => dispatch({ type: 'log/upsert', log: { date: today, ...patch } })

  const water = log.waterGlasses ?? 0
  const sleep = log.sleepHours ?? 0
  const exercise = log.exerciseMinutes ?? 0

  return (
    <Card area="checkin" icon="drop" title="Daily check-in" caption="Takes ten seconds">
      <div className="checkin">
        <Stepper
          icon="moon"
          label="Sleep"
          value={sleep}
          display={`${sleep}h`}
          step={SLEEP_STEP}
          max={SLEEP_MAX}
          onChange={(v) => update({ sleepHours: v })}
        />
        <Stepper
          icon="drop"
          label="Water"
          value={water}
          display={`${water}/${goal}`}
          step={1}
          max={WATER_MAX}
          onChange={(v) => update({ waterGlasses: v })}
        />
        <Stepper
          icon="run"
          label="Exercise"
          value={exercise}
          display={`${exercise}m`}
          step={EXERCISE_STEP}
          max={EXERCISE_MAX}
          onChange={(v) => update({ exerciseMinutes: v })}
        />
        <fieldset className="mood">
          <legend className="stepper-label">How are you feeling?</legend>
          <div className="mood-options">
            {MOODS.map((label, i) => (
              <button
                key={label}
                type="button"
                className="mood-option pressable"
                aria-pressed={log.mood === i + 1}
                onClick={() => update({ mood: i + 1 })}
              >
                <span className="mood-dot" data-level={i + 1} aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
        </fieldset>
      </div>
    </Card>
  )
}
