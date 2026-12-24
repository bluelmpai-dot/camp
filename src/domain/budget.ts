import { addDays, DAYS_PER_WEEK, daysBetween, weekStart } from './time'
import type { Expense, ExpenseCategory, ISODate, Severity } from './types'

export const MAX_WEEKLY_BUDGET = 100_000

/** Spending more than this multiple of the even daily pace counts as running hot. */
export const PACE_TOLERANCE = 1.1

export function weekExpenses(expenses: readonly Expense[], today: ISODate): Expense[] {
  const start = weekStart(today)
  const end = addDays(start, DAYS_PER_WEEK - 1)
  return expenses.filter((e) => e.date >= start && e.date <= end)
}

export interface BudgetSummary {
  readonly spent: number
  readonly remaining: number
  /** Days left in the week, including today. */
  readonly daysLeft: number
  /** What can be spent per remaining day to stay on budget. */
  readonly perDay: number
  readonly status: Extract<Severity, 'good' | 'warning' | 'critical'>
}

const roundCents = (n: number) => Math.round(n * 100) / 100

export function budgetSummary(expenses: readonly Expense[], weeklyBudget: number, today: ISODate): BudgetSummary {
  const spent = roundCents(weekExpenses(expenses, today).reduce((sum, e) => sum + e.amount, 0))
  const remaining = roundCents(weeklyBudget - spent)
  const daysElapsed = daysBetween(weekStart(today), today) + 1
  const daysLeft = DAYS_PER_WEEK - daysElapsed + 1
  const perDay = remaining > 0 ? roundCents(remaining / daysLeft) : 0
  const paceAllowance = (weeklyBudget * daysElapsed) / DAYS_PER_WEEK

  const status = remaining < 0 ? 'critical' : spent > paceAllowance * PACE_TOLERANCE ? 'warning' : 'good'
  return { spent, remaining, daysLeft, perDay, status }
}

/** What each day of this week cost, Monday first. Days still to come are zero. */
export function spendByDay(expenses: readonly Expense[], today: ISODate): { readonly date: ISODate; readonly value: number }[] {
  const start = weekStart(today)
  return Array.from({ length: DAYS_PER_WEEK }, (_, i) => {
    const date = addDays(start, i)
    return { date, value: roundCents(expenses.filter((e) => e.date === date).reduce((sum, e) => sum + e.amount, 0)) }
  })
}

export interface CategoryTotal {
  readonly category: ExpenseCategory
  readonly amount: number
}

export function spendByCategory(expenses: readonly Expense[]): CategoryTotal[] {
  const totals = expenses.reduce<ReadonlyMap<ExpenseCategory, number>>(
    (acc, e) => new Map(acc).set(e.category, (acc.get(e.category) ?? 0) + e.amount),
    new Map(),
  )
  return [...totals.entries()].map(([category, amount]) => ({ category, amount: roundCents(amount) })).sort((a, b) => b.amount - a.amount)
}

/** The short local symbol for a currency code ("RM" for MYR, "$" for USD), or the code itself if unknown. */
export function currencySymbol(currency: string): string {
  try {
    const parts = new Intl.NumberFormat(undefined, { style: 'currency', currency, currencyDisplay: 'narrowSymbol' }).formatToParts(0)
    return parts.find((p) => p.type === 'currency')?.value ?? currency
  } catch {
    return currency
  }
}

export function formatMoney(amount: number, currency: string): string {
  try {
    // narrowSymbol: people know "RM 12.50", not "MYR 12.50"
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency,
      currencyDisplay: 'narrowSymbol',
      maximumFractionDigits: 2,
    }).format(amount)
  } catch {
    return `${amount.toFixed(2)} ${currency}`
  }
}
