import { describe, expect, it } from 'vitest'
import { makeState } from '../test/fixtures'
import { buildBriefing } from './briefing'

const now = new Date(2026, 11, 12, 12, 0)

describe('buildBriefing', () => {
  it('says all is well when nothing needs attention', () => {
    const alerts = buildBriefing(makeState(), now)
    expect(alerts).toHaveLength(1)
    expect(alerts[0]).toMatchObject({ severity: 'good' })
  })

  it('flags overdue tasks, upcoming exams and overspending, most severe first', () => {
    const state = makeState({
      tasks: [
        { id: 't1', title: 'Lab report', courseId: 'c1', due: '2026-12-11T23:59', kind: 'Assignment', done: false },
        { id: 't2', title: 'Final exam', courseId: 'c2', due: '2026-12-16T09:00', kind: 'Exam', done: false },
        { id: 't3', title: 'Essay', courseId: null, due: '2026-12-12T20:00', kind: 'Assignment', done: false },
      ],
      expenses: [{ id: 'x', date: '2026-12-08', amount: 500, category: 'Other', note: '' }],
    })
    const alerts = buildBriefing(state, now)
    expect(alerts.map((a) => a.severity)).toEqual(['critical', 'critical', 'serious', 'warning'])
    expect(alerts.map((a) => a.topic)).toEqual(['tasks', 'budget', 'exams', 'tasks'])
    expect(alerts[0].title).toContain('Lab report')
  })

  it('flags a course trending below target with the score needed', () => {
    const state = makeState({
      assessments: [
        { id: 'a1', courseId: 'c1', title: 'Midterm', weight: 50, score: 70 },
        { id: 'a2', courseId: 'c1', title: 'Final', weight: 50, score: null },
      ],
    })
    const [alert] = buildBriefing(state, now)
    expect(alert).toMatchObject({ severity: 'serious', topic: 'grades' })
    expect(alert.detail).toContain('100%')
  })

  it('leaves grades out of the briefing for someone who does not study', () => {
    const base = makeState({
      assessments: [
        { id: 'a1', courseId: 'c1', title: 'Midterm', weight: 50, score: 70 },
        { id: 'a2', courseId: 'c1', title: 'Final', weight: 50, score: null },
      ],
    })
    const alerts = buildBriefing({ ...base, settings: { ...base.settings, focus: 'work' } }, now)
    expect(alerts.map((a) => a.topic)).not.toContain('grades')
  })

  it('flags low sleep and habits about to break', () => {
    const state = makeState({
      logs: [
        { date: '2026-12-10', sleepHours: 5 },
        { date: '2026-12-11', sleepHours: 6 },
        { date: '2026-12-12', sleepHours: 5.5 },
      ],
      habits: [{ id: 'h', name: 'Gym', doneDates: ['2026-12-10', '2026-12-11'] }],
    })
    const alerts = buildBriefing(state, now)
    expect(alerts.map((a) => a.topic)).toEqual(['sleep', 'habits'])
    expect(alerts.every((a) => a.severity === 'warning')).toBe(true)
  })
})
