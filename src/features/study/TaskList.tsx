import { AnimatePresence } from 'motion/react'
import { useState } from 'react'
import { Card } from '../../components/ui/Card'
import { Icon } from '../../components/ui/Icon'
import { Segmented } from '../../components/ui/Segmented'
import { Swap } from '../../components/ui/Swap'
import { focusOf, TASKS_TITLE } from '../../domain/focus'
import { groupTasks } from '../../domain/tasks'
import { useTeams } from '../../integrations/ConnectionsProvider'
import { useStore } from '../../state/StoreProvider'
import type { OpenAdd } from '../add/addKinds'
import { TaskRow } from './TaskRow'

const FILTERS = ['Open', 'Done', 'All'] as const
type Filter = (typeof FILTERS)[number]

export function TaskList({ now, onAdd }: { now: Date; onAdd: OpenAdd }) {
  const { state } = useStore()
  const [filter, setFilter] = useState<Filter>('Open')
  const courseById = new Map(state.courses.map((c) => [c.id, c]))
  const groups = groupTasks(
    state.tasks.filter((t) => (filter === 'All' ? true : filter === 'Done' ? t.done : !t.done)),
    now,
  )
  const openCount = state.tasks.filter((t) => !t.done).length
  const teams = useTeams()
  const fromTeams = state.tasks.filter((t) => t.source?.provider === 'teams' && !t.done).length

  return (
    <Card
      area="tasks"
      icon="check"
      title={TASKS_TITLE[focusOf(state.settings)]}
      caption={fromTeams > 0 ? `${openCount} open · ${fromTeams} from Teams` : `${openCount} open`}
      action={
        <div className="card-actions">
          <Segmented options={FILTERS} value={filter} onChange={setFilter} label="Filter tasks" />
          {teams.account && (
            <button
              type="button"
              className="icon-btn pressable"
              aria-label="Sync with Teams"
              title={teams.status === 'syncing' ? 'Syncing…' : 'Sync with Teams'}
              data-busy={teams.status === 'syncing'}
              disabled={teams.status === 'syncing'}
              onClick={() => void teams.sync()}
            >
              <Icon name="sync" size={16} className="spin-when-busy" />
            </button>
          )}
          <button type="button" className="icon-btn pressable" aria-label="Add task" onClick={() => onAdd('Task')}>
            <Icon name="plus" size={16} />
          </button>
        </div>
      }
    >
      <Swap id={filter}>
        {groups.length === 0 ? (
          <p className="empty">{filter === 'Done' ? 'Nothing completed yet.' : 'All caught up.'}</p>
        ) : (
          <div className="task-groups">
            {groups.map((g) => (
              <section key={g.label} className="task-group" aria-label={g.label}>
                <h3 className="task-group-head">
                  {g.label} <span className="tabular">{g.tasks.length}</span>
                </h3>
                <ul className="list task-list">
                  <AnimatePresence initial={false} mode="popLayout">
                    {g.tasks.map((t) => (
                      <TaskRow key={t.id} task={t} course={t.courseId ? courseById.get(t.courseId) : undefined} now={now} removable />
                    ))}
                  </AnimatePresence>
                </ul>
              </section>
            ))}
          </div>
        )}
      </Swap>
    </Card>
  )
}
