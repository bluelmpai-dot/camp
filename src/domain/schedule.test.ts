import { describe, expect, it } from 'vitest'
import { makeState } from '../test/fixtures'
import { agendaForDate, currentAndNext } from './schedule'

const state = makeState({
  classes: [
    { id: 's1', courseId: 'c1', weekday: 6, start: '13:00', end: '14:30', location: 'Hall B', kind: 'Lecture' },
    { id: 's2', courseId: 'c2', weekday: 6, start: '09:00', end: '10:00', location: 'Room 4', kind: 'Tutorial' },
    { id: 's3', courseId: 'c2', weekday: 1, start: '09:00', end: '10:00', location: 'Room 4', kind: 'Lecture' },
  ],
  events: [
    { id: 'e1', title: 'Café shift', date: '2026-12-12', start: '17:00', end: '21:00', location: 'Bean There', kind: 'Work' },
    { id: 'e2', title: 'Film club', date: '2026-12-13', start: '19:00', end: '21:00', location: 'Union', kind: 'Club' },
  ],
})

describe('agendaForDate', () => {
  it('merges weekly classes and one-off events for the day, sorted by start time', () => {
    const agenda = agendaForDate(state, '2026-12-12')
    expect(agenda.map((a) => a.id)).toEqual(['s2', 's1', 'e1'])
  })

  it('labels classes with the course code and kind', () => {
    const [first] = agendaForDate(state, '2026-12-12')
    expect(first).toMatchObject({ title: 'MATH210 Tutorial', subtitle: 'Linear Algebra', colorSlot: 1, source: 'class' })
  })

  it('returns an empty agenda on a free day', () => {
    expect(agendaForDate(state, '2026-12-15')).toEqual([])
  })
})

describe('currentAndNext', () => {
  const agenda = agendaForDate(state, '2026-12-12')

  it('finds the item in progress and the one after it', () => {
    const { current, next } = currentAndNext(agenda, 13 * 60 + 15)
    expect(current?.id).toBe('s1')
    expect(next?.id).toBe('e1')
  })

  it('finds the next item when nothing is in progress', () => {
    const { current, next } = currentAndNext(agenda, 11 * 60)
    expect(current).toBeUndefined()
    expect(next?.id).toBe('s1')
  })

  it('returns nothing once the day is over', () => {
    expect(currentAndNext(agenda, 22 * 60)).toEqual({ current: undefined, next: undefined })
  })
})
