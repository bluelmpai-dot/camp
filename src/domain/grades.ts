import type { Assessment, Course } from './types'

const FULL_WEIGHT = 100

/** Letter-grade bands on the common US 4.0 scale, highest first. */
const GRADE_BANDS: ReadonlyArray<{ min: number; letter: string; points: number }> = [
  { min: 93, letter: 'A', points: 4.0 },
  { min: 90, letter: 'A-', points: 3.7 },
  { min: 87, letter: 'B+', points: 3.3 },
  { min: 83, letter: 'B', points: 3.0 },
  { min: 80, letter: 'B-', points: 2.7 },
  { min: 77, letter: 'C+', points: 2.3 },
  { min: 73, letter: 'C', points: 2.0 },
  { min: 70, letter: 'C-', points: 1.7 },
  { min: 67, letter: 'D+', points: 1.3 },
  { min: 60, letter: 'D', points: 1.0 },
  { min: 0, letter: 'F', points: 0 },
]

function bandFor(percent: number) {
  return GRADE_BANDS.find((b) => percent >= b.min) ?? GRADE_BANDS[GRADE_BANDS.length - 1]
}

export const letterGrade = (percent: number): string => bandFor(percent).letter
export const percentToGradePoint = (percent: number): number => bandFor(percent).points

export interface CourseAverage {
  /** Weighted average of graded work, in percent; null if nothing is graded. */
  readonly average: number | null
  /** Total weight (percent of final grade) that has been graded. */
  readonly gradedWeight: number
}

export function courseAverage(assessments: readonly Assessment[]): CourseAverage {
  const graded = assessments.filter((a) => a.score !== null)
  const gradedWeight = graded.reduce((sum, a) => sum + a.weight, 0)
  if (gradedWeight === 0) return { average: null, gradedWeight: 0 }
  const points = graded.reduce((sum, a) => sum + a.weight * (a.score ?? 0), 0)
  return { average: points / gradedWeight, gradedWeight }
}

/** Credit-weighted GPA over courses that have at least one graded assessment. */
export function gpa(courses: readonly Course[], assessments: readonly Assessment[]): number | null {
  const graded = courses
    .map((c) => ({ course: c, avg: courseAverage(assessments.filter((a) => a.courseId === c.id)).average }))
    .filter((x): x is { course: Course; avg: number } => x.avg !== null)
  const credits = graded.reduce((sum, x) => sum + x.course.credits, 0)
  if (credits === 0) return null
  return graded.reduce((sum, x) => sum + percentToGradePoint(x.avg) * x.course.credits, 0) / credits
}

/**
 * Average score needed on all ungraded work to finish at targetPercent.
 * Null when every assessment is already graded.
 */
export function neededOnRemaining(targetPercent: number, assessments: readonly Assessment[]): number | null {
  const remainingWeight = assessments.filter((a) => a.score === null).reduce((sum, a) => sum + a.weight, 0)
  if (remainingWeight === 0) return null
  const earned = assessments.reduce((sum, a) => sum + (a.score === null ? 0 : (a.weight * a.score) / FULL_WEIGHT), 0)
  return ((targetPercent - earned) / remainingWeight) * FULL_WEIGHT
}
