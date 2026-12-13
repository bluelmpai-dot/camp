import { SETTINGS_SECTIONS, type SettingsSectionId } from '../../app/route'
import { ErrorBoundary } from '../../components/ErrorBoundary'
import { Icon } from '../../components/ui/Icon'
import { AccountSection } from './AccountSection'
import { DataSection } from './DataSection'
import { PreferencesSection } from './PreferencesSection'
import { AboutSection, AppearanceSection, ConnectionsSection, ShortcutsSection } from './SettingsSections'

interface Props {
  readonly current: SettingsSectionId
  readonly onSection: (id: SettingsSectionId) => void
  readonly onBack: () => void
  /** Replays the first-run guide on the dashboard. */
  readonly onTour: () => void
}

/** The sheet's index: a ruled column on wide screens, a row of tabs that scrolls sideways on phones. */
function SettingsNav({ current, onSection, onBack }: Props) {
  return (
    <nav className="settings-nav" aria-label="Settings sections">
      <button type="button" className="settings-nav-back pressable" onClick={onBack}>
        <Icon name="chevronLeft" size={15} />
        <span>Back to dashboard</span>
      </button>
      <ul className="settings-nav-list">
        {SETTINGS_SECTIONS.map((s, i) => (
          <li key={s.id}>
            <button
              type="button"
              className="settings-nav-item pressable"
              aria-current={s.id === current ? 'location' : undefined}
              onClick={() => onSection(s.id)}
            >
              <span className="settings-nav-number" aria-hidden="true">
                {String(i + 1).padStart(2, '0')}
              </span>
              <span>{s.label}</span>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  )
}

export function SettingsPage(props: Props) {
  return (
    <main id="main" className="page settings-page" aria-labelledby="settings-title">
      <div className="page-intro">
        <p className="t-caption page-intro-date">Your account and this device</p>
        <h1 className="page-intro-title" id="settings-title" tabIndex={-1}>
          Settings
        </h1>
      </div>
      <div className="settings-layout">
        <SettingsNav {...props} />
        <ErrorBoundary label="Settings">
          <div className="settings-sheet">
            <AccountSection />
            <PreferencesSection />
            <AppearanceSection />
            <ConnectionsSection />
            <DataSection />
            <ShortcutsSection />
            <AboutSection onTour={props.onTour} />
          </div>
        </ErrorBoundary>
      </div>
    </main>
  )
}
