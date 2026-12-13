import { seriesColor } from '../../components/charts/seriesColor'
import { Card } from '../../components/ui/Card'
import { Icon } from '../../components/ui/Icon'
import { Meter } from '../../components/ui/Meter'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { courseAverage, gpa, letterGrade, neededOnRemaining } from '../../domain/grades'
import type { Course } from '../../domain/types'
import { useStore } from '../../state/StoreProvider'
import type { OpenAdd } from '../add/addKinds'

const PERCENT = 100

function CourseRow({ course }: { course: Course }) {
  const { state } = useStore()
  const items = state.assessments.filter((a) => a.courseId === course.id)
  const { average, gradedWeight } = courseAverage(items)
  const needed = neededOnRemaining(course.targetPercent, items)
  const onTrack = average !== null && average >= course.targetPercent

  let note = 'No marks yet'
  if (average !== null && needed === null) note = 'Final grade'
  else if (average !== null && needed !== null) {
    note =
      needed > PERCENT
        ? 'Target out of reach'
        : needed <= 0
          ? 'Target secured'
          : `Need ${Math.round(needed)}% on remaining ${PERCENT - gradedWeight}%`
  }

  return (
    <li className="course-row">
      <div className="course-head">
        <span className="swatch" style={{ '--swatch': seriesColor(course.colorSlot) } as React.CSSProperties} />
        <div className="row-main">
          <p className="t-body course-name">
            <strong>{course.code}</strong> <span className="t-caption">{course.name}</span>
          </p>
        </div>
        <span className="course-grade tabular">
          {average === null ? '—' : `${average.toFixed(1)}%`}
          {average !== null && <span className="course-letter">{letterGrade(average)}</span>}
        </span>
      </div>
      <Meter
        fraction={(average ?? 0) / PERCENT}
        mark={course.targetPercent / PERCENT}
        color={seriesColor(course.colorSlot)}
        label={`${course.code} average`}
        valueText={average === null ? 'No marks yet' : `${average.toFixed(1)} percent, target ${course.targetPercent}`}
      />
      <div className="course-foot t-caption">
        {average !== null && (
          <StatusBadge severity={onTrack ? 'good' : 'serious'} label={onTrack ? 'On target' : 'Below target'} size={13} />
        )}
        <span>{note}</span>
        <span className="course-target">Target {course.targetPercent}%</span>
      </div>
    </li>
  )
}

export function GradesCard({ onAdd }: { onAdd: OpenAdd }) {
  const { state } = useStore()
  const currentGpa = gpa(state.courses, state.assessments)
  const credits = state.courses.reduce((sum, c) => sum + c.credits, 0)

  return (
    <Card
      area="grades"
      icon="arrowRight"
      title="Grades"
      caption={`${state.courses.length} courses · ${credits} credits`}
      action={
        <button type="button" className="btn btn-ghost pressable" onClick={() => onAdd('Grade')}>
          <Icon name="plus" size={15} /> Mark
        </button>
      }
    >
      <div className="gpa">
        <span className="t-figure tabular">{currentGpa === null ? '—' : currentGpa.toFixed(2)}</span>
        <span className="t-caption">Term GPA (4.0 scale, from graded work)</span>
      </div>
      {state.courses.length === 0 ? (
        <div className="empty">
          <p>Add your courses to track grades.</p>
          <button type="button" className="btn btn-ghost pressable" onClick={() => onAdd('Course')}>
            <Icon name="plus" size={15} /> Add course
          </button>
        </div>
      ) : (
        <ul className="list courses">
          {state.courses.map((c) => (
            <CourseRow key={c.id} course={c} />
          ))}
        </ul>
      )}
    </Card>
  )
}
