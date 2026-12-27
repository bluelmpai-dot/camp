import { motion } from 'motion/react'
import { SETTINGS_SECTIONS, type SettingsSectionId } from '../../app/route'
import { ErrorBoundary } from '../../components/ErrorBoundary'
import { ShapeRange } from '../../components/ShapeRange'
import { Icon } from '../../components/ui/Icon'
import { Pill } from '../nav/Pill'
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

/** The page's index: a column on wide screens, a row of tabs that scrolls sideways on phones. */
function SettingsNav({ current, onSection, onBack }: Props) {
  return (
    <motion.nav layoutRoot layoutScroll className="settings-nav" aria-label="Settings sections">
      <button type="button" className="settings-nav-back pressable" onClick={onBack}>
        <Icon name="chevronLeft" size={15} />
        <span>Back to dashboard</span>
      </button>
      <ul className="settings-nav-list">
        {SETTINGS_SECTIONS.map((s) => (
          <li key={s.id}>
            <button
              type="button"
              className="settings-nav-item pressable"
              aria-current={s.id === current ? 'location' : undefined}
              onClick={() => onSection(s.id)}
            >
              {s.id === current && <Pill id="settings-nav-pill" className="nav-pill" />}
              {s.label}
            </button>
          </li>
        ))}
      </ul>
    </motion.nav>
  )
}

export function SettingsPage(props: Props) {
  return (
    <main id="main" className="page settings-page" aria-labelledby="settings-title">
      <div className="page-intro">
        <div>
          <p className="t-caption page-intro-date">Your account and this device</p>
          <h1 className="page-intro-title" id="settings-title" tabIndex={-1}>
            Settings
          </h1>
        </div>
        <ShapeRange page="settings" />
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
