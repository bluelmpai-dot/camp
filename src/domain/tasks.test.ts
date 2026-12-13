import { describe, expect, it } from 'vitest'
import type { Task } from './types'
import { dueWithin, overdueTasks, sortTasks, taskUrgency } from './tasks'

const now = new Date(2026, 11, 12, 12, 0)

function task(id: string, due: string, done = false): Task {
  return { id, title: id, courseId: null, due, kind: 'Assignment', done }
}

const tasks = [
  task('later', '2026-12-20T09:00'),
  task('overdue', '2026-12-11T23:59'),
  task('today', '2026-12-12T18:00'),
  task('soon', '2026-12-13T23:59'),
  task('finished', '2026-12-10T09:00', true),
]

describe('taskUrgency', () => {
  it('classifies tasks by how close their deadline is', () => {
    expect(tasks.map((t) => taskUrgency(t, now))).toEqual(['later', 'overdue', 'today', 'soon', 'done'])
  })
})

describe('sortTasks', () => {
  it('puts open tasks first by deadline and done tasks last', () => {
    expect(sortTasks(tasks).map((t) => t.id)).toEqual(['overdue', 'today', 'soon', 'later', 'finished'])
  })

  it('does not mutate the input', () => {
    const copy = [...tasks]
    sortTasks(tasks)
    expect(tasks).toEqual(copy)
  })
})

describe('filters', () => {
  it('lists open tasks due within a window', () => {
    expect(dueWithin(tasks, now, 48).map((t) => t.id)).toEqual(['today', 'soon'])
  })

  it('lists open overdue tasks', () => {
    expect(overdueTasks(tasks, now).map((t) => t.id)).toEqual(['overdue'])
  })
})
