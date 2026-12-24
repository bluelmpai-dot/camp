import { describe, expect, it } from 'vitest'
import type { Expense } from './types'
import { budgetSummary, spendByCategory, spendByDay, weekExpenses, formatMoney } from './budget'

function e(id: string, date: string, amount: number, category: Expense['category'] = 'Food'): Expense {
  return { id, date, amount, category, note: '' }
}

// 2026-12-12 is a Saturday; the week runs Mon 2026-12-07 .. Sun 2026-12-13
const expenses = [
  e('last-week', '2026-12-06', 50),
  e('mon', '2026-12-07', 20, 'Groceries'),
  e('wed', '2026-12-09', 12.5, 'Transport'),
  e('sat', '2026-12-12', 30, 'Social'),
  e('sat2', '2026-12-12', 7.5),
]

describe('weekExpenses', () => {
  it('keeps only expenses in the current Monday-to-Sunday week', () => {
    expect(weekExpenses(expenses, '2026-12-12').map((x) => x.id)).toEqual(['mon', 'wed', 'sat', 'sat2'])
  })
})

describe('budgetSummary', () => {
  it('reports spending, what is left and a daily allowance', () => {
    const s = budgetSummary(expenses, 140, '2026-12-12')
    expect(s.spent).toBe(70)
    expect(s.remaining).toBe(70)
    expect(s.daysLeft).toBe(2)
    expect(s.perDay).toBe(35)
    expect(s.status).toBe('good')
  })

  it('warns when spending runs ahead of pace', () => {
    // Monday, already spent 60 of 140 (pace allows 20/day)
    const s = budgetSummary([e('a', '2026-12-07', 60)], 140, '2026-12-07')
    expect(s.status).toBe('warning')
  })

  it('is critical when over budget', () => {
    const s = budgetSummary([e('a', '2026-12-08', 200)], 140, '2026-12-09')
    expect(s.remaining).toBe(-60)
    expect(s.perDay).toBe(0)
    expect(s.status).toBe('critical')
  })
})

describe('spendByCategory', () => {
  it('totals by category, largest first, without empty categories', () => {
    expect(spendByCategory(weekExpenses(expenses, '2026-12-12'))).toEqual([
      { category: 'Social', amount: 30 },
      { category: 'Groceries', amount: 20 },
      { category: 'Transport', amount: 12.5 },
      { category: 'Food', amount: 7.5 },
    ])
  })
})

describe('formatMoney', () => {
  it('shows the Malaysian ringgit as RM, not MYR', () => {
    const text = formatMoney(1234.5, 'MYR')
    expect(text).toContain('RM')
    expect(text).not.toContain('MYR')
    expect(text).toContain('1,234.50')
  })

  it('falls back to the plain code for an unknown currency', () => {
    expect(formatMoney(5, 'not-a-code')).toBe('5.00 not-a-code')
  })
})

describe('spendByDay', () => {
  it('gives every day of the week, Monday first, and leaves other weeks out', () => {
    const days = spendByDay([e('a', '2026-12-07', 4.1), e('b', '2026-12-07', 2.2), e('c', '2026-12-06', 9)], '2026-12-09')
    expect(days.map((d) => d.date)).toEqual([7, 8, 9, 10, 11, 12, 13].map((d) => `2026-12-${String(d).padStart(2, '0')}`))
    expect(days.map((d) => d.value)).toEqual([6.3, 0, 0, 0, 0, 0, 0])
  })
})
