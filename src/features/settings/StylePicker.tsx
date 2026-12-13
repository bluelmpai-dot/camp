import { useId } from 'react'
import { useTheme } from '../../theme/ThemeProvider'
import type { ThemeStyle } from '../../theme/theme'

interface StyleOption {
  readonly id: ThemeStyle
  readonly name: string
  readonly detail: string
}

export const STYLE_OPTIONS: readonly StyleOption[] = [
  { id: 'camp', name: 'CAMP', detail: 'Greys and soft white, all mono' },
  { id: 'blue', name: 'Blue', detail: 'Cool slate with a cobalt accent' },
  { id: 'pink', name: 'Pink', detail: 'Soft blush with a raspberry accent' },
]

/** A tiny board drawn in the style's own colours, so each choice previews itself. */
function Swatch() {
  return (
    <span className="style-swatch" aria-hidden="true">
      <span className="style-swatch-bar" />
      <span className="style-swatch-tile">
        <span className="style-swatch-heading" />
        <span className="style-swatch-line" />
        <span className="style-swatch-line style-swatch-line-short" />
      </span>
      <span className="style-swatch-tile style-swatch-accent" />
    </span>
  )
}

/** Real radio buttons: arrow keys move between styles, and each one applies as soon as it is picked. */
export function StylePicker() {
  const { style, setStyle } = useTheme()
  const labelId = useId()
  const name = useId()
  return (
    <div className="style-picker">
      <p className="field-label" id={labelId}>
        Style
      </p>
      <div className="style-options" role="radiogroup" aria-labelledby={labelId}>
        {STYLE_OPTIONS.map((o) => (
          <label key={o.id} className="style-option pressable" data-preview={o.id}>
            <input className="sr-only" type="radio" name={name} value={o.id} checked={style === o.id} onChange={() => setStyle(o.id)} />
            <Swatch />
            <span className="style-option-text">
              <span className="style-option-name">{o.name}</span>
              <span className="t-caption">{o.detail}</span>
            </span>
          </label>
        ))}
      </div>
    </div>
  )
}
