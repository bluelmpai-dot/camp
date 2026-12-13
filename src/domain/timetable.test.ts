import { describe, expect, it } from 'vitest'
import { makeState } from '../test/fixtures'
import { weekTimetable } from './timetable'

const lecture = { courseId: 'c1', location: 'Eng 120', kind: 'Lecture' as const }

describe('weekTimetable', () => {
  it('lays out Monday to Friday and places each weekly class on its day', () => {
    const state = makeState({
      classes: [
        { id: 'k1', weekday: 1, start: '09:00', end: '10:30', ...lecture },
        { id: 'k2', weekday: 3, start: '14:00', end: '15:00', ...lecture, courseId: 'c2', kind: 'Tutorial' },
      ],
    })

    // Any date inside the week resolves to the same Monday-start week
    const tt = weekTimetable(state, '2026-12-16')

    expect(tt.days.map((d) => d.date)).toEqual(['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18'])
    expect(tt.days[0].blocks).toHaveLength(1)
    expect(tt.days[0].blocks[0]).toMatchObject({ id: 'k1', title: 'CS201 Lecture', startMin: 540, endMin: 630, colorSlot: 0 })
    expect(tt.days[2].blocks[0]).toMatchObject({ id: 'k2', title: 'MATH210 Tutorial', colorSlot: 1 })
  })

  it('adds a weekend column only when something is scheduled then', () => {
    const state = makeState({
      events: [{ id: 'e1', title: 'Hike', date: '2026-12-19', start: '10:00', end: '13:00', location: '', kind: 'Social' }],
    })
    const tt = weekTimetable(state, '2026-12-14')
    expect(tt.days.map((d) => d.weekday)).toEqual([1, 2, 3, 4, 5, 6])
    expect(tt.days[5].blocks[0]).toMatchObject({ source: 'event', title: 'Hike', colorSlot: null })
  })

  it('fits the hour range to the earliest start and latest end, with a sensible default', () => {
    const early = makeState({ classes: [{ id: 'k', weekday: 2, start: '07:30', end: '19:15', ...lecture }] })
    expect(weekTimetable(early, '2026-12-14')).toMatchObject({ startHour: 7, endHour: 20 })
    expect(weekTimetable(makeState(), '2026-12-14')).toMatchObject({ startHour: 8, endHour: 18 })
  })

  it('puts overlapping items in side-by-side lanes', () => {
    const state = makeState({
      classes: [{ id: 'k', weekday: 1, start: '10:00', end: '11:00', ...lecture }],
      events: [
        { id: 'e', title: 'Study group', date: '2026-12-14', start: '10:30', end: '12:00', location: '', kind: 'Study' },
        { id: 'f', title: 'Lunch', date: '2026-12-14', start: '12:00', end: '13:00', location: '', kind: 'Social' },
      ],
    })
    const [monday] = weekTimetable(state, '2026-12-14').days
    const lane = Object.fromEntries(monday.blocks.map((b) => [b.id, [b.lane, b.lanes]]))
    expect(lane).toEqual({ k: [0, 2], e: [1, 2], f: [0, 1] })
  })

  it('totals the week of classes, ignoring one-off events', () => {
    const state = makeState({
      classes: [
        { id: 'a', weekday: 1, start: '09:00', end: '10:30', ...lecture },
        { id: 'b', weekday: 4, start: '14:00', end: '16:00', ...lecture, kind: 'Lab' },
      ],
      events: [{ id: 'e', title: 'Shift', date: '2026-12-15', start: '16:00', end: '20:00', location: '', kind: 'Work' }],
    })
    expect(weekTimetable(state, '2026-12-14')).toMatchObject({ classCount: 2, classMinutes: 210 })
  })
})
