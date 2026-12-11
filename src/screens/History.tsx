import { useState } from 'react'
import { LogIcon } from '../components/Icons'
import { friendlyError, supabase, type FeedWorkout } from '../lib/supabase'
import { WorkoutCard } from './Feed'

/** The Log tab: everything you've logged, newest first, with delete. */
export function History({ workouts, scoreWorkout, onChanged, onLogNew }: {
  workouts: FeedWorkout[]
  scoreWorkout: (w: FeedWorkout) => number
  onChanged: () => void
  onLogNew: () => void
}) {
  const [error, setError] = useState<string | null>(null)

  async function remove(w: FeedWorkout) {
    if (!confirm(`Delete "${w.title}"? This can’t be undone.`)) return
    const { error } = await supabase.from('workouts').delete().eq('id', w.id)
    if (error) setError(friendlyError(error))
    else onChanged()
  }

  return (
    <main className="page">
      <h2 className="row"><LogIcon size={24} className="accent" /> Your workout log</h2>
      {error && <p className="error" role="alert">{error}</p>}
      {workouts.length === 0 && (
        <div className="empty">
          <p>Nothing logged yet.</p>
          <button className="primary" onClick={onLogNew}>Log your first workout</button>
        </div>
      )}
      {workouts.map((w) => <WorkoutCard key={w.id} workout={w} score={scoreWorkout(w)} onDelete={() => remove(w)} />)}
    </main>
  )
}
