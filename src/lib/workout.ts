/** Pure helpers for workouts: no Supabase or React here, so they are easy to test. */
import { trackingOf } from './exercises'

export type Unit = 'lb' | 'kg'

export interface SetRow {
  exercise: string
  set_number: number
  reps: number | null
  weight: number | null
  unit: Unit
}

/** One exercise being filled in on the Log screen. */
export interface DraftExercise {
  key: string
  name: string
  /** targetReps/targetWeight are what the plan suggests (shown as hints); done = ticked off. */
  sets: { key: string; reps: string; weight: string; targetReps?: string; targetWeight?: string; done?: boolean }[]
  /** From a plan: rest after each set (seconds) and the target, e.g. "3 × 8-12". */
  rest?: number
  target?: string
}

/** Local calendar day as YYYY-MM-DD (not UTC, so a late-night workout counts for the right day). */
export function dayKey(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/**
 * Days in a row with at least one workout, ending today.
 * One rest day is allowed: if there was no workout today yet, the streak still counts from yesterday.
 */
export function dayStreak(workoutDates: Date[], today: Date = new Date()): number {
  const days = new Set(workoutDates.map(dayKey))
  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  if (!days.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1)
  let streak = 0
  while (days.has(dayKey(cursor))) {
    streak++
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}

/** Workouts since Monday of this week. */
export function workoutsThisWeek(workoutDates: Date[], today: Date = new Date()): number {
  const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7))
  return workoutDates.filter((d) => d >= monday).length
}

/** Group sets by exercise, keeping the order exercises were done in. */
export function groupSets(sets: SetRow[]): { exercise: string; sets: SetRow[] }[] {
  const order: string[] = []
  const map = new Map<string, SetRow[]>()
  for (const s of [...sets].sort((a, b) => a.set_number - b.set_number)) {
    if (!map.has(s.exercise)) {
      map.set(s.exercise, [])
      order.push(s.exercise)
    }
    map.get(s.exercise)!.push(s)
  }
  return order.map((exercise) => ({ exercise, sets: map.get(exercise)! }))
}

/** "3 × 5 @ 225 lb", or "5, 5, 3 reps @ 225 lb" when reps differ, or "3 sets" when nothing was entered. */
export function summarizeSets(sets: SetRow[]): string {
  const reps = sets.map((s) => s.reps)
  const weights = sets.map((s) => s.weight).filter((w): w is number => w != null && w > 0)
  const unit = sets[0]?.unit ?? 'lb'
  const anyReps = reps.some((r) => r != null)
  const tracking = trackingOf(sets[0]?.exercise ?? '')
  // Timed moves store seconds (or minutes for cardio) in the reps column.
  const per = tracking === 'time' ? ' s' : tracking === 'minutes' ? ' min' : ''
  let text: string
  if (!anyReps) text = `${sets.length} ${sets.length === 1 ? 'set' : 'sets'}`
  else if (tracking === 'minutes') text = `${reps.reduce<number>((n, r) => n + (r ?? 0), 0)} min`
  else if (reps.every((r) => r === reps[0])) text = `${sets.length} × ${reps[0]}${per}`
  else text = `${reps.map((r) => r ?? '–').join(', ')}${per || ' reps'}`
  if (weights.length) {
    const top = Math.max(...weights)
    const same = weights.every((w) => w === top)
    text += ` @ ${same ? '' : 'up to '}${formatWeight(top)} ${unit}`
  }
  return text
}

export function formatWeight(w: number): string {
  return Number.isInteger(w) ? String(w) : w.toFixed(1).replace(/\.0$/, '')
}

/** Total weight moved (reps × weight), per unit. */
export function totalVolume(sets: SetRow[]): { lb: number; kg: number } {
  const total = { lb: 0, kg: 0 }
  for (const s of sets) if (s.reps && s.weight) total[s.unit] += s.reps * s.weight
  return total
}

/** Turn the Log screen's draft into rows for Supabase. Skips blank exercises and fully blank sets. */
export function draftToSetRows(draft: DraftExercise[], unit: Unit): { rows: SetRow[]; error: string | null } {
  const rows: SetRow[] = []
  let setNumber = 1
  for (const ex of draft) {
    const name = ex.name.trim()
    const filled = ex.sets.filter((s) => s.reps.trim() !== '' || s.weight.trim() !== '')
    if (!name && filled.length === 0) continue
    if (!name) return { rows: [], error: 'Give every exercise a name.' }
    if (name.length > 60) return { rows: [], error: `"${name.slice(0, 20)}…" is too long a name.` }
    const sets = filled.length ? filled : [{ key: '', reps: '', weight: '' }]
    for (const s of sets) {
      const reps = s.reps.trim() === '' ? null : Number(s.reps)
      const weight = s.weight.trim() === '' ? null : Number(s.weight)
      if (reps != null && (!Number.isInteger(reps) || reps < 0 || reps > 1000))
        return { rows: [], error: `Check the reps for ${name}.` }
      if (weight != null && (!Number.isFinite(weight) || weight < 0 || weight > 2000))
        return { rows: [], error: `Check the weight for ${name}.` }
      if (setNumber > 50) return { rows: [], error: 'That is a lot of sets! Keep it to 50 per workout.' }
      rows.push({ exercise: name, set_number: setNumber++, reps, weight, unit })
    }
  }
  if (rows.length === 0) return { rows: [], error: 'Add at least one exercise.' }
  return { rows, error: null }
}

/** "Today", "Yesterday", "Mon", or "Dec 3". */
export function friendlyDay(date: Date, today: Date = new Date()): string {
  const t = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const diff = Math.round((t.getTime() - d.getTime()) / 86_400_000)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Yesterday'
  if (diff > 1 && diff < 7) return d.toLocaleDateString(undefined, { weekday: 'short' })
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

/** Short "how long ago" label for feed cards: "Just now", "5m ago", "3h ago", "Yesterday", "Mon", "Dec 4". */
export function timeAgo(date: Date, now: Date = new Date()): string {
  const minutes = Math.floor((now.getTime() - date.getTime()) / 60_000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`
  if (minutes < 12 * 60) return `${Math.floor(minutes / 60)}h ago`
  return friendlyDay(date, now)
}
