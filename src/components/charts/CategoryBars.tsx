import type { CSSProperties } from 'react'
import type { CategoryTotal } from '../../domain/budget'
import { categoryColor } from './categoryColor'

interface Props {
  readonly totals: readonly CategoryTotal[]
  readonly format: (amount: number) => string
}

const PERCENT = 100

/** The week's spending as one bar split by category, with the list that names each part. */
export function CategoryBars({ totals, format }: Props) {
  if (totals.length === 0) return <p className="empty">No spending logged this week.</p>
  const spent = totals.reduce((sum, t) => sum + t.amount, 0)

  return (
    <div className="category-split">
      <div className="category-strip" aria-hidden="true">
        {totals.map((t) => (
          <span key={t.category} style={{ flexGrow: t.amount, background: categoryColor(t.category) }} />
        ))}
      </div>
      <ul className="list" aria-label="Spending by category this week">
        {totals.map((t) => (
          <li key={t.category} className="category-row">
            <span className="category-dot" style={{ '--swatch': categoryColor(t.category) } as CSSProperties} />
            <span className="t-body">{t.category}</span>
            <span className="t-caption tabular">{Math.round((t.amount / spent) * PERCENT)}%</span>
            <span className="t-body tabular category-value">{format(t.amount)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
