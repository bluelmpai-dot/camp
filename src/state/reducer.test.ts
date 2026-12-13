import { describe, expect, it } from 'vitest'
import { makeState } from '../test/fixtures'
import { reducer } from './reducer'

describe('reducer', () => {
  it('adds, toggles and removes a task without mutating state', () => {
    const s0 = makeState()
    const task = { id: 't', title: 'Read ch. 4', courseId: null, due: '2026-12-13T09:00', kind: 'Reading' as const, done: false }
    const s1 = reducer(s0, { type: 'task/add', task })
    const s2 = reducer(s1, { type: 'task/toggle', id: 't' })
    const s3 = reducer(s2, { type: 'task/remove', id: 't' })

    expect(s0.tasks).toHaveLength(0)
    expect(s1.tasks[0].done).toBe(false)
    expect(s2.tasks[0].done).toBe(true)
    expect(s3.tasks).toHaveLength(0)
  })

  it('renames, removes and restores a daily task in its old place without mutating state', () => {
    const habits = [
      { id: 'a', name: 'Gym', doneDates: ['2026-12-11'] },
      { id: 'b', name: 'Read', doneDates: [] },
      { id: 'c', name: 'Walk', doneDates: [] },
    ]
    const s0 = makeState({ habits })
    const renamed = reducer(s0, { type: 'habit/rename', id: 'a', name: 'Lift weights' })
    const removed = reducer(renamed, { type: 'habit/remove', id: 'a' })
    const restored = reducer(removed, { type: 'habit/restore', habit: renamed.habits[0], index: 0 })

    expect(s0.habits[0].name).toBe('Gym')
    expect(renamed.habits[0]).toEqual({ id: 'a', name: 'Lift weights', doneDates: ['2026-12-11'] })
    expect(removed.habits.map((h) => h.id)).toEqual(['b', 'c'])
    expect(restored.habits.map((h) => h.name)).toEqual(['Lift weights', 'Read', 'Walk'])
  })

  it('restores a daily task at the end when its old place no longer exists', () => {
    const s0 = makeState({ habits: [{ id: 'b', name: 'Read', doneDates: [] }] })
    const s1 = reducer(s0, { type: 'habit/restore', habit: { id: 'a', name: 'Gym', doneDates: [] }, index: 9 })
    expect(s1.habits.map((h) => h.id)).toEqual(['b', 'a'])
  })

  it('merges day logs for the same date', () => {
    const s1 = reducer(makeState(), { type: 'log/upsert', log: { date: '2026-12-12', sleepHours: 7 } })
    const s2 = reducer(s1, { type: 'log/upsert', log: { date: '2026-12-12', waterGlasses: 3 } })
    expect(s2.logs).toEqual([{ date: '2026-12-12', sleepHours: 7, waterGlasses: 3 }])
  })

  it('toggles a habit for a date on and off', () => {
    const s0 = makeState({ habits: [{ id: 'h', name: 'Gym', doneDates: [] }] })
    const s1 = reducer(s0, { type: 'habit/toggle', id: 'h', date: '2026-12-12' })
    const s2 = reducer(s1, { type: 'habit/toggle', id: 'h', date: '2026-12-12' })
    expect(s1.habits[0].doneDates).toEqual(['2026-12-12'])
    expect(s2.habits[0].doneDates).toEqual([])
  })

  it('adds and removes expenses, events, classes and assessments', () => {
    let s = makeState()
    s = reducer(s, { type: 'expense/add', expense: { id: 'x', date: '2026-12-12', amount: 4, category: 'Food', note: 'Coffee' } })
    s = reducer(s, {
      type: 'event/add',
      event: { id: 'e', title: 'Shift', date: '2026-12-12', start: '17:00', end: '21:00', location: '', kind: 'Work' },
    })
    s = reducer(s, {
      type: 'class/add',
      session: { id: 'c', courseId: 'c1', weekday: 1, start: '09:00', end: '10:00', location: '', kind: 'Lab' },
    })
    s = reducer(s, { type: 'assessment/add', assessment: { id: 'a', courseId: 'c1', title: 'Quiz', weight: 5, score: 90 } })
    s = reducer(s, { type: 'course/add', course: { id: 'c9', code: 'ART1', name: 'Art', credits: 2, colorSlot: 2, targetPercent: 70 } })
    expect([s.expenses.length, s.events.length, s.classes.length, s.assessments.length, s.courses.length]).toEqual([1, 1, 1, 1, 3])

    s = reducer(s, { type: 'expense/remove', id: 'x' })
    s = reducer(s, { type: 'event/remove', id: 'e' })
    s = reducer(s, { type: 'class/remove', id: 'c' })
    s = reducer(s, { type: 'assessment/remove', id: 'a' })
    expect([s.expenses.length, s.events.length, s.classes.length, s.assessments.length]).toEqual([0, 0, 0, 0])
  })

  it('updates settings and replaces the whole state', () => {
    const s1 = reducer(makeState(), { type: 'settings/update', settings: { weeklyBudget: 200 } })
    expect(s1.settings.weeklyBudget).toBe(200)
    expect(s1.settings.name).toBe('Sam')

    const fresh = makeState({ tasks: [] })
    expect(reducer(s1, { type: 'state/replace', state: fresh })).toBe(fresh)
  })

  it('syncs Teams assignments: replaces the imported set, keeps local tasks and local ticks', () => {
    const local = { id: 'mine', title: 'Laundry', courseId: null, due: '2026-12-13T09:00', kind: 'Personal' as const, done: false }
    const source = (id: string) => ({ provider: 'teams' as const, externalId: id, className: 'CS 201', webUrl: null })
    const teams = (id: string, done = false) => ({
      id: `teams-${id}`,
      title: id,
      courseId: null,
      due: '2026-12-14T23:59',
      kind: 'Assignment' as const,
      done,
      source: source(id),
    })

    const s0 = makeState({ tasks: [local, { ...teams('old'), done: false }, { ...teams('ticked'), done: true }] })
    const s1 = reducer(s0, { type: 'tasks/sync', provider: 'teams', tasks: [teams('ticked'), teams('new')] })

    expect(s1.tasks.map((t) => t.id)).toEqual(['mine', 'teams-ticked', 'teams-new'])
    // Ticked here but still "working" in Teams: the student's own tick wins
    expect(s1.tasks.find((t) => t.id === 'teams-ticked')?.done).toBe(true)
    expect(s0.tasks).toHaveLength(3)

    // Disconnecting = syncing an empty set, which removes only imported tasks
    const s2 = reducer(s1, { type: 'tasks/sync', provider: 'teams', tasks: [] })
    expect(s2.tasks.map((t) => t.id)).toEqual(['mine'])
  })

  it('syncs Google Calendar events without touching events added by hand', () => {
    const mine = { id: 'mine', title: 'Shift', date: '2026-12-14', start: '16:00', end: '20:00', location: '', kind: 'Work' as const }
    const google = (id: string) => ({
      id: `google-${id}`,
      title: id,
      date: '2026-12-15',
      start: '10:00',
      end: '11:00',
      location: '',
      kind: 'Appointment' as const,
      source: { provider: 'google' as const, externalId: id, webUrl: null },
    })
    const s0 = makeState({ events: [mine, google('old')] })
    const s1 = reducer(s0, { type: 'events/sync', provider: 'google', events: [google('new')] })
    expect(s1.events.map((e) => e.id)).toEqual(['mine', 'google-new'])
    expect(reducer(s1, { type: 'events/sync', provider: 'google', events: [] }).events.map((e) => e.id)).toEqual(['mine'])
  })
})
