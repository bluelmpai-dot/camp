import { describe, expect, it } from 'vitest'
import { NAV_GROUPS, NAV_SECTIONS, groupNumberOf, sectionOfArea } from './sections'

describe('nav sections', () => {
  it('covers every tile on the board exactly once', () => {
    const areas = NAV_SECTIONS.flatMap((s) => s.areas)
    expect(new Set(areas).size).toBe(areas.length)
    expect([...areas].sort()).toEqual(
      ['brief', 'budget', 'checkin', 'due', 'habits', 'mail', 'next', 'recent', 'sched', 'sleep', 'spend', 'tasks', 'week'].sort(),
    )
  })

  it('maps tiles back to their section and group', () => {
    expect(sectionOfArea('recent')?.id).toBe('spending')
    expect(sectionOfArea('next')?.id).toBe('today')
    expect(sectionOfArea('mail')?.id).toBe('outlook')
    expect(sectionOfArea('mail')?.group).toBe('today')
    expect(groupNumberOf('week')).toBe('02')
    expect(NAV_GROUPS.map((g) => g.label)).toEqual(['Today', 'Study', 'Money', 'Wellbeing'])
  })
})
