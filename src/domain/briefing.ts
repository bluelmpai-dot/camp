import { focusOf, studies } from './focus'
import { budgetSummary, formatMoney } from './budget'
import { courseAverage, neededOnRemaining } from './grades'
import { dueWithin, overdueTasks } from './tasks'
import { parseDateTime, relativeDue, toISODate } from './time'
import type { AppState, Severity, Task, Topic } from './types'
import { average, habitStreak, isStreakAtRisk, sleepSeries } from './wellbeing'

export const EXAM_LOOKAHEAD_DAYS = 7
export const DUE_SOON_ALERT_HOURS = 24
export const SLEEP_WINDOW_DAYS = 7
/** Minimum logged nights before the sleep average is trusted. */
export const MIN_SLEEP_SAMPLES = 3
/** How far below the sleep goal (hours) before we raise a flag. */
export const SLEEP_SHORTFALL_HOURS = 1
const HOURS_PER_DAY = 24
const PERCENT_CAP = 100

export interface Alert {
  readonly id: string
  readonly severity: Severity
  readonly title: string
  readonly detail: string
  readonly topic: Topic
}

const SEVERITY_RANK: Record<Severity, number> = { critical: 0, serious: 1, warning: 2, good: 3 }

function courseLabel(state: AppState, task: Task): string {
  const course = state.courses.find((c) => c.id === task.courseId)
  return course ? `${course.code} · ` : ''
}

function taskAlerts(state: AppState, now: Date): Alert[] {
  const overdue = overdueTasks(state.tasks, now).map<Alert>((t) => ({
    id: `overdue-${t.id}`,
    severity: 'critical',
    title: `${t.title} is overdue`,
    detail: `${courseLabel(state, t)}${relativeDue(parseDateTime(t.due), now)}`,
    topic: 'tasks',
  }))
  const exams = dueWithin(state.tasks, now, EXAM_LOOKAHEAD_DAYS * HOURS_PER_DAY)
    .filter((t) => t.kind === 'Exam')
    .map<Alert>((t) => ({
      id: `exam-${t.id}`,
      severity: 'serious',
      title: `${t.title} coming up`,
      detail: `${courseLabel(state, t)}${relativeDue(parseDateTime(t.due), now)}`,
      topic: 'exams',
    }))
  const dueSoon = dueWithin(state.tasks, now, DUE_SOON_ALERT_HOURS)
    .filter((t) => t.kind !== 'Exam')
    .map<Alert>((t) => ({
      id: `soon-${t.id}`,
      severity: 'warning',
      title: t.title,
      detail: `${courseLabel(state, t)}${relativeDue(parseDateTime(t.due), now)}`,
      topic: 'tasks',
    }))
  return [...overdue, ...exams, ...dueSoon]
}

function budgetAlerts(state: AppState, today: string): Alert[] {
  const { currency, weeklyBudget } = state.settings
  const s = budgetSummary(state.expenses, weeklyBudget, today)
  if (s.status === 'critical') {
    return [
      {
        id: 'budget',
        severity: 'critical',
        title: 'Over budget this week',
        detail: `${formatMoney(-s.remaining, currency)} over your ${formatMoney(weeklyBudget, currency)} limit`,
        topic: 'budget',
      },
    ]
  }
  if (s.status === 'warning') {
    return [
      {
        id: 'budget',
        severity: 'warning',
        title: 'Spending ahead of pace',
        detail: `Keep to ${formatMoney(s.perDay, currency)}/day to finish the week on budget`,
        topic: 'budget',
      },
    ]
  }
  return []
}

function gradeAlerts(state: AppState): Alert[] {
  return state.courses.flatMap<Alert>((course) => {
    const items = state.assessments.filter((a) => a.courseId === course.id)
    const { average: avg } = courseAverage(items)
    const needed = neededOnRemaining(course.targetPercent, items)
    if (avg === null || needed === null || avg >= course.targetPercent) return []
    const detail =
      needed > PERCENT_CAP
        ? `Target ${course.targetPercent}% is out of reach — consider adjusting it`
        : `Average ${Math.round(needed)}% needed on remaining work to reach ${course.targetPercent}%`
    return [{ id: `grade-${course.id}`, severity: 'serious', title: `${course.code} is at ${avg.toFixed(1)}%`, detail, topic: 'grades' }]
  })
}

function wellbeingAlerts(state: AppState, today: string): Alert[] {
  const nights = sleepSeries(state.logs, today, SLEEP_WINDOW_DAYS).map((p) => p.hours)
  const logged = nights.filter((h) => h !== null).length
  const avgSleep = average(nights)
  const goal = state.settings.sleepGoalHours
  const sleep: Alert[] =
    avgSleep !== null && logged >= MIN_SLEEP_SAMPLES && avgSleep < goal - SLEEP_SHORTFALL_HOURS
      ? [
          {
            id: 'sleep',
            severity: 'warning',
            title: `Averaging ${avgSleep.toFixed(1)}h of sleep`,
            detail: `Your goal is ${goal}h — an earlier night would help`,
            topic: 'sleep',
          },
        ]
      : []
  const habits = state.habits
    .filter((h) => isStreakAtRisk(h, today))
    .map<Alert>((h) => ({
      id: `habit-${h.id}`,
      severity: 'warning',
      title: `Keep your ${habitStreak(h, today)}-day ${h.name} streak`,
      detail: 'Daily task · not done yet today',
      topic: 'habits',
    }))
  return [...sleep, ...habits]
}

/** Everything that needs your attention right now, most severe first. */
export function buildBriefing(state: AppState, now: Date): Alert[] {
  const today = toISODate(now)
  const tasks = taskAlerts(state, now)
  const alerts = [
    ...tasks.filter((a) => a.severity === 'critical'),
    ...budgetAlerts(state, today),
    ...tasks.filter((a) => a.severity !== 'critical'),
    // Grades only matter to someone who studies
    ...(studies(focusOf(state.settings)) ? gradeAlerts(state) : []),
    ...wellbeingAlerts(state, today),
  ]
  if (alerts.length === 0) {
    return [
      {
        id: 'all-good',
        severity: 'good',
        title: "You're on track",
        detail: 'Nothing overdue, budget on pace, habits alive.',
        topic: 'overview',
      },
    ]
  }
  return [...alerts].sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity])
}
