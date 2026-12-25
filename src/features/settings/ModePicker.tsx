import { THEME_PREFERENCES, type ThemePreference } from '../../theme/theme'
import { useTheme } from '../../theme/ThemeProvider'

const LABEL: Record<ThemePreference, string> = { system: 'System', light: 'Light', dark: 'Dark' }

/** A tiny board in one mode's colours. */
function Preview({ mode }: { readonly mode: 'light' | 'dark' }) {
  return (
    <span className="mode-preview" data-mode={mode}>
      <span className="mode-preview-lead" />
      <span className="mode-preview-tile" />
      <span className="mode-preview-tile" />
    </span>
  )
}

/** Applies instantly, no Save needed, so the person sees the change as they pick it. */
export function ModePicker() {
  const { preference, setPreference } = useTheme()
  return (
    <div className="mode-picker" role="group" aria-label="Appearance">
      {THEME_PREFERENCES.map((mode) => (
        <button
          key={mode}
          type="button"
          className="mode-option pressable"
          aria-pressed={mode === preference}
          onClick={() => setPreference(mode)}
        >
          <span className="mode-screen" aria-hidden="true">
            {mode !== 'dark' && <Preview mode="light" />}
            {mode !== 'light' && <Preview mode="dark" />}
          </span>
          {LABEL[mode]}
        </button>
      ))}
    </div>
  )
}
