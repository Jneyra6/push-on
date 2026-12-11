/** Local-only preview with a pretend crew (open http://localhost:5180/?demo). Never included in the live site. */
import { Body } from './screens/Body'
import type { CrewMember } from './lib/supabase'
import type { SetRow } from './lib/workout'

const crew: CrewMember[] = [
  { id: 'me', display_name: 'You', avatar_emoji: '💪', bodyweight: 185, bodyweight_unit: 'lb', sex: 'male' },
  { id: 'sam', display_name: 'Sam', avatar_emoji: '🦁', bodyweight: 140, bodyweight_unit: 'lb', sex: 'female' },
  { id: 'dad', display_name: 'Dad', avatar_emoji: '🐻', bodyweight: 98, bodyweight_unit: 'kg', sex: 'male' },
  { id: 'kai', display_name: 'Kai', avatar_emoji: '⚡', bodyweight: null, bodyweight_unit: 'lb', sex: null },
]

const s = (exercise: string, reps: number, weight: number | null, unit: 'lb' | 'kg' = 'lb'): SetRow =>
  ({ exercise, set_number: 1, reps, weight, unit })

const setsByUser = new Map<string, SetRow[]>([
  ['me', [s('Bench Press', 5, 205), s('Squat', 5, 275), s('Deadlift', 3, 365), s('Overhead Press', 5, 115),
    s('Pull-up', 12, null), s('Dumbbell Curl', 10, 35), s('Calf Raise', 12, 180), s('Zumba', 1, null)]],
  ['sam', [s('Hip Thrust', 8, 225), s('Squat', 5, 155), s('Romanian Deadlift', 8, 135), s('Push-up', 20, null),
    s('Lat Pulldown', 10, 90)]],
  ['dad', [s('Bench Press', 3, 110, 'kg'), s('Barbell Row', 8, 80, 'kg'), s('Shrug', 10, 140, 'kg'),
    s('Leg Press', 10, 220, 'kg'), s('Sit-up', 30, null)]],
  ['kai', [s('Bench Press', 5, 135)]],
])

export function Demo() {
  return (
    <div className="app">
      <header className="topbar">
        <img src="./icon.svg" alt="" width={28} height={28} />
        <span>Push On</span>
        <span className="hello">Demo crew</span>
      </header>
      <Body crew={crew} setsByUser={setsByUser} myId="me" onAddBodyweight={() => alert('Opens Me tab')} />
    </div>
  )
}
