import { createClient } from '@supabase/supabase-js'
import config from '../../supabase/public-config.json'
import type { Sex } from './strength'
import type { SetRow, Unit } from './workout'
import type { Plan, RoutineItem } from './routines'

/** Public project URL and publishable key; privacy comes from the row level security rules in supabase/schema.sql. */
export const supabase = createClient(config.url, config.publishableKey, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
})

export interface Profile {
  id: string
  display_name: string
  avatar_emoji: string
  bodyweight: number | null
  bodyweight_unit: Unit
  sex: Sex | null
}

/** Yourself and everyone who shares a group with you. */
export type CrewMember = Profile

export const PROFILE_FIELDS = 'id, display_name, avatar_emoji, bodyweight, bodyweight_unit, sex'

export interface Group {
  id: string
  name: string
  invite_code: string
  created_by: string
}

export interface FeedWorkout {
  id: string
  user_id: string
  title: string
  performed_at: string
  notes: string | null
  profiles: Pick<Profile, 'display_name' | 'avatar_emoji'> | null
  workout_sets: SetRow[]
  /** Set when the workout followed a saved workout or a course session (needs database update 003). */
  routine_id?: string | null
  course_id?: string | null
  course_day?: number | null
}

/** The course someone is following. */
export interface Enrollment {
  user_id: string
  course_id: string
  started_at: string
}

/** Everything that saves training data. The real app talks to Supabase; the local demo keeps it in memory. */
export interface TrainingApi {
  /** False until database update 003 has been run: saved workouts and courses can't be stored yet. */
  ready: boolean
  saveWorkout(w: { title: string; notes: string | null; rows: SetRow[]; plan: Plan | null }): Promise<void>
  saveRoutine(r: { id?: string; name: string; items: RoutineItem[] }): Promise<void>
  deleteRoutine(id: string): Promise<void>
  /** Start (or switch to) a course; null leaves the current one. */
  setCourse(courseId: string | null): Promise<void>
}

/** Turn Supabase/Postgres errors into something a family member can act on. */
export function friendlyError(err: unknown): string {
  const msg = err && typeof err === 'object' && 'message' in err ? String((err as { message: unknown }).message) : String(err)
  if (/invalid login credentials/i.test(msg)) return 'That email and password don’t match. Try again?'
  if (/email not confirmed/i.test(msg)) return 'Check your email and tap the confirmation link first.'
  if (/user already registered/i.test(msg)) return 'That email already has an account. Try signing in.'
  if (/password should be at least/i.test(msg)) return 'Use a password with at least 6 characters.'
  if (/rate limit|too many/i.test(msg)) return 'Too many tries. Wait a minute and try again.'
  if (/failed to fetch|network/i.test(msg)) return 'Can’t reach the server. Check your internet connection.'
  return msg
}
