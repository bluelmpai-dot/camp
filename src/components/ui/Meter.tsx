interface Props {
  /** 0..1 — clamped. */
  readonly fraction: number
  /** Optional reference mark (0..1), e.g. pace or target. */
  readonly mark?: number
  readonly color?: string
  readonly label: string
  readonly valueText: string
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n))

export function Meter({ fraction, mark, color, label, valueText }: Props) {
  return (
    <div
      className="meter"
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamp01(fraction) * 100)}
      aria-valuetext={valueText}
      style={color ? ({ '--meter-color': color } as React.CSSProperties) : undefined}
    >
      <div className="meter-track">
        <div className="meter-fill" style={{ '--share': clamp01(fraction) } as React.CSSProperties} />
      </div>
      {mark !== undefined && <div className="meter-mark" style={{ left: `${clamp01(mark) * 100}%` }} />}
    </div>
  )
}
