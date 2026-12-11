import { useMemo } from 'react'
import type { FeedWorkout } from '../lib/supabase'
import { friendlyDay, groupSets, summarizeSets, workoutsThisWeek } from '../lib/workout'

export function Feed({ workouts, loading, error, onRefresh, myId }: {
  workouts: FeedWorkout[]
  loading: boolean
  error: string | null
  onRefresh: () => void
  myId: string
}) {
  // This week's workouts per person, most first.
  const board = useMemo(() => {
    const byUser = new Map<string, { name: string; emoji: string; dates: Date[] }>()
    for (const w of workouts) {
      const entry = byUser.get(w.user_id) ?? {
        name: w.profiles?.display_name ?? 'Someone', emoji: w.profiles?.avatar_emoji ?? '💪', dates: [],
      }
      entry.dates.push(new Date(w.performed_at))
      byUser.set(w.user_id, entry)
    }
    return [...byUser.entries()]
      .map(([id, e]) => ({ id, name: e.name, emoji: e.emoji, count: workoutsThisWeek(e.dates) }))
      .filter((e) => e.count > 0)
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
  }, [workouts])

  return (
    <main className="page">
      <div className="row between">
        <h2>Crew feed</h2>
        <button className="link" onClick={onRefresh} disabled={loading}>{loading ? 'Loading…' : '↻ Refresh'}</button>
      </div>

      {board.length > 0 && (
        <section className="card board">
          <h3>This week</h3>
          <ol>
            {board.map((p, i) => (
              <li key={p.id} className={p.id === myId ? 'me' : ''}>
                <span className="place">{i === 0 ? '🔥' : i + 1}</span>
                <span className="who">{p.emoji} {p.name}</span>
                <span className="count">{p.count} {p.count === 1 ? 'workout' : 'workouts'}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {error && <p className="error" role="alert">{error}</p>}
      {!loading && !error && workouts.length === 0 && (
        <div className="empty">
          <p>No workouts yet.</p>
          <p className="muted">Log the first one and get the crew moving!</p>
        </div>
      )}

      {workouts.map((w) => <WorkoutCard key={w.id} workout={w} />)}
    </main>
  )
}

export function WorkoutCard({ workout: w, onDelete }: { workout: FeedWorkout; onDelete?: () => void }) {
  const when = new Date(w.performed_at)
  return (
    <article className="card workout">
      <header className="row between">
        <div>
          <strong>{w.profiles?.avatar_emoji ?? '💪'} {w.profiles?.display_name ?? 'Someone'}</strong>
          <span className="muted"> · {friendlyDay(when)} {when.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</span>
        </div>
        {onDelete && <button className="icon small" aria-label="Delete workout" onClick={onDelete}>🗑</button>}
      </header>
      <h3>{w.title}</h3>
      <ul className="exercises">
        {groupSets(w.workout_sets).map((g) => (
          <li key={g.exercise}><span>{g.exercise}</span><span className="muted">{summarizeSets(g.sets)}</span></li>
        ))}
      </ul>
      {w.notes && <p className="notes">“{w.notes}”</p>}
    </article>
  )
}
