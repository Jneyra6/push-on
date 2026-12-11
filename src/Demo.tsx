/** Local-only preview with a pretend crew (open http://localhost:5180/?demo). Never included in the live site. */
import { useState } from 'react'
import { AppShell } from './App'
import type { Routine } from './lib/routines'
import type { CrewMember, Enrollment, FeedWorkout, Group, TrainingApi } from './lib/supabase'
import type { SetRow } from './lib/workout'

const crew: CrewMember[] = [
  { id: 'me', display_name: 'You', avatar_emoji: '💪', bodyweight: 185, bodyweight_unit: 'lb', sex: 'male' },
  { id: 'sam', display_name: 'Sam', avatar_emoji: '🦁', bodyweight: 140, bodyweight_unit: 'lb', sex: 'female' },
  { id: 'dad', display_name: 'Dad', avatar_emoji: '🐻', bodyweight: 98, bodyweight_unit: 'kg', sex: 'male' },
  { id: 'kai', display_name: 'Kai', avatar_emoji: '⚡', bodyweight: null, bodyweight_unit: 'lb', sex: null },
]
const groups: Group[] = [{ id: 'g1', name: 'Family Gym Crew', invite_code: 'P6ZK7R', created_by: 'me' }]

const s = (exercise: string, reps: number, weight: number | null, unit: 'lb' | 'kg' = 'lb', n = 1): SetRow =>
  ({ exercise, set_number: n, reps, weight, unit })

const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString()
const who = (id: string) => { const c = crew.find((m) => m.id === id)!; return { display_name: c.display_name, avatar_emoji: c.avatar_emoji } }
let wid = 0
const w = (user_id: string, h: number, title: string, sets: SetRow[], notes: string | null = null): FeedWorkout =>
  ({ id: `w${++wid}`, user_id, title, performed_at: hoursAgo(h), notes, profiles: who(user_id), workout_sets: sets })

const feed: FeedWorkout[] = [
  w('dad', 2, 'Upper body strength', [s('Bench Press', 3, 110, 'kg'), s('Bench Press', 3, 110, 'kg', 2), s('Barbell Row', 8, 80, 'kg'), s('Shrug', 10, 140, 'kg')], 'Felt strong today. New bench PR!'),
  w('sam', 5, 'Lower body focus', [s('Squat', 5, 155), s('Hip Thrust', 8, 225), s('Romanian Deadlift', 8, 135), s('Lunge', 12, 45)], 'Legs are cooked. Good session!'),
  w('me', 26, 'Push day', [s('Bench Press', 5, 205), s('Bench Press', 5, 205, 'lb', 2), s('Incline Dumbbell Press', 8, 60), s('Overhead Press', 5, 115), s('Dumbbell Curl', 10, 35)]),
  w('me', 50, 'Lower body', [s('Squat', 5, 275), s('Deadlift', 3, 365), s('Calf Raise', 12, 180)]),
  w('me', 74, 'Pull day', [s('Pull-up', 12, null), s('Lat Pulldown', 10, 150), s('Face Pull', 12, 60), s('Lateral Raise', 12, 20), s('Zumba', 1, null)]),
  w('kai', 30, 'First workout', [s('Bench Press', 5, 135)]),
  w('sam', 52, 'Upper', [s('Push-up', 20, null), s('Lat Pulldown', 10, 90)]),
  w('dad', 60, 'Legs', [s('Leg Press', 10, 220, 'kg'), s('Sit-up', 30, null)]),
]

const startRoutines: Routine[] = [
  { id: 'r1', user_id: 'me', name: 'Push day', items: [
    { exercise: 'Bench Press', sets: 4, reps: '5', rest: 150 },
    { exercise: 'Incline Dumbbell Press', sets: 3, reps: '8-12', rest: 90 },
    { exercise: 'Lateral Raise', sets: 3, reps: '12-15', rest: 60 },
    { exercise: 'Tricep Pushdown', sets: 3, reps: '10-12', rest: 60 },
  ] },
  { id: 'r2', user_id: 'sam', name: 'Booty band burner', items: [
    { exercise: 'Band Glute Bridge', sets: 3, reps: '20', rest: 45 },
    { exercise: 'Band Lateral Walk', sets: 3, reps: '15', rest: 45 },
    { exercise: 'Band Kickback', sets: 3, reps: '15', rest: 45 },
  ] },
]
const daysAgo = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString()
const startEnrollments: Enrollment[] = [
  { user_id: 'me', course_id: 'barbell-strength', started_at: daysAgo(10) },
  { user_id: 'dad', course_id: 'barbell-strength', started_at: daysAgo(20) },
  { user_id: 'sam', course_id: 'glutes-legs', started_at: daysAgo(5) },
]
// Two sessions of the course already done.
feed.push(
  { ...w('me', 24 * 8, 'Squat & Bench', [s('Squat', 8, 225), s('Bench Press', 8, 175, 'lb', 2)]), course_id: 'barbell-strength', course_day: 0 },
  { ...w('me', 24 * 6, 'Deadlift & Press', [s('Deadlift', 8, 275), s('Overhead Press', 8, 95, 'lb', 2)]), course_id: 'barbell-strength', course_day: 1 },
)

export function Demo() {
  const [workouts, setWorkouts] = useState(feed)
  const [routines, setRoutines] = useState(startRoutines)
  const [enrollments, setEnrollments] = useState(startEnrollments)

  const setsByUser = new Map<string, SetRow[]>()
  for (const x of workouts) setsByUser.set(x.user_id, [...(setsByUser.get(x.user_id) ?? []), ...x.workout_sets])

  const api: TrainingApi = {
    ready: true,
    async saveWorkout({ title, notes, rows, plan }) {
      setWorkouts((list) => [{
        ...w('me', 0, title, rows, notes), routine_id: plan?.routineId ?? null, course_id: plan?.courseId ?? null, course_day: plan?.courseDay ?? null,
      }, ...list])
    },
    async saveRoutine({ id, name, items }) {
      setRoutines((list) => id ? list.map((r) => (r.id === id ? { ...r, name, items } : r)) : [{ id: `r${Date.now()}`, user_id: 'me', name, items }, ...list])
    },
    async deleteRoutine(id) { setRoutines((list) => list.filter((r) => r.id !== id)) },
    async setCourse(courseId) {
      setEnrollments((list) => [...list.filter((e) => e.user_id !== 'me'),
        ...(courseId ? [{ user_id: 'me', course_id: courseId, started_at: new Date().toISOString() }] : [])])
    },
  }

  const sorted = [...workouts].sort((a, b) => b.performed_at.localeCompare(a.performed_at))
  return (
    <AppShell userId="me" crew={crew} groups={groups} feed={sorted} mine={sorted.filter((x) => x.user_id === 'me')}
      setsByUser={setsByUser} routines={routines} enrollments={enrollments} api={api}
      loading={false} error={null} onReload={() => {}} onAddGroup={() => {}} />
  )
}
