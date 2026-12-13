import { addDays, toISODate } from './time'
import { SCHEMA_VERSION, type AppState, type Settings } from './types'

export const DEFAULT_SETTINGS: Settings = {
  name: 'Alex',
  currency: 'USD',
  weeklyBudget: 150,
  sleepGoalHours: 8,
  waterGoalGlasses: 8,
  focus: 'both',
}

/** A blank slate: settings kept, every list empty. */
export function createEmptyState(settings: Settings = DEFAULT_SETTINGS): AppState {
  return {
    version: SCHEMA_VERSION,
    settings,
    courses: [],
    classes: [],
    events: [],
    tasks: [],
    assessments: [],
    expenses: [],
    logs: [],
    habits: [],
  }
}

/**
 * Realistic sample data positioned relative to `now`, so the dashboard
 * looks lived-in on whatever day it is first opened.
 */
export function createDemoState(now: Date): AppState {
  const today = toISODate(now)
  const day = (offset: number) => addDays(today, offset)
  const due = (offset: number, time: string) => `${day(offset)}T${time}`

  return {
    ...createEmptyState(),
    courses: [
      { id: 'cs201', code: 'CS201', name: 'Data Structures', credits: 4, colorSlot: 0, targetPercent: 85 },
      { id: 'math210', code: 'MATH210', name: 'Linear Algebra', credits: 3, colorSlot: 1, targetPercent: 80 },
      { id: 'psyc101', code: 'PSYC101', name: 'Intro to Psychology', credits: 3, colorSlot: 2, targetPercent: 80 },
      { id: 'econ150', code: 'ECON150', name: 'Microeconomics', credits: 3, colorSlot: 3, targetPercent: 75 },
      { id: 'writ120', code: 'WRIT120', name: 'Academic Writing', credits: 2, colorSlot: 4, targetPercent: 85 },
    ],
    classes: [
      { id: 'k1', courseId: 'cs201', weekday: 1, start: '09:00', end: '10:30', location: 'Engineering 120', kind: 'Lecture' },
      { id: 'k2', courseId: 'math210', weekday: 1, start: '11:00', end: '12:00', location: 'Science Hall 204', kind: 'Lecture' },
      { id: 'k3', courseId: 'psyc101', weekday: 2, start: '10:00', end: '11:30', location: 'Humanities Aud.', kind: 'Lecture' },
      { id: 'k4', courseId: 'econ150', weekday: 2, start: '14:00', end: '15:30', location: 'Business 310', kind: 'Lecture' },
      { id: 'k5', courseId: 'cs201', weekday: 3, start: '09:00', end: '10:30', location: 'Engineering 120', kind: 'Lecture' },
      { id: 'k6', courseId: 'math210', weekday: 3, start: '13:00', end: '14:00', location: 'Science Hall 012', kind: 'Tutorial' },
      { id: 'k7', courseId: 'writ120', weekday: 3, start: '15:00', end: '16:30', location: 'Library 3F', kind: 'Seminar' },
      { id: 'k8', courseId: 'psyc101', weekday: 4, start: '10:00', end: '11:30', location: 'Humanities Aud.', kind: 'Lecture' },
      { id: 'k9', courseId: 'cs201', weekday: 4, start: '14:00', end: '16:00', location: 'Computer Lab B', kind: 'Lab' },
      { id: 'k10', courseId: 'math210', weekday: 5, start: '11:00', end: '12:00', location: 'Science Hall 204', kind: 'Lecture' },
      { id: 'k11', courseId: 'econ150', weekday: 5, start: '13:00', end: '14:00', location: 'Business 115', kind: 'Tutorial' },
    ],
    events: [
      {
        id: 'v1',
        title: 'Study group — Linear Algebra',
        date: day(0),
        start: '10:00',
        end: '12:00',
        location: 'Library, Room 2.14',
        kind: 'Study',
      },
      { id: 'v2', title: 'Café shift', date: day(0), start: '16:00', end: '20:00', location: 'Bean There Café', kind: 'Work' },
      { id: 'v3', title: 'Film society screening', date: day(1), start: '19:00', end: '21:30', location: 'Student Union', kind: 'Club' },
      { id: 'v4', title: 'Academic advisor', date: day(2), start: '12:30', end: '13:00', location: 'Admin Bldg 105', kind: 'Appointment' },
      { id: 'v5', title: 'Café shift', date: day(3), start: '17:00', end: '21:00', location: 'Bean There Café', kind: 'Work' },
      { id: 'v6', title: 'Climbing with Jo & Priya', date: day(4), start: '18:00', end: '20:00', location: 'Rec Centre', kind: 'Social' },
    ],
    tasks: [
      { id: 't1', title: 'Reading response: memory & sleep', courseId: 'psyc101', due: due(-1, '23:59'), kind: 'Reading', done: false },
      { id: 't2', title: 'Lab 6 — hash tables', courseId: 'cs201', due: due(0, '23:59'), kind: 'Assignment', done: false },
      { id: 't3', title: 'Problem set 9', courseId: 'math210', due: due(1, '17:00'), kind: 'Assignment', done: false },
      { id: 't4', title: 'Renew bus pass', courseId: null, due: due(2, '18:00'), kind: 'Personal', done: false },
      { id: 't5', title: 'Linear Algebra final', courseId: 'math210', due: due(3, '09:00'), kind: 'Exam', done: false },
      { id: 't6', title: 'Data Structures final', courseId: 'cs201', due: due(5, '14:00'), kind: 'Exam', done: false },
      { id: 't7', title: 'Argument essay, final draft', courseId: 'writ120', due: due(6, '23:59'), kind: 'Assignment', done: false },
      { id: 't8', title: 'Market structures worksheet', courseId: 'econ150', due: due(9, '12:00'), kind: 'Assignment', done: false },
      { id: 't9', title: 'Email TA about lab regrade', courseId: 'cs201', due: due(-2, '12:00'), kind: 'Personal', done: true },
      { id: 't10', title: 'Chapter 11 notes', courseId: 'econ150', due: due(-1, '20:00'), kind: 'Reading', done: true },
    ],
    assessments: [
      { id: 'a1', courseId: 'cs201', title: 'Labs 1–5', weight: 15, score: 92 },
      { id: 'a2', courseId: 'cs201', title: 'Midterm', weight: 25, score: 78 },
      { id: 'a3', courseId: 'cs201', title: 'Project', weight: 20, score: 88 },
      { id: 'a4', courseId: 'cs201', title: 'Final exam', weight: 40, score: null },
      { id: 'a5', courseId: 'math210', title: 'Homework', weight: 20, score: 86 },
      { id: 'a6', courseId: 'math210', title: 'Midterm', weight: 30, score: 74 },
      { id: 'a7', courseId: 'math210', title: 'Final exam', weight: 50, score: null },
      { id: 'a8', courseId: 'psyc101', title: 'Quizzes', weight: 15, score: 90 },
      { id: 'a9', courseId: 'psyc101', title: 'Research paper', weight: 25, score: 85 },
      { id: 'a10', courseId: 'psyc101', title: 'Final exam', weight: 60, score: null },
      { id: 'a11', courseId: 'econ150', title: 'Problem sets', weight: 20, score: 81 },
      { id: 'a12', courseId: 'econ150', title: 'Midterm', weight: 30, score: 77 },
      { id: 'a13', courseId: 'econ150', title: 'Final exam', weight: 50, score: null },
      { id: 'a14', courseId: 'writ120', title: 'Essay 1', weight: 30, score: 91 },
      { id: 'a15', courseId: 'writ120', title: 'Essay 2', weight: 30, score: null },
      { id: 'a16', courseId: 'writ120', title: 'Portfolio', weight: 40, score: null },
    ],
    expenses: [
      { id: 'x1', date: day(0), amount: 4.5, category: 'Food', note: 'Oat latte' },
      { id: 'x2', date: day(-1), amount: 38.2, category: 'Groceries', note: 'Weekly shop' },
      { id: 'x3', date: day(-1), amount: 2.75, category: 'Transport', note: 'Bus' },
      { id: 'x4', date: day(-2), amount: 16, category: 'Social', note: 'Pizza night' },
      { id: 'x5', date: day(-3), amount: 24.99, category: 'Books', note: 'Used textbook' },
      { id: 'x6', date: day(-4), amount: 9.5, category: 'Food', note: 'Lunch, dining hall' },
      { id: 'x7', date: day(-5), amount: 12, category: 'Social', note: 'Cinema' },
      { id: 'x8', date: day(-8), amount: 41.3, category: 'Groceries', note: 'Weekly shop' },
    ],
    logs: [
      { date: day(-6), sleepHours: 7.5, waterGlasses: 7, exerciseMinutes: 30, mood: 4 },
      { date: day(-5), sleepHours: 6, waterGlasses: 5, exerciseMinutes: 0, mood: 3 },
      { date: day(-4), sleepHours: 6.5, waterGlasses: 6, exerciseMinutes: 45, mood: 4 },
      { date: day(-3), sleepHours: 8, waterGlasses: 8, exerciseMinutes: 20, mood: 4 },
      { date: day(-2), sleepHours: 5.5, waterGlasses: 4, exerciseMinutes: 0, mood: 2 },
      { date: day(-1), sleepHours: 7, waterGlasses: 6, exerciseMinutes: 60, mood: 3 },
      { date: day(0), sleepHours: 6.5, waterGlasses: 3, mood: 3 },
    ],
    habits: [
      { id: 'h1', name: 'Gym', doneDates: [day(-3), day(-2), day(-1)] },
      { id: 'h2', name: 'Read 20 pages', doneDates: [day(-4), day(-3), day(-2), day(-1), day(0)] },
      { id: 'h3', name: 'Meditate', doneDates: [day(-6), day(-4), day(-1)] },
      { id: 'h4', name: 'Call home', doneDates: [day(-5)] },
    ],
  }
}
