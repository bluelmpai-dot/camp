/**
 * The CAMP logo: a mountain-range mark beside the name. The mark is traced from
 * the supplied artwork as one polygon with no background, and fills with
 * --logo, which has its own step for light, dark and each style.
 * scripts/brand/mountain.swift draws the same outline for the tab icons.
 */
export const MOUNTAIN = {
  viewBox: '0 0 973 435',
  points: '0,435 216,129 422,309 542,0 757,291 851,232 973,435',
} as const

interface Props {
  readonly className?: string
}

export function Logo({ className }: Props) {
  return (
    <span className={className}>
      <svg className="brand-mark" viewBox={MOUNTAIN.viewBox} aria-hidden="true" focusable="false">
        <polygon points={MOUNTAIN.points} fill="currentColor" />
      </svg>
      <span className="brand-name">CAMP</span>
    </span>
  )
}
