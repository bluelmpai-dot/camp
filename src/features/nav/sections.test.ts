import { describe, expect, it } from 'vitest'
import { NAV_GROUPS, NAV_SECTIONS, activeSectionAt, groupOf, readingLine, sectionOfArea } from './sections'

describe('nav sections', () => {
  it('covers every tile on the board exactly once', () => {
    const areas = NAV_SECTIONS.flatMap((s) => s.areas)
    expect(new Set(areas).size).toBe(areas.length)
    expect([...areas].sort()).toEqual(
      [
        'brief',
        'budget',
        'checkin',
        'due',
        'grades',
        'habits',
        'mail',
        'next',
        'recent',
        'sched',
        'sleep',
        'spend',
        'tasks',
        'week',
      ].sort(),
    )
  })

  it('maps tiles back to their section and group', () => {
    expect(sectionOfArea('recent')?.id).toBe('spending')
    expect(sectionOfArea('next')?.id).toBe('today')
    expect(sectionOfArea('mail')?.id).toBe('outlook')
    expect(groupOf('outlook').label).toBe('Today')
    expect(groupOf('grades').label).toBe('Study')
    expect(NAV_GROUPS.map((g) => g.label)).toEqual(['Today', 'Study', 'Money', 'Wellbeing'])
  })

  it('picks the section of the tile under the reading line, preferring nav order when tiles sit side by side', () => {
    const tiles = [
      { area: 'tasks', top: 100, bottom: 600 },
      { area: 'grades', top: 100, bottom: 500 },
      { area: 'spend', top: 620, bottom: 900 },
    ] as const
    expect(activeSectionAt(tiles, 300)).toBe('assignments')
    expect(activeSectionAt(tiles, 700)).toBe('spending')
  })

  it('falls back to the nearest tile above when the line is in a gap, and to the first section at the top', () => {
    const tiles = [
      { area: 'brief', top: 100, bottom: 400 },
      { area: 'budget', top: 420, bottom: 800 },
    ] as const
    expect(activeSectionAt(tiles, 410)).toBe('today')
    expect(activeSectionAt(tiles, 50)).toBe('today')
    expect(activeSectionAt([], 50)).toBe('today')
  })
})

describe('readingLine', () => {
  it('sits 30% down the area below the header while there is plenty left to scroll', () => {
    expect(readingLine({ top: 100, height: 1100, remaining: 5000 })).toBe(400)
  })

  it('slides to the bottom of the window as the page runs out', () => {
    expect(readingLine({ top: 100, height: 1100, remaining: 350 })).toBe(750)
    expect(readingLine({ top: 100, height: 1100, remaining: 0 })).toBe(1099)
  })
})
