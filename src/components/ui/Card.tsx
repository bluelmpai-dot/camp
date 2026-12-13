import { useId, type CSSProperties, type ReactNode } from 'react'
import type { TileArea } from '../../features/board/areas'
import { groupNumberOf } from '../../features/nav/sections'
import { Icon, type IconName } from './Icon'

export type TileTone = 'default' | 'hero' | 'accent'

interface Props {
  readonly title?: ReactNode
  readonly icon?: IconName
  readonly caption?: ReactNode
  readonly action?: ReactNode
  readonly className?: string
  /** Grid area on the bento board. */
  readonly area?: TileArea
  readonly tone?: TileTone
  readonly children: ReactNode
}

/** A bento tile: small labelled header, content that owns the space. */
export function Card({ title, icon, caption, action, className = '', area, tone = 'default', children }: Props) {
  const headingId = useId()
  const style = area ? ({ '--area': area } as CSSProperties) : undefined
  const number = area ? groupNumberOf(area) : null

  return (
    <article
      className={`card tile tile-${tone} ${className}`}
      data-area={area}
      style={style}
      tabIndex={area ? -1 : undefined}
      aria-labelledby={title ? headingId : undefined}
    >
      {(title || action) && (
        <header className="card-head">
          <div className="tile-heading">
            {title && (
              <div className="tile-title">
                {number && (
                  <span className="tile-index" aria-hidden="true">
                    {number}
                  </span>
                )}
                <h2 className="tile-label" id={headingId}>
                  {icon && <Icon name={icon} size={14} strokeWidth={2.2} />}
                  {title}
                </h2>
              </div>
            )}
            {caption && <p className="t-caption">{caption}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </article>
  )
}
