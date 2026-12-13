import { describe, expect, it } from 'vitest'
import { makeState } from '../../test/fixtures'
import {
  nextColorSlot,
  validateAssessment,
  validateClass,
  validateCourse,
  validateEvent,
  validateExpense,
  validateTask,
} from './validation'

describe('validateTask', () => {
  it('builds a task from valid input', () => {
    const r = validateTask({ title: '  Essay ', courseId: 'c1', kind: 'Assignment', date: '2026-12-14', time: '23:59' })
    expect(r.ok && r.value).toMatchObject({ title: 'Essay', courseId: 'c1', due: '2026-12-14T23:59', done: false })
  })

  it('requires a title and a date', () => {
    const r = validateTask({ title: ' ', courseId: '', kind: 'Assignment', date: '', time: '' })
    expect(r.ok).toBe(false)
    expect(!r.ok && Object.keys(r.errors)).toEqual(['title', 'date'])
  })

  it('treats an empty course as no course and defaults the time', () => {
    const r = validateTask({ title: 'Laundry', courseId: '', kind: 'Personal', date: '2026-12-14', time: '' })
    expect(r.ok && r.value).toMatchObject({ courseId: null, due: '2026-12-14T23:59' })
  })
})

describe('validateExpense', () => {
  it('accepts a positive amount and rounds to cents', () => {
    const r = validateExpense({ amount: '4.567', category: 'Food', note: 'Coffee', date: '2026-12-12' })
    expect(r.ok && r.value.amount).toBe(4.57)
  })

  it('rejects zero, negative or non-numeric amounts', () => {
    for (const amount of ['0', '-3', 'abc', '']) {
      expect(validateExpense({ amount, category: 'Food', note: '', date: '2026-12-12' }).ok).toBe(false)
    }
  })

  it('rejects an unknown category', () => {
    expect(validateExpense({ amount: '3', category: 'Yachts', note: '', date: '2026-12-12' }).ok).toBe(false)
  })
})

describe('validateEvent and validateClass', () => {
  it('requires the end to be after the start', () => {
    const r = validateEvent({ title: 'Shift', date: '2026-12-12', start: '17:00', end: '16:00', location: '', kind: 'Work' })
    expect(!r.ok && r.errors.end).toBeDefined()
  })

  it('builds a weekly class for a known course', () => {
    const state = makeState()
    const r = validateClass({ courseId: 'c1', weekday: '2', start: '09:00', end: '10:30', location: 'Lab B', kind: 'Lab' }, state.courses)
    expect(r.ok && r.value).toMatchObject({ courseId: 'c1', weekday: 2, kind: 'Lab' })
  })

  it('rejects an unknown course', () => {
    const r = validateClass({ courseId: 'nope', weekday: '2', start: '09:00', end: '10:30', location: '', kind: 'Lab' }, [])
    expect(!r.ok && r.errors.courseId).toBeDefined()
  })
})

describe('validateAssessment', () => {
  const state = makeState({ assessments: [{ id: 'a', courseId: 'c1', title: 'Mid', weight: 80, score: 70 }] })

  it('accepts an ungraded item when the score is blank', () => {
    const r = validateAssessment({ courseId: 'c1', title: 'Quiz', weight: '10', score: '' }, state)
    expect(r.ok && r.value.score).toBeNull()
  })

  it('stops course weights going over 100%', () => {
    const r = validateAssessment({ courseId: 'c1', title: 'Final', weight: '30', score: '' }, state)
    expect(!r.ok && r.errors.weight).toContain('20%')
  })

  it('keeps scores between 0 and 100', () => {
    expect(validateAssessment({ courseId: 'c2', title: 'X', weight: '10', score: '120' }, state).ok).toBe(false)
  })
})

describe('validateCourse', () => {
  it('builds a course with the next free color slot', () => {
    const state = makeState()
    const r = validateCourse({ code: 'art 101', name: 'Drawing', credits: '3', target: '80' }, state.courses)
    expect(r.ok && r.value).toMatchObject({ code: 'ART 101', colorSlot: 2, credits: 3, targetPercent: 80 })
  })

  it('rejects duplicate codes and silly credits', () => {
    const state = makeState()
    const r = validateCourse({ code: 'cs201', name: 'Again', credits: '40', target: '80' }, state.courses)
    expect(!r.ok && Object.keys(r.errors).sort()).toEqual(['code', 'credits'])
  })

  it('folds courses past the eighth slot into a neutral color', () => {
    const courses = Array.from({ length: 8 }, (_, i) => ({
      id: `c${i}`,
      code: `C${i}`,
      name: '',
      credits: 1,
      colorSlot: i,
      targetPercent: 70,
    }))
    expect(nextColorSlot(courses)).toBe(8)
  })
})
