import { useState } from 'react'
import { friendlyError, supabase } from '../lib/supabase'
import { EXERCISE_NAMES } from '../lib/strength'
import { draftToSetRows, type DraftExercise, type Unit } from '../lib/workout'

// Exercises the Body tab can score come first; a few cardio/core moves are logged but not scored.
const COMMON = [...EXERCISE_NAMES, 'Lunge', 'Plank', 'Run', 'Bike']

let nextKey = 1
const key = () => String(nextKey++)
const blankSet = () => ({ key: key(), reps: '', weight: '' })
const blankExercise = (name = ''): DraftExercise => ({ key: key(), name, sets: [blankSet()] })

export function LogWorkout({ userId, onSaved }: { userId: string; onSaved: () => void }) {
  const [title, setTitle] = useState('')
  const [notes, setNotes] = useState('')
  const [unit, setUnit] = useState<Unit>(() => (localStorage.getItem('pushon.unit') as Unit) || 'lb')
  const [exercises, setExercises] = useState<DraftExercise[]>([blankExercise()])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const update = (exKey: string, fn: (ex: DraftExercise) => DraftExercise) =>
    setExercises((list) => list.map((ex) => (ex.key === exKey ? fn(ex) : ex)))

  function chooseUnit(u: Unit) {
    setUnit(u)
    localStorage.setItem('pushon.unit', u)
  }

  async function save() {
    setError(null)
    const { rows, error: draftError } = draftToSetRows(exercises, unit)
    if (draftError) return setError(draftError)
    setBusy(true)
    try {
      const { data: workout, error } = await supabase
        .from('workouts')
        .insert({ user_id: userId, title: title.trim() || 'Workout', notes: notes.trim() || null })
        .select('id')
        .single()
      if (error) throw error
      const { error: setsError } = await supabase
        .from('workout_sets')
        .insert(rows.map((r) => ({ ...r, workout_id: workout.id })))
      if (setsError) {
        // Don't leave an empty workout behind.
        await supabase.from('workouts').delete().eq('id', workout.id)
        throw setsError
      }
      setTitle('')
      setNotes('')
      setExercises([blankExercise()])
      onSaved()
    } catch (err) {
      setError(friendlyError(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="page">
      <div className="row between">
        <h2>Log a workout</h2>
        <div className="toggle" role="group" aria-label="Weight unit">
          {(['lb', 'kg'] as const).map((u) => (
            <button key={u} className={unit === u ? 'on' : ''} onClick={() => chooseUnit(u)}>{u}</button>
          ))}
        </div>
      </div>

      <input className="title-input" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={60}
        placeholder="Name it (Leg day, Morning run…)" />

      <datalist id="exercise-names">
        {COMMON.map((n) => <option key={n} value={n} />)}
      </datalist>

      {exercises.map((ex, exIndex) => (
        <section className="card exercise" key={ex.key}>
          <div className="row">
            <input className="exercise-name" list="exercise-names" value={ex.name} maxLength={60}
              placeholder={`Exercise ${exIndex + 1}`}
              onChange={(e) => update(ex.key, (x) => ({ ...x, name: e.target.value }))} />
            {exercises.length > 1 && (
              <button className="icon" aria-label="Remove exercise"
                onClick={() => setExercises((list) => list.filter((x) => x.key !== ex.key))}>✕</button>
            )}
          </div>
          <div className="sets">
            <div className="set-head"><span>Set</span><span>Reps</span><span>Weight ({unit})</span><span /></div>
            {ex.sets.map((s, i) => (
              <div className="set-row" key={s.key}>
                <span className="set-num">{i + 1}</span>
                <input inputMode="numeric" value={s.reps} placeholder="–" aria-label={`Set ${i + 1} reps`}
                  onChange={(e) => update(ex.key, (x) => ({
                    ...x, sets: x.sets.map((y) => (y.key === s.key ? { ...y, reps: e.target.value } : y)),
                  }))} />
                <input inputMode="decimal" value={s.weight} placeholder="–" aria-label={`Set ${i + 1} weight`}
                  onChange={(e) => update(ex.key, (x) => ({
                    ...x, sets: x.sets.map((y) => (y.key === s.key ? { ...y, weight: e.target.value } : y)),
                  }))} />
                {ex.sets.length > 1 ? (
                  <button className="icon small" aria-label={`Remove set ${i + 1}`}
                    onClick={() => update(ex.key, (x) => ({ ...x, sets: x.sets.filter((y) => y.key !== s.key) }))}>
                    −
                  </button>
                ) : <span />}
              </div>
            ))}
          </div>
          <button className="link"
            onClick={() => update(ex.key, (x) => {
              const last = x.sets[x.sets.length - 1]
              // Copy the last set so "same again" is one tap.
              return { ...x, sets: [...x.sets, { key: key(), reps: last?.reps ?? '', weight: last?.weight ?? '' }] }
            })}>
            + Add set
          </button>
        </section>
      ))}

      <button className="secondary" onClick={() => setExercises((list) => [...list, blankExercise()])}>
        + Add exercise
      </button>

      <textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} rows={2}
        placeholder="Notes (optional): how did it feel?" />

      {error && <p className="error" role="alert">{error}</p>}
      <button className="primary big" disabled={busy} onClick={save}>
        {busy ? 'Saving…' : 'Save workout 💪'}
      </button>
    </main>
  )
}
