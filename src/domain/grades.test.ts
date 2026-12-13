import { describe, expect, it } from 'vitest'
import type { Assessment, Course } from './types'
import { courseAverage, gpa, letterGrade, neededOnRemaining, percentToGradePoint } from './grades'

function a(id: string, courseId: string, weight: number, score: number | null): Assessment {
  return { id, courseId, title: id, weight, score }
}

const courses: Course[] = [
  { id: 'c1', code: 'CS201', name: 'DS', credits: 4, colorSlot: 0, targetPercent: 85 },
  { id: 'c2', code: 'MATH210', name: 'LA', credits: 2, colorSlot: 1, targetPercent: 80 },
  { id: 'c3', code: 'HIST100', name: 'History', credits: 3, colorSlot: 2, targetPercent: 75 },
]

const assessments = [
  a('q1', 'c1', 10, 90),
  a('mid', 'c1', 30, 80),
  a('final', 'c1', 60, null),
  a('hw', 'c2', 50, 70),
  a('exam', 'c2', 50, null),
]

describe('courseAverage', () => {
  it('weights graded work only', () => {
    expect(courseAverage(assessments.filter((x) => x.courseId === 'c1'))).toEqual({ average: 82.5, gradedWeight: 40 })
  })

  it('returns null when nothing has been graded', () => {
    expect(courseAverage([a('x', 'c3', 100, null)])).toEqual({ average: null, gradedWeight: 0 })
  })
})

describe('grade conversion', () => {
  it('maps percentages to letters and 4.0 grade points', () => {
    expect(letterGrade(94)).toBe('A')
    expect(letterGrade(88)).toBe('B+')
    expect(letterGrade(71)).toBe('C-')
    expect(letterGrade(40)).toBe('F')
    expect(percentToGradePoint(94)).toBe(4)
    expect(percentToGradePoint(84)).toBe(3)
    expect(percentToGradePoint(40)).toBe(0)
  })
})

describe('gpa', () => {
  it('is credit-weighted across courses that have a grade', () => {
    // c1: 82.5 -> B- (2.7) x4 credits; c2: 70 -> C- (1.7) x2 credits; c3 has no grades
    expect(gpa(courses, assessments)).toBeCloseTo((2.7 * 4 + 1.7 * 2) / 6, 5)
  })

  it('is null when no course has a grade yet', () => {
    expect(gpa(courses, [])).toBeNull()
  })
})

describe('neededOnRemaining', () => {
  it('computes the average needed on ungraded work to hit the target', () => {
    // have 9 + 24 = 33 points from 40% weight; need 85 -> 52 more from 60% -> 86.67%
    expect(
      neededOnRemaining(
        85,
        assessments.filter((x) => x.courseId === 'c1'),
      ),
    ).toBeCloseTo(86.667, 2)
  })

  it('is null when no weight remains', () => {
    expect(neededOnRemaining(80, [a('x', 'c1', 100, 90)])).toBeNull()
  })
})
