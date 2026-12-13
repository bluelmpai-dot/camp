import { useId, type ReactNode } from 'react'
import { settingsSectionLabel, type SettingsSectionId } from '../../app/route'

export const sectionElementId = (id: SettingsSectionId) => `settings-${id}`

interface Props {
  readonly id: SettingsSectionId
  readonly description: string
  readonly children: ReactNode
}

/** One ruled row of the Settings sheet: its name and a line of context on the left, the controls on the right. */
export function SettingsSection({ id, description, children }: Props) {
  const headingId = useId()
  return (
    <section id={sectionElementId(id)} className="settings-section" aria-labelledby={headingId}>
      <div className="settings-section-head">
        <h2 className="settings-section-title" id={headingId}>
          {settingsSectionLabel(id)}
        </h2>
        <p className="t-caption">{description}</p>
      </div>
      <div className="settings-section-body">{children}</div>
    </section>
  )
}
