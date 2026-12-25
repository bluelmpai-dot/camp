import { useId, type ReactNode } from 'react'
import { settingsSectionLabel, type SettingsSectionId } from '../../app/route'
import { CardArt } from '../../components/CardArt'

export const sectionElementId = (id: SettingsSectionId) => `settings-${id}`

interface Props {
  readonly id: SettingsSectionId
  readonly description: string
  /** The page's lead tile, in charcoal. */
  readonly lead?: boolean
  readonly children: ReactNode
}

/** One tile of the Settings page: its name, a line of context and its picture, over the controls. */
export function SettingsSection({ id, description, lead = false, children }: Props) {
  const headingId = useId()
  return (
    <section
      id={sectionElementId(id)}
      className={`card settings-section ${lead ? 'tile-accent' : ''}`}
      data-section={id}
      aria-labelledby={headingId}
    >
      <div className="settings-section-head">
        <div>
          <h2 className="settings-section-title" id={headingId}>
            {settingsSectionLabel(id)}
          </h2>
          <p className="t-caption">{description}</p>
        </div>
        {id === 'account' && <CardArt card={id} />}
      </div>
      <div className="settings-section-body">{children}</div>
    </section>
  )
}
