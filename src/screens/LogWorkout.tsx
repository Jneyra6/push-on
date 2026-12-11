import { useState } from 'react'
import { CloseIcon, DumbbellIcon, PencilIcon, PlusIcon } from '../components/Icons'
import { LevelPill } from '../components/ui'
import { friendlyError, supabase } from '../lib/supabase'
import { EXERCISE_NAMES, workoutScore, type Sex } from '../lib/strength'
import { draftToSetRows, type DraftExercise, type SetRow, type Unit } from '../lib/workout'

// Exercises the Body tab can score come first; a few cardio/core moves are logged but not scored.
const COMMON = [...new Set([...EXERCISE_NAMES, 'Plank', 'Run', 'Bike'])]

let nextKey = 1
const key = () => String(nextKey++)
const blankSet = () => ({ key: key(), reps: '', weight: '' })
const blankExercise = (name = ''): DraftExercise => ({ key: key(), name, sets: [blankSet()] })

/** Live level for one exercise card while you type, from the sets filled in so far. */
function draftScore(ex: DraftExercise, unit: Unit, bodyweightKg: number | null, sex: Sex | null) {
  if (!ex.name.trim() || !bodyweightKg) return 0
  const rows: SetRow[] = ex.sets
    .filter((s) => Number(s.reps) > 0)
    .map((s, i) => ({ exercise: ex.name, set_number: i + 1, reps: Number(s.reps), weight: Number(s.weight) || null, unit }))
  return workoutScore(rows, bodyweightKg, sex)
}

export function LogWorkout({ userId, bodyweightKg, sex, onSaved, onCancel }: {
  userId: string
  bodyweightKg: number | null
  sex: Sex | null
  onSaved: () => void
  onCancel: () => void
}) {
  const [title, setTitle] = useState('')
  const [notes, setNotes] = useState('')
  const [unit, setUnit] = useState<Unit>(() => (localStorage.getItem('pushon.unit') as Unit) || 'lb')
  const [exercises, setExercises] = useState<DraftExercise[]>([blankExercise()])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const update = (exKey: string, fn: (ex: DraftExercise) => DraftExercise) =>
    setExercises((list) => list.map((ex) => (ex.key === exKey ? fn(ex) : ex)))
  const setField = (exKey: string, setKey: string, field: 'reps' | 'weight', value: string) =>
    update(exKey, (x) => ({ ...x, sets: x.sets.map((y) => (y.key === setKey ? { ...y, [field]: value } : y)) }))

  function chooseUnit(u: Unit) {
    setUnit(u)
    localStorage.setItem('pushon.unit', u)
  }

  function cancel() {
    setTitle('')
    setNotes('')
    setExercises([blankExercise()])
    setError(null)
    onCancel()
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
      <div className="screen-head">
        <button className="link muted" onClick={cancel}>Cancel</button>
        <h2>Log workout</h2>
        <span />
      </div>

      <section className="card name-card">
        <label className="name-field">
          <PencilIcon size={18} />
          <span>
            <span className="tiny">Workout name</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={60}
              placeholder="Push day, Leg day…" />
          </span>
        </label>
        <div className="toggle" role="group" aria-label="Weight unit">
          {(['lb', 'kg'] as const).map((u) => (
            <button key={u} className={unit === u ? 'on' : ''} onClick={() => chooseUnit(u)}>{u}</button>
          ))}
        </div>
      </section>

      <datalist id="exercise-names">
        {COMMON.map((n) => <option key={n} value={n} />)}
      </datalist>

      {exercises.map((ex, exIndex) => {
        const score = draftScore(ex, unit, bodyweightKg, sex)
        return (
          <section className="card exercise" key={ex.key}>
            <div className="exercise-head">
              <DumbbellIcon size={20} className="muted" />
              <input className="exercise-name" list="exercise-names" value={ex.name} maxLength={60}
                placeholder={`Exercise ${exIndex + 1}`} aria-label={`Exercise ${exIndex + 1} name`}
                onChange={(e) => update(ex.key, (x) => ({ ...x, name: e.target.value }))} />
              {score > 0 && <LevelPill score={score} small />}
              {exercises.length > 1 && (
                <button className="icon small" aria-label="Remove exercise"
                  onClick={() => setExercises((list) => list.filter((x) => x.key !== ex.key))}>
                  <CloseIcon size={18} />
                </button>
              )}
            </div>
            <div className="sets">
              <div className="set-head"><span>Set</span><span>Reps</span><span>Weight ({unit})</span><span /></div>
              {ex.sets.map((s, i) => (
                <div className="set-row" key={s.key}>
                  <span className="set-num">{i + 1}</span>
                  <input inputMode="numeric" value={s.reps} placeholder="–" aria-label={`Set ${i + 1} reps`}
                    onChange={(e) => setField(ex.key, s.key, 'reps', e.target.value)} />
                  <input inputMode="decimal" value={s.weight} placeholder="–" aria-label={`Set ${i + 1} weight`}
                    onChange={(e) => setField(ex.key, s.key, 'weight', e.target.value)} />
                  {ex.sets.length > 1 ? (
                    <button className="icon small" aria-label={`Remove set ${i + 1}`}
                      onClick={() => update(ex.key, (x) => ({ ...x, sets: x.sets.filter((y) => y.key !== s.key) }))}>
                      <CloseIcon size={15} />
                    </button>
                  ) : <span />}
                </div>
              ))}
            </div>
            <button className="outline"
              onClick={() => update(ex.key, (x) => {
                const last = x.sets[x.sets.length - 1]
                // Copy the last set so "same again" is one tap.
                return { ...x, sets: [...x.sets, { key: key(), reps: last?.reps ?? '', weight: last?.weight ?? '' }] }
              })}>
              <PlusIcon size={14} /> Add set
            </button>
          </section>
        )
      })}

      <button className="outline gold-outline big-outline"
        onClick={() => setExercises((list) => [...list, blankExercise()])}>
        <PlusIcon size={16} /> Add exercise
      </button>

      <textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} rows={2}
        placeholder="Notes (optional): how did it feel?" />

      {error && <p className="error" role="alert">{error}</p>}
      <button className="primary big glow" disabled={busy} onClick={save}>
        {busy ? 'Saving…' : 'Save workout'}
      </button>
    </main>
  )
}
