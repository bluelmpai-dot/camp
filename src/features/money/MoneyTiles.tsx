import { AnimatePresence, motion } from 'motion/react'
import { useState, type CSSProperties } from 'react'
import { CategoryBars } from '../../components/charts/CategoryBars'
import { categoryColor } from '../../components/charts/categoryColor'
import { WeekBars } from '../../components/charts/WeekBars'
import { Card } from '../../components/ui/Card'
import { Icon } from '../../components/ui/Icon'
import { Meter } from '../../components/ui/Meter'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { budgetSummary, formatMoney, spendByCategory, spendByDay, weekExpenses } from '../../domain/budget'
import { DAYS_PER_WEEK, daysBetween, formatShortDate, weekStart } from '../../domain/time'
import { useStore } from '../../state/StoreProvider'
import { useUndoableRemove } from '../../state/useUndoableRemove'
import { ROW_MOTION, SETTLE } from '../../lib/motion'
import { RowActions } from '../../components/ui/RowActions'
import { useEdit } from '../edit/EditContext'
import type { OpenAdd } from '../add/addKinds'

const RECENT_LIMIT = 6
const STATUS_LABEL = { good: 'On pace', warning: 'Ahead of pace', critical: 'Over budget' } as const

export function BudgetTile({ today, onAdd }: { today: string; onAdd: OpenAdd }) {
  const { state } = useStore()
  const edit = useEdit()
  const { currency, weeklyBudget } = state.settings
  const money = (n: number) => formatMoney(n, currency)
  const s = budgetSummary(state.expenses, weeklyBudget, today)
  const pace = (daysBetween(weekStart(today), today) + 1) / DAYS_PER_WEEK

  return (
    <Card
      tone="accent"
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
        <div className="budget-figure">
          <p className="t-figure tabular budget-remaining" data-over={s.remaining < 0}>
            {money(Math.abs(s.remaining))}
            <span className="t-caption"> {s.remaining < 0 ? 'over' : 'left'}</span>
          </p>
          <button
            type="button"
            className="icon-btn subtle neutral pressable"
            aria-label="Edit weekly budget"
            onClick={() => edit({ kind: 'budget' })}
          >
            <Icon name="pencil" size={15} />
          </button>
        </div>
        <Meter
          fraction={weeklyBudget > 0 ? s.spent / weeklyBudget : 0}
          mark={pace}
          color={s.status === 'critical' ? 'var(--status-critical)' : 'var(--series-1)'}
          label="Budget used"
          valueText={`${money(s.spent)} of ${money(weeklyBudget)} spent`}
        />
        <div className="budget-foot">
          <StatusBadge severity={s.status} label={STATUS_LABEL[s.status]} />
        </div>
      </div>
      <WeekBars
        days={spendByDay(state.expenses, today)}
        today={today}
        label="Spent each day this week"
        format={money}
        guide={weeklyBudget / DAYS_PER_WEEK}
      />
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
  const edit = useEdit()
  const [showAll, setShowAll] = useState(false)
  const { currency } = state.settings
  const newestFirst = [...state.expenses].sort((a, b) => b.date.localeCompare(a.date))
  const recent = showAll ? newestFirst : newestFirst.slice(0, RECENT_LIMIT)

  return (
    <Card area="recent" icon="clock" title="Recent spending">
      {recent.length === 0 ? (
        <p className="empty">No expenses logged yet.</p>
      ) : (
        <ul className="list">
          <AnimatePresence initial={false} mode="popLayout">
            {recent.map((e) => (
              <motion.li key={e.id} className="row" {...ROW_MOTION}>
                <span className="category-dot" style={{ '--swatch': categoryColor(e.category) } as CSSProperties} aria-hidden="true" />
                <div className="row-main">
                  <p className="t-body">{e.note || e.category}</p>
                  <p className="t-caption">
                    {e.category} · {formatShortDate(e.date)}
                  </p>
                </div>
                <span className="t-body tabular">{formatMoney(e.amount, currency)}</span>
                <RowActions
                  editLabel={`Edit ${e.note || e.category} expense`}
                  deleteLabel={`Delete ${e.note || e.category} expense`}
                  onEdit={() => edit({ kind: 'expense', id: e.id })}
                  onDelete={() => remove.expense(e.id)}
                />
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
      {newestFirst.length > RECENT_LIMIT && (
        <motion.div layout="position" transition={SETTLE}>
          <button type="button" className="btn btn-ghost pressable list-more" aria-expanded={showAll} onClick={() => setShowAll((v) => !v)}>
            {showAll ? 'Show recent' : `Show all ${newestFirst.length}`}
          </button>
        </motion.div>
      )}
    </Card>
  )
}

export function SpendTile({ today }: { today: string }) {
  const { state } = useStore()
  const { currency } = state.settings
  return (
    <Card area="spend" icon="drop" title="Where it went" caption="This week">
      <CategoryBars totals={spendByCategory(weekExpenses(state.expenses, today))} format={(n) => formatMoney(n, currency)} />
    </Card>
  )
}
