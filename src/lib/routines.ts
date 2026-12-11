/** Saved workouts ("routines") you can follow: pure helpers, no Supabase or React. */
import { trackingOf } from './exercises'

export interface RoutineItem {
  exercise: string
  sets: number
  /** Target per set: reps ("10", "8-12"), seconds or minutes, depending on the exercise. */
  reps: string
  /** Rest after each set, in seconds. */
  rest: number
  note?: string
}

export interface Routine {
  id: string
  user_id: string
  name: string
  items: RoutineItem[]
  updated_at?: string
}

/** What the Log screen follows: a saved workout, a course session, or nothing (a blank log). */
export interface Plan {
  title: string
  items: RoutineItem[]
  routineId?: string | null
  courseId?: string | null
  courseDay?: number | null
  /** e.g. "Week 3 · Day 2 of Barbell Strength" */
  subtitle?: string
}

export const DEFAULT_REST = 90

export function defaultItem(exercise: string): RoutineItem {
  const t = trackingOf(exercise)
  if (t === 'time') return { exercise, sets: 3, reps: '30', rest: 45 }
  if (t === 'minutes') return { exercise, sets: 1, reps: '20', rest: 0 }
  if (t === 'reps') return { exercise, sets: 3, reps: '10', rest: 60 }
  return { exercise, sets: 3, reps: '8-12', rest: DEFAULT_REST }
}

/** The number to pre-fill from a target: "8-12" → 8, "10" → 10, "max" → null. */
export function targetNumber(reps: string): number | null {
  const m = reps.match(/\d+/)
  return m ? Number(m[0]) : null
}

/** Check a routine before saving; returns a friendly error or null. */
export function validateRoutine(name: string, items: RoutineItem[]): string | null {
  if (!name.trim()) return 'Give your workout a name.'
  if (name.trim().length > 60) return 'Keep the name under 60 characters.'
  if (items.length === 0) return 'Add at least one exercise.'
  if (items.length > 30) return 'Keep it to 30 exercises.'
  for (const it of items) {
    if (!it.exercise.trim()) return 'Every exercise needs a name.'
    if (!Number.isInteger(it.sets) || it.sets < 1 || it.sets > 20) return `Check the sets for ${it.exercise}.`
    if (!/^\s*(\d{1,4}(\s*-\s*\d{1,4})?|max|amrap)\s*$/i.test(it.reps)) return `Reps for ${it.exercise} should look like 10, 8-12 or max.`
    if (!Number.isInteger(it.rest) || it.rest < 0 || it.rest > 600) return `Rest for ${it.exercise} should be 0–600 seconds.`
  }
  return null
}

/** "3 × 8-12", "3 × 30 s", "20 min". */
export function describeItem(it: RoutineItem): string {
  const t = trackingOf(it.exercise)
  const unit = t === 'time' ? ' s' : t === 'minutes' ? ' min' : ''
  if (t === 'minutes' && it.sets === 1) return `${it.reps}${unit}`
  return `${it.sets} × ${it.reps}${unit}`
}

/** Rough length in minutes: ~40 s of work per set plus the rest, plus timed work. */
export function estimateMinutes(items: RoutineItem[]): number {
  let seconds = 0
  for (const it of items) {
    const t = trackingOf(it.exercise)
    const n = targetNumber(it.reps) ?? 10
    const work = t === 'minutes' ? n * 60 : t === 'time' ? n : 40
    seconds += it.sets * (work + it.rest)
  }
  return Math.max(5, Math.round(seconds / 300) * 5)
}
