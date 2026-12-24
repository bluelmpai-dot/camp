import type { ExpenseCategory } from '../../domain/types'

/** One flat colour per spending category. The category's name always rides alongside. */
const CATEGORY_COLOR: Readonly<Record<ExpenseCategory, string>> = {
  Food: 'var(--shape-4)',
  Groceries: 'var(--shape-1)',
  Transport: 'var(--shape-2)',
  Books: 'var(--shape-5)',
  Social: 'var(--shape-3)',
  Other: 'var(--axis)',
}

export const categoryColor = (category: ExpenseCategory): string => CATEGORY_COLOR[category] ?? CATEGORY_COLOR.Other
