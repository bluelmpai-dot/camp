import { FOCUS_OPTIONS, focusOf, type Focus } from '../../domain/focus'
import { useStore } from '../../state/StoreProvider'

/** The welcome stop's one question. It saves as you pick, so the rest of the tour already speaks your language. */
export function FocusPicker() {
  const { state, dispatch } = useStore()
  const current = focusOf(state.settings)
  const pick = (focus: Focus) => dispatch({ type: 'settings/update', settings: { focus } })

  return (
    <fieldset className="tour-focus">
      <legend className="t-caption">I'll use CAMP for</legend>
      <div className="tour-focus-options">
        {FOCUS_OPTIONS.map((o) => (
          <label key={o.id} className="tour-focus-option">
            <input type="radio" name="tour-focus" value={o.id} checked={current === o.id} onChange={() => pick(o.id)} />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
