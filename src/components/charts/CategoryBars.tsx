import type { CategoryTotal } from '../../domain/budget'

interface Props {
  readonly totals: readonly CategoryTotal[]
  readonly format: (amount: number) => string
}

/** Ranked magnitude bars — one hue, because this is magnitude, not identity. */
export function CategoryBars({ totals, format }: Props) {
  if (totals.length === 0) return <p className="empty">No spending logged this week.</p>
  const max = Math.max(...totals.map((t) => t.amount))

  return (
    <ul className="list category-bars" aria-label="Spending by category this week">
      {totals.map((t) => (
        <li key={t.category} className="category-bar">
          <span className="t-body">{t.category}</span>
          <span className="category-track" aria-hidden="true">
            <span className="category-fill" style={{ width: `${(t.amount / max) * 100}%` }} />
          </span>
          <span className="t-body tabular category-value">{format(t.amount)}</span>
        </li>
      ))}
    </ul>
  )
}
