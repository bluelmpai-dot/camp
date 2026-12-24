import { describe, expect, it } from 'vitest'
import type { Assessment, ClassSession, Course, Expense, LifeEvent, Task } from '../domain/types'
import { makeState } from '../test/fixtures'
import { reducer } from './reducer'

const course: Course = { id: 'c1', code: 'BIO110', name: 'Cell Biology', credits: 3, colorSlot: 0, targetPercent: 80 }
const other: Course = { id: 'c2', code: 'CS201', name: 'Data Structures', credits: 4, colorSlot: 1, targetPercent: 85 }
const task: Task = { id: 't1', title: 'Essay', courseId: 'c1', due: '2026-12-14T23:59', kind: 'Assignment', done: true }
const loose: Task = { id: 't2', title: 'Laundry', courseId: null, due: '2026-12-14T20:00', kind: 'Personal', done: false }
const expense: Expense = { id: 'e1', date: '2026-12-12', amount: 4.5, category: 'Food', note: 'Coffee' }
const event: LifeEvent = { id: 'v1', title: 'Shift', date: '2026-12-13', start: '10:00', end: '14:00', location: '', kind: 'Work' }
const session: ClassSession = { id: 's1', courseId: 'c1', weekday: 1, start: '09:00', end: '10:00', location: 'Room 2', kind: 'Lecture' }
const mark: Assessment = { id: 'a1', courseId: 'c1', title: 'Quiz 1', weight: 10, score: 72 }

describe('reducer: editing', () => {
  it('replaces an item by id and leaves the rest alone, without mutating state', () => {
    const s0 = makeState({
      tasks: [task, loose],
      expenses: [expense],
      events: [event],
      classes: [session],
      courses: [course],
    })
    const s1 = reducer(s0, { type: 'task/update', task: { ...task, title: 'Final essay' } })
    const s2 = reducer(s1, { type: 'expense/update', expense: { ...expense, amount: 6 } })
    const s3 = reducer(s2, { type: 'event/update', event: { ...event, start: '11:00' } })
    const s4 = reducer(s3, { type: 'class/update', session: { ...session, location: 'Lab B' } })
    const s5 = reducer(s4, { type: 'course/update', course: { ...course, name: 'Genetics' } })

    expect(s5.tasks.map((t) => t.title)).toEqual(['Final essay', 'Laundry'])
    expect(s5.expenses[0].amount).toBe(6)
    expect(s5.events[0].start).toBe('11:00')
    expect(s5.classes[0].location).toBe('Lab B')
    expect(s5.courses[0].name).toBe('Genetics')
    expect(s0.tasks[0].title).toBe('Essay')
  })

  it('removes a course with its classes and marks, and unlinks its tasks', () => {
    const s0 = makeState({ courses: [course, other], classes: [session], assessments: [mark], tasks: [task, loose] })
    const s1 = reducer(s0, { type: 'course/remove', id: 'c1' })
    expect(s1.courses).toEqual([other])
    expect(s1.classes).toEqual([])
    expect(s1.assessments).toEqual([])
    expect(s1.tasks.find((t) => t.id === 't1')?.courseId).toBeNull()
    expect(s0.courses).toHaveLength(2)
  })

  it('puts a removed course back exactly, with its classes, marks and task links', () => {
    const s0 = makeState({ courses: [course, other], classes: [session], assessments: [mark], tasks: [task, loose] })
    const removed = reducer(s0, { type: 'course/remove', id: 'c1' })
    const restored = reducer(removed, {
      type: 'course/restore',
      course,
      index: 0,
      classes: [session],
      assessments: [mark],
      taskIds: ['t1'],
    })
    expect(restored.courses).toEqual([course, other])
    expect(restored.classes).toEqual([session])
    expect(restored.assessments).toEqual([mark])
    expect(restored.tasks.find((t) => t.id === 't1')?.courseId).toBe('c1')
    expect(restored.tasks.find((t) => t.id === 't2')?.courseId).toBeNull()
  })

  it("clears one day's check-in", () => {
    const s0 = makeState({
      logs: [
        { date: '2026-12-12', sleepHours: 7 },
        { date: '2026-12-11', mood: 4 },
      ],
    })
    const s1 = reducer(s0, { type: 'log/remove', date: '2026-12-12' })
    expect(s1.logs).toEqual([{ date: '2026-12-11', mood: 4 }])
  })
})
