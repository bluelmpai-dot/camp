import { Fragment } from 'react'
import { keyLabel, SHORTCUTS } from '../../app/shortcuts'
import { Segmented } from '../../components/ui/Segmented'
import { useGoogleCalendar, useOutlook, useTeams } from '../../integrations/ConnectionsProvider'
import { useTheme } from '../../theme/ThemeProvider'
import type { ThemePreference } from '../../theme/theme'
import { SoundToggle } from '../sound/SoundToggle'
import { StylePicker } from './StylePicker'
import { ConnectionCard } from './ConnectionCard'
import { SettingsSection } from './SettingsSection'

/** Keep in step with package.json. */
const APP_VERSION = '0.1.0'

const APPEARANCE_LABELS = ['System', 'Light', 'Dark'] as const
type AppearanceLabel = (typeof APPEARANCE_LABELS)[number]
const toPreference = (label: AppearanceLabel) => label.toLowerCase() as ThemePreference
const toLabel = (preference: ThemePreference) => APPEARANCE_LABELS.find((l) => toPreference(l) === preference) ?? 'System'

/** Applies instantly, no Save needed, so the person sees the change as they pick it. */
export function AppearanceSection() {
  const { preference, setPreference } = useTheme()
  return (
    <SettingsSection
      id="appearance"
      description="Pick a style, then light or dark, and whether clicks make a sound. System follows your device, including dark mode at night."
    >
      <StylePicker />
      <div className="appearance-mode">
        <p className="field-label">Mode</p>
        <Segmented
          options={APPEARANCE_LABELS}
          value={toLabel(preference)}
          onChange={(l) => setPreference(toPreference(l))}
          label="Appearance"
        />
      </div>
      <SoundToggle />
    </SettingsSection>
  )
}

export function ConnectionsSection() {
  const teams = useTeams()
  const google = useGoogleCalendar()
  const outlook = useOutlook()
  return (
    <SettingsSection id="connections" description="Bring in your inbox, assignments and calendar. Every connection is read-only.">
      <div className="settings-connections">
        <ConnectionCard
          api={outlook}
          title="Outlook"
          description="Your newest email and unread count, on the board. Read-only: subjects and senders, never message bodies."
          icon="mail"
          noun="message"
          skippedReason="unreadable"
          setupHint={
            <>
              Outlook isn't set up for this copy of the app. Register an app in Microsoft Entra and set <code>VITE_MS_CLIENT_ID</code> (see
              the README).
            </>
          }
        />
        <ConnectionCard
          api={teams}
          title="Microsoft Teams"
          description="Assignments from your classes, with due dates and hand-in status. Needs a school account."
          icon="link"
          noun="assignment"
          skippedReason="without a due date"
          setupHint={
            <>
              Teams sync isn't set up for this copy of the app. Register an app in Microsoft Entra and set <code>VITE_MS_CLIENT_ID</code>{' '}
              (see the README).
            </>
          }
        />
        <ConnectionCard
          api={google}
          title="Google Calendar"
          description="Events from your primary calendar, last week to six weeks ahead, on your schedule and timetable."
          icon="calendar"
          noun="event"
          skippedReason="all-day, declined or duplicate"
          idleHint="Connected · tap Sync now to refresh"
          setupHint={
            <>
              Google Calendar sync isn't set up for this copy of the app. Create an OAuth client in Google Cloud and set{' '}
              <code>VITE_GOOGLE_CLIENT_ID</code> (see the README).
            </>
          }
        />
      </div>
    </SettingsSection>
  )
}

export function ShortcutsSection() {
  return (
    <SettingsSection id="shortcuts" description="Move around CAMP without the mouse.">
      <dl className="shortcut-list">
        {SHORTCUTS.map((s) => (
          <div className="shortcut-row" key={`${s.keys.join('+')}-${s.action}`}>
            <dt className="shortcut-keys">
              {s.keys.map((k, i) => (
                <Fragment key={k}>
                  {i > 0 && <span className="shortcut-plus" aria-hidden="true" />}
                  <kbd>{keyLabel(k)}</kbd>
                </Fragment>
              ))}
            </dt>
            <dd className="t-body">{s.action}</dd>
          </div>
        ))}
      </dl>
    </SettingsSection>
  )
}

export function AboutSection({ onTour }: { readonly onTour: () => void }) {
  return (
    <SettingsSection
      id="about"
      description="One board to keep your days on track: plans, deadlines, money and rest, whether you study, work or both."
    >
      <dl className="about-list">
        <div className="settings-row">
          <dt className="t-caption">Version</dt>
          <dd className="t-body">{APP_VERSION}</dd>
        </div>
        <div className="settings-row">
          <dt className="t-caption">Storage</dt>
          <dd className="t-body">This browser only. Clearing site data erases the board, so keep a backup.</dd>
        </div>
        <div className="settings-row">
          <dt className="t-caption">Privacy</dt>
          <dd className="t-body">Sign-in reads your name and email. Connections are read-only, and tokens stay in memory.</dd>
        </div>
        <div className="settings-row">
          <dt className="t-caption">Guide</dt>
          <dd className="t-body">
            <button type="button" className="btn btn-secondary pressable" onClick={onTour}>
              Take the guided tour
            </button>
          </dd>
        </div>
      </dl>
    </SettingsSection>
  )
}
