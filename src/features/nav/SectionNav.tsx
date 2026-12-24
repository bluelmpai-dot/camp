import { motion, useReducedMotion } from 'motion/react'
import { Icon } from '../../components/ui/Icon'
import { ProfileFoot } from './ProfileFoot'
import type { GroupId } from './sections'
import { useNavModel } from './useNavModel'

interface Props {
  /** The open page; null while Settings is open. */
  readonly active: GroupId | null
  readonly onOpen: (page: GroupId) => void
}

interface SideNavProps extends Props {
  readonly settingsOpen: boolean
  readonly onProfile: () => void
}

/** Critically damped: the pill glides to the new page and settles without bounce. */
const PILL_SPRING = { type: 'spring', bounce: 0, duration: 0.4 } as const
const INSTANT = { duration: 0 } as const

function Pill({ id, className }: { readonly id: string; readonly className: string }) {
  const reduce = useReducedMotion()
  return <motion.span layoutId={id} className={className} aria-hidden="true" transition={reduce ? INSTANT : PILL_SPRING} />
}

/**
 * The four pages and who is signed in; an icon rail with slide-out labels on mid-size screens.
 * Both navs are layout roots: they stay put while the page scrolls, so the
 * pill must not chase the scroll offset.
 */
export function SideNav({ active, onOpen, settingsOpen, onProfile }: SideNavProps) {
  const { groups } = useNavModel()
  return (
    <motion.nav layoutRoot className="side-nav" aria-label="Sections">
      <ul className="side-nav-list">
        {groups.map((g) => (
          <li key={g.id}>
            <button
              type="button"
              className="side-nav-item pressable"
              aria-current={g.id === active ? 'page' : undefined}
              onClick={() => onOpen(g.id)}
            >
              {g.id === active && <Pill id="side-nav-pill" className="nav-pill" />}
              <Icon name={g.icon} size={18} />
              <span className="side-nav-label">{g.label}</span>
            </button>
          </li>
        ))}
      </ul>
      <ProfileFoot current={settingsOpen} onOpen={onProfile} />
    </motion.nav>
  )
}

/** Bottom tab bar on phones: the same four pages. */
export function TabBar({ active, onOpen }: Props) {
  const { groups } = useNavModel()
  return (
    <motion.nav layoutRoot className="tab-bar" aria-label="Section tabs">
      {groups.map((g) => (
        <button
          key={g.id}
          type="button"
          className="tab-bar-item pressable"
          aria-current={g.id === active ? 'page' : undefined}
          onClick={() => onOpen(g.id)}
        >
          <span className="tab-bar-icon">
            {g.id === active && <Pill id="tab-bar-pill" className="tab-bar-pill" />}
            <Icon name={g.icon} size={20} />
          </span>
          <span className="tab-bar-label">{g.label}</span>
        </button>
      ))}
    </motion.nav>
  )
}
