import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS } from './seed'
import { defaultTaskKind, focusOf, isFocus, studies, TASKS_LABEL, taskKindsFor, timetableTitle } from './focus'
import { navModel } from '../features/nav/sections'

describe('focus', () => {
  it('treats boards saved before the setting existed as a student board', () => {
    const { focus: _omit, ...legacy } = DEFAULT_SETTINGS
    expect(focusOf(legacy)).toBe('study')
    expect(focusOf({ ...DEFAULT_SETTINGS, focus: 'work' })).toBe('work')
  })

  it('accepts only the known focuses', () => {
    expect(isFocus('life')).toBe(true)
    expect(isFocus('school')).toBe(false)
    expect(isFocus(undefined)).toBe(false)
  })

  it('shows study things only to people who study', () => {
    expect(studies('study')).toBe(true)
    expect(studies('both')).toBe(true)
    expect(studies('work')).toBe(false)
    expect(studies('life')).toBe(false)
    expect(taskKindsFor('work')).toEqual(['Work', 'Personal'])
    expect(taskKindsFor('study')).not.toContain('Work')
    expect(defaultTaskKind('study')).toBe('Assignment')
    expect(defaultTaskKind('life')).toBe('Personal')
    expect(timetableTitle('study')).toBe('Class timetable')
    expect(timetableTitle('work')).toBe('Weekly timetable')
  })

  it('names the nav for the person and drops grades when they do not study', () => {
    const work = navModel('work')
    expect(work.groups.map((g) => g.label)).toEqual(['Today', 'Work', 'Money', 'Wellbeing'])
    expect(work.sections.map((s) => s.id)).not.toContain('grades')
    expect(work.sections.find((s) => s.id === 'assignments')?.label).toBe(TASKS_LABEL.work)
    const study = navModel('study')
    expect(study.groups[1].label).toBe('Study')
    expect(study.sections.map((s) => s.id)).toContain('grades')
  })
})
