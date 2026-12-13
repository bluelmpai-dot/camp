import { describe, expect, it } from 'vitest'
import {
  addDays,
  daysBetween,
  formatDuration,
  minutesOfDay,
  parseDateTime,
  relativeDue,
  timeToMinutes,
  toISODate,
  weekdayOf,
  weekStart,
} from './time'

describe('time helpers', () => {
  it('formats a local date as YYYY-MM-DD', () => {
    expect(toISODate(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05')
  })

  it('adds days across month and year boundaries', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })

  it('counts whole days between two dates', () => {
    expect(daysBetween('2026-12-12', '2026-12-19')).toBe(7)
    expect(daysBetween('2026-12-12', '2026-12-10')).toBe(-2)
  })

  it('converts clock times to minutes after midnight', () => {
    expect(timeToMinutes('09:30')).toBe(570)
    expect(minutesOfDay(new Date(2026, 11, 12, 14, 5))).toBe(845)
  })

  it('finds the weekday and the Monday that starts the week', () => {
    expect(weekdayOf('2026-12-12')).toBe(6)
    expect(weekStart('2026-12-12')).toBe('2026-12-07')
    expect(weekStart('2026-12-13')).toBe('2026-12-07')
    expect(weekStart('2026-12-14')).toBe('2026-12-14')
  })

  it('parses a local date-time', () => {
    const d = parseDateTime('2026-12-14T23:59')
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes()]).toEqual([2026, 11, 14, 23, 59])
  })

  it('formats durations in a compact way', () => {
    expect(formatDuration(25)).toBe('25 min')
    expect(formatDuration(60)).toBe('1h')
    expect(formatDuration(95)).toBe('1h 35m')
  })

  describe('relativeDue', () => {
    const now = new Date(2026, 11, 12, 12, 0)

    it('describes overdue work', () => {
      expect(relativeDue(parseDateTime('2026-12-12T09:00'), now)).toBe('Overdue by 3h')
      expect(relativeDue(parseDateTime('2026-12-10T09:00'), now)).toBe('Overdue by 2 days')
    })

    it('describes work due soon', () => {
      expect(relativeDue(parseDateTime('2026-12-12T12:40'), now)).toBe('Due in 40 min')
      expect(relativeDue(parseDateTime('2026-12-12T17:00'), now)).toBe('Due in 5h')
      expect(relativeDue(parseDateTime('2026-12-13T09:00'), now)).toBe('Due tomorrow, 09:00')
      expect(relativeDue(parseDateTime('2026-12-16T09:00'), now)).toBe('Due in 4 days')
    })
  })
})
