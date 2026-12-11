/** Local-only preview with a pretend crew (open http://localhost:5180/?demo). Never included in the live site. */
import { AppShell } from './App'
import type { CrewMember, FeedWorkout, Group } from './lib/supabase'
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

const setsByUser = new Map<string, SetRow[]>()
for (const x of feed) setsByUser.set(x.user_id, [...(setsByUser.get(x.user_id) ?? []), ...x.workout_sets])

export function Demo() {
  return (
    <AppShell userId="me" crew={crew} groups={groups} feed={feed} mine={feed.filter((x) => x.user_id === 'me')}
      setsByUser={setsByUser} loading={false} error={null} onReload={() => {}} onAddGroup={() => {}} />
  )
}
