import { motion, useReducedMotion, type Transition } from 'motion/react'
import { useId, useState, type PointerEvent } from 'react'
import { Icon } from '../../components/ui/Icon'
import { NavReadout } from './NavReadout'
import { ProfileFoot } from './ProfileFoot'
import { NAV_SECTIONS, firstSectionOf, groupNumber, groupOf, type NavGroup, type NavSection, type SectionId } from './sections'
import { useNavModel } from './useNavModel'

interface Props {
  /** The section on screen; null when another page (Settings) is open. */
  readonly active: SectionId | null
  readonly onJump: (id: SectionId) => void
}

interface SideNavProps extends Props {
  readonly settingsOpen: boolean
  readonly onProfile: () => void
}

/** Critically damped: highlights glide to the new item and settle without bounce. */
const PILL_SPRING = { type: 'spring', bounce: 0, duration: 0.4 } as const
const HOVER_SPRING = { type: 'spring', bounce: 0, duration: 0.3 } as const
const INSTANT = { duration: 0 } as const
/** Items arrive once on load, one after another. */
const ENTER_STAGGER_S = 0.025
const ENTER_OFFSET_PX = 6

const ORDER = new Map(NAV_SECTIONS.map((s, i) => [s.id, i]))

function Highlight({ id, className, transition }: { readonly id: string; readonly className: string; readonly transition: Transition }) {
  const reduce = useReducedMotion()
  return <motion.span layoutId={id} className={className} aria-hidden="true" transition={reduce ? INSTANT : transition} />
}

interface GroupProps extends Props {
  readonly group: NavGroup
  readonly sections: readonly NavSection[]
  readonly hovered: SectionId | null
  readonly onHover: (id: SectionId) => void
}

function SideNavGroup({ group, sections: all, active, onJump, hovered, onHover }: GroupProps) {
  const headingId = useId()
  const reduce = useReducedMotion()
  const sections = all.filter((s) => s.group === group.id)

  return (
    <div className="side-nav-group">
      <p className="side-nav-heading" id={headingId}>
        <span className="side-nav-heading-number">{groupNumber(group.id)}</span>
        <span>{group.label}</span>
      </p>
      <ul className="side-nav-list" aria-labelledby={headingId}>
        {sections.map((s) => {
          const current = s.id === active
          return (
            <motion.li
              key={s.id}
              initial={reduce ? false : { opacity: 0, x: -ENTER_OFFSET_PX }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ ...PILL_SPRING, delay: (ORDER.get(s.id) ?? 0) * ENTER_STAGGER_S }}
            >
              <button
                type="button"
                className="side-nav-item pressable"
                aria-current={current ? 'location' : undefined}
                onPointerEnter={(e: PointerEvent) => e.pointerType === 'mouse' && onHover(s.id)}
                onClick={() => onJump(s.id)}
              >
                {hovered === s.id && <Highlight id="side-nav-hover" className="nav-hover" transition={HOVER_SPRING} />}
                {current && <Highlight id="side-nav-pill" className="nav-pill" transition={PILL_SPRING} />}
                <Icon name={s.icon} size={17} />
                <span className="side-nav-label">{s.label}</span>
              </button>
            </motion.li>
          )
        })}
      </ul>
    </div>
  )
}

/**
 * A floating panel on wide screens (an icon rail with slide-out labels on
 * mid-size ones). The current section wears a solid ink pill that glides
 * between items; a soft grey highlight follows the mouse.
 */
export function SideNav({ active, onJump, settingsOpen, onProfile }: SideNavProps) {
  const [hovered, setHovered] = useState<SectionId | null>(null)
  const { groups, sections } = useNavModel()
  return (
    <motion.nav layoutRoot className="side-nav" aria-label="Sections" onPointerLeave={() => setHovered(null)}>
      <div className="side-nav-groups">
        {groups.map((g) => (
          <SideNavGroup key={g.id} group={g} sections={sections} active={active} onJump={onJump} hovered={hovered} onHover={setHovered} />
        ))}
      </div>
      {active && <NavReadout active={active} sections={sections} />}
      <ProfileFoot current={settingsOpen} onOpen={onProfile} />
    </motion.nav>
  )
}

/**
 * Bottom tab bar on phones: one tab per group, jumping to its first section.
 * Both navs are layout roots: they stay put while the page scrolls, so the
 * highlight must not chase the scroll offset.
 */
export function TabBar({ active, onJump }: Props) {
  const currentGroup = active ? groupOf(active).id : null
  const { groups } = useNavModel()
  return (
    <motion.nav layoutRoot className="tab-bar" aria-label="Section tabs">
      {groups.map((g) => {
        const current = g.id === currentGroup
        return (
          <button
            key={g.id}
            type="button"
            className="tab-bar-item pressable"
            aria-current={current ? 'location' : undefined}
            onClick={() => onJump(firstSectionOf(g.id).id)}
          >
            <span className="tab-bar-icon">
              {current && <Highlight id="tab-bar-pill" className="tab-bar-pill" transition={PILL_SPRING} />}
              <Icon name={g.icon} size={20} />
            </span>
            <span className="tab-bar-label">{g.label}</span>
          </button>
        )
      })}
    </motion.nav>
  )
}
