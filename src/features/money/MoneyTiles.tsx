import { AnimatePresence, motion } from 'motion/react'
import { CategoryBars } from '../../components/charts/CategoryBars'
import { Card } from '../../components/ui/Card'
import { Icon } from '../../components/ui/Icon'
import { Meter } from '../../components/ui/Meter'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { budgetSummary, formatMoney, spendByCategory, weekExpenses } from '../../domain/budget'
import { DAYS_PER_WEEK, daysBetween, formatShortDate, weekStart } from '../../domain/time'
import { useStore } from '../../state/StoreProvider'
import { useUndoableRemove } from '../../state/useUndoableRemove'
import { ROW_MOTION } from '../../lib/motion'
import type { OpenAdd } from '../add/addKinds'

const RECENT_LIMIT = 6
const STATUS_LABEL = { good: 'On pace', warning: 'Ahead of pace', critical: 'Over budget' } as const

export function BudgetTile({ today, onAdd }: { today: string; onAdd: OpenAdd }) {
  const { state } = useStore()
  const { currency, weeklyBudget } = state.settings
  const money = (n: number) => formatMoney(n, currency)
  const s = budgetSummary(state.expenses, weeklyBudget, today)
  const pace = (daysBetween(weekStart(today), today) + 1) / DAYS_PER_WEEK

  return (
    <Card
      tone="hero"
      area="budget"
      icon="drop"
      className="budget-card"
      title="This week's budget"
      caption={`${money(weeklyBudget)} · resets Monday`}
      action={
        <button type="button" className="btn btn-primary pressable" onClick={() => onAdd('Expense')}>
          <Icon name="plus" size={15} /> Spend
        </button>
      }
    >
      <div className="budget-main">
        <p className="t-figure tabular budget-remaining" data-over={s.remaining < 0}>
          {money(Math.abs(s.remaining))}
          <span className="t-caption"> {s.remaining < 0 ? 'over' : 'left'}</span>
        </p>
        <Meter
          fraction={weeklyBudget > 0 ? s.spent / weeklyBudget : 0}
          mark={pace}
          color={s.status === 'critical' ? 'var(--status-critical)' : 'var(--series-1)'}
          label="Budget used"
          valueText={`${money(s.spent)} of ${money(weeklyBudget)} spent`}
        />
        <div className="budget-foot">
          <StatusBadge severity={s.status} label={STATUS_LABEL[s.status]} />
          <span className="t-caption">The tick marks an even pace for today</span>
        </div>
      </div>
      <dl className="budget-stats">
        <div>
          <dt className="t-caption">Spent</dt>
          <dd className="tabular">{money(s.spent)}</dd>
        </div>
        <div>
          <dt className="t-caption">Per day</dt>
          <dd className="tabular">{s.remaining > 0 ? money(s.perDay) : '—'}</dd>
        </div>
        <div>
          <dt className="t-caption">Days left</dt>
          <dd className="tabular">{s.daysLeft}</dd>
        </div>
      </dl>
    </Card>
  )
}

export function RecentSpendTile() {
  const { state } = useStore()
  const remove = useUndoableRemove()
  const { currency } = state.settings
  const recent = [...state.expenses].sort((a, b) => b.date.localeCompare(a.date)).slice(0, RECENT_LIMIT)

  return (
    <Card area="recent" icon="clock" title="Recent spending">
      {recent.length === 0 ? (
        <p className="empty">No expenses logged yet.</p>
      ) : (
        <ul className="list">
          <AnimatePresence initial={false}>
            {recent.map((e) => (
              <motion.li key={e.id} className="row" {...ROW_MOTION}>
                <div className="row-main">
                  <p className="t-body">{e.note || e.category}</p>
                  <p className="t-caption">
                    {e.category} · {formatShortDate(e.date)}
                  </p>
                </div>
                <span className="t-body tabular">{formatMoney(e.amount, currency)}</span>
                <span className="row-actions">
                  <button
                    type="button"
                    className="icon-btn subtle pressable"
                    aria-label={`Delete ${e.note || e.category} expense`}
                    onClick={() => remove.expense(e.id)}
                  >
                    <Icon name="trash" size={15} />
                  </button>
                </span>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </Card>
  )
}

export function SpendTile({ today }: { today: string }) {
  const { state } = useStore()
  const { currency } = state.settings
  return (
    <Card area="spend" icon="drop" title="Where it went" caption="This week, by category">
      <CategoryBars totals={spendByCategory(weekExpenses(state.expenses, today))} format={(n) => formatMoney(n, currency)} />
    </Card>
  )
}
