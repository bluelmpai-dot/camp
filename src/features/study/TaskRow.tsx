import { motion } from 'motion/react'
import type { CSSProperties, Ref } from 'react'
import { seriesColor } from '../../components/charts/seriesColor'
import { Icon } from '../../components/ui/Icon'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { taskUrgency, type Urgency } from '../../domain/tasks'
import { parseDateTime, relativeDue } from '../../domain/time'
import type { Course, Severity, Task } from '../../domain/types'
import { useStore } from '../../state/StoreProvider'
import { useUndoableRemove } from '../../state/useUndoableRemove'
import { ROW_MOTION } from '../../lib/motion'
import { RowActions } from '../../components/ui/RowActions'
import { useEdit } from '../edit/EditContext'

const URGENCY_SEVERITY: Partial<Record<Urgency, Severity>> = {
  overdue: 'critical',
  today: 'warning',
}

interface Props {
  readonly task: Task
  readonly course: Course | undefined
  readonly now: Date
  readonly removable?: boolean
  /** Lets a removed row step out of the list's flow while it fades. */
  readonly ref?: Ref<HTMLLIElement>
}

export function TaskRow({ task, course, now, removable = false, ref }: Props) {
  const { dispatch } = useStore()
  const remove = useUndoableRemove()
  const edit = useEdit()
  const severity = URGENCY_SEVERITY[taskUrgency(task, now)]
  const dueText = relativeDue(parseDateTime(task.due), now)

  return (
    <motion.li ref={ref} className="row task-row" data-done={task.done} {...ROW_MOTION}>
      <button
        type="button"
        role="checkbox"
        aria-checked={task.done}
        aria-label={`Mark "${task.title}" ${task.done ? 'not done' : 'done'}`}
        className="check pressable"
        onClick={() => dispatch({ type: 'task/toggle', id: task.id })}
      >
        <Icon name="check" size={14} strokeWidth={3} />
      </button>
      <div className="row-main">
        <p className="t-body task-title">{task.title}</p>
        <div className="row-meta">
          {course && (
            <span className="chip">
              <span className="swatch" style={{ '--swatch': seriesColor(course.colorSlot) } as CSSProperties} />
              {course.code}
            </span>
          )}
          {task.kind !== 'Assignment' && <span className="chip">{task.kind}</span>}
          {task.source?.provider === 'teams' &&
            (task.source.webUrl ? (
              <a
                className="chip chip-link"
                href={task.source.webUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open "${task.title}" in Teams`}
                title={task.source.className}
              >
                Teams <Icon name="external" size={11} />
              </a>
            ) : (
              <span className="chip" title={task.source.className}>
                Teams
              </span>
            ))}
          {task.done ? (
            <span className="t-caption">Done</span>
          ) : severity ? (
            <StatusBadge severity={severity} label={dueText} size={13} />
          ) : (
            <span className="t-caption">{dueText}</span>
          )}
        </div>
      </div>
      {removable && !task.source && (
        <RowActions
          editLabel={`Edit "${task.title}"`}
          deleteLabel={`Delete "${task.title}"`}
          onEdit={() => edit({ kind: 'task', id: task.id })}
          onDelete={() => remove.task(task.id)}
        />
      )}
      {/* Imported tasks are edited where they came from; the next sync would undo an edit made here */}
      {removable && task.source && (
        <span className="row-actions">
          <button
            type="button"
            className="icon-btn subtle pressable"
            aria-label={`Delete "${task.title}"`}
            onClick={() => remove.task(task.id)}
          >
            <Icon name="trash" size={15} />
          </button>
        </span>
      )}
    </motion.li>
  )
}
