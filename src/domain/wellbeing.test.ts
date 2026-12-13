import { describe, expect, it } from 'vitest'
import type { Habit } from './types'
import {
  average,
  bestStreak,
  habitStreak,
  isStreakAtRisk,
  lastNDays,
  logFor,
  nextMilestone,
  perfectDayStreak,
  sleepSeries,
} from './wellbeing'

describe('lastNDays', () => {
  it('lists dates oldest to newest, ending today', () => {
    expect(lastNDays('2026-12-12', 3)).toEqual(['2026-12-10', '2026-12-11', '2026-12-12'])
  })
})

describe('sleep', () => {
  const logs = [
    { date: '2026-12-10', sleepHours: 6 },
    { date: '2026-12-12', sleepHours: 8, mood: 4 },
  ]

  it('builds a series with gaps for unlogged days', () => {
    expect(sleepSeries(logs, '2026-12-12', 3)).toEqual([
      { date: '2026-12-10', hours: 6 },
      { date: '2026-12-11', hours: null },
      { date: '2026-12-12', hours: 8 },
    ])
  })

  it('finds a log by date', () => {
    expect(logFor(logs, '2026-12-12')?.mood).toBe(4)
    expect(logFor(logs, '2026-12-01')).toBeUndefined()
  })

  it('averages only real values', () => {
    expect(average([6, null, 8])).toBe(7)
    expect(average([null])).toBeNull()
  })
})

describe('habit streaks', () => {
  const habit = (doneDates: string[]): Habit => ({ id: 'h', name: 'Gym', doneDates })

  it('counts consecutive days ending today', () => {
    expect(habitStreak(habit(['2026-12-10', '2026-12-11', '2026-12-12']), '2026-12-12')).toBe(3)
  })

  it('keeps a streak alive if today is not done yet', () => {
    const h = habit(['2026-12-10', '2026-12-11'])
    expect(habitStreak(h, '2026-12-12')).toBe(2)
    expect(isStreakAtRisk(h, '2026-12-12')).toBe(true)
  })

  it('resets after a missed day', () => {
    const h = habit(['2026-12-09', '2026-12-10'])
    expect(habitStreak(h, '2026-12-12')).toBe(0)
    expect(isStreakAtRisk(h, '2026-12-12')).toBe(false)
  })
})

describe('streak records and milestones', () => {
  const habit = (id: string, doneDates: string[]): Habit => ({ id, name: id, doneDates })

  it('finds the longest run ever, ignoring duplicates and order', () => {
    const h = habit('gym', ['2026-12-11', '2026-11-01', '2026-11-02', '2026-11-03', '2026-11-02', '2026-12-12', '2026-11-04'])
    expect(bestStreak(h)).toBe(4)
    expect(bestStreak(habit('new', []))).toBe(0)
  })

  it('counts perfect days — every daily task done — ending today or yesterday', () => {
    const a = habit('a', ['2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12'])
    const b = habit('b', ['2026-12-10', '2026-12-11'])
    expect(perfectDayStreak([a, b], '2026-12-12')).toBe(2)
    expect(perfectDayStreak([a, habit('c', ['2026-12-12'])], '2026-12-12')).toBe(1)
    expect(perfectDayStreak([], '2026-12-12')).toBe(0)
  })

  it('points at the next milestone to aim for', () => {
    expect(nextMilestone(0)).toBe(3)
    expect(nextMilestone(3)).toBe(7)
    expect(nextMilestone(12)).toBe(14)
    expect(nextMilestone(365)).toBeNull()
  })
})
