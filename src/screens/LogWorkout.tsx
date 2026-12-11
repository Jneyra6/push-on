import { useEffect, useMemo, useState } from 'react'
import { CheckIcon, CloseIcon, DumbbellIcon, PencilIcon, PlusIcon, SearchIcon } from '../components/Icons'
import { LevelPill } from '../components/ui'
import { findExercise, LIBRARY, trackingOf, TRACKING_LABEL } from '../lib/exercises'
import { DEFAULT_REST, describeItem, targetNumber, type Plan } from '../lib/routines'
import { friendlyError, type FeedWorkout, type TrainingApi } from '../lib/supabase'
import { workoutScore, type Sex } from '../lib/strength'
import { draftToSetRows, formatWeight, type DraftExercise, type SetRow, type Unit } from '../lib/workout'
import { Library } from './Library'

let nextKey = 1
const key = () => String(nextKey++)
const blankSet = () => ({ key: key(), reps: '', weight: '' })
const blankExercise = (name = ''): DraftExercise => ({ key: key(), name, sets: [blankSet()] })

/** Your most recent weight for each exercise, newest workout first. */
function lastWeights(workouts: FeedWorkout[]) {
  const map = new Map<string, { weight: number; unit: Unit }>()
  for (const w of workouts) {
    for (const s of w.workout_sets) {
      const k = s.exercise.toLowerCase()
      if (s.weight && !map.has(k)) map.set(k, { weight: s.weight, unit: s.unit })
    }
  }
  return map
}

function draftFromPlan(plan: Plan, last: ReturnType<typeof lastWeights>, unit: Unit): DraftExercise[] {
  if (plan.items.length === 0) return [blankExercise()]
  return plan.items.map((it) => {
    const prev = last.get(it.exercise.toLowerCase())
    const tracksWeight = trackingOf(it.exercise) === 'weight'
    const targetWeight = tracksWeight && prev && prev.unit === unit ? formatWeight(prev.weight) : undefined
    const targetReps = String(targetNumber(it.reps) ?? '')
    return {
      key: key(), name: it.exercise, rest: it.rest, target: describeItem(it),
      sets: Array.from({ length: it.sets }, () => ({ key: key(), reps: '', weight: '', targetReps, targetWeight })),
    }
  })
}

/** Live level for one exercise card while you type, from the sets filled in so far. */
function draftScore(ex: DraftExercise, unit: Unit, bodyweightKg: number | null, sex: Sex | null) {
  if (!ex.name.trim() || !bodyweightKg) return 0
  const rows: SetRow[] = ex.sets
    .filter((s) => Number(s.reps) > 0)
    .map((s, i) => ({ exercise: ex.name, set_number: i + 1, reps: Number(s.reps), weight: Number(s.weight) || null, unit }))
  return workoutScore(rows, bodyweightKg, sex)
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

export function LogWorkout({ plan, myWorkouts, bodyweightKg, sex, api, onSaved, onCancel }: {
  plan: Plan
  myWorkouts: FeedWorkout[]
  bodyweightKg: number | null
  sex: Sex | null
  api: TrainingApi
  onSaved: () => void
  onCancel: () => void
}) {
  const [unit, setUnit] = useState<Unit>(() => (localStorage.getItem('pushon.unit') as Unit) || 'lb')
  const last = useMemo(() => lastWeights(myWorkouts), [myWorkouts])
  const [title, setTitle] = useState(plan.title)
  const [notes, setNotes] = useState('')
  const [exercises, setExercises] = useState<DraftExercise[]>(() => draftFromPlan(plan, last, unit))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  /** Which exercise card is choosing from the library (its key), or 'new' to add one. */
  const [picking, setPicking] = useState<string | null>(null)
  const [restEnd, setRestEnd] = useState<number | null>(null)
  const [now, setNow] = useState(Date.now())
  const following = plan.items.length > 0

  useEffect(() => {
    if (restEnd == null) return
    const id = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(id)
  }, [restEnd])
  const restLeft = restEnd == null ? 0 : Math.max(0, Math.ceil((restEnd - now) / 1000))
  useEffect(() => {
    if (restEnd != null && restLeft === 0) {
      navigator.vibrate?.(300)
      setRestEnd(null)
    }
  }, [restEnd, restLeft])

  const update = (exKey: string, fn: (ex: DraftExercise) => DraftExercise) =>
    setExercises((list) => list.map((ex) => (ex.key === exKey ? fn(ex) : ex)))
  const setField = (exKey: string, setKey: string, field: 'reps' | 'weight', value: string) =>
    update(exKey, (x) => ({ ...x, sets: x.sets.map((y) => (y.key === setKey ? { ...y, [field]: value } : y)) }))

  function toggleDone(ex: DraftExercise, setKey: string) {
    const s = ex.sets.find((y) => y.key === setKey)!
    const done = !s.done
    update(ex.key, (x) => ({
      ...x,
      sets: x.sets.map((y) => (y.key !== setKey ? y : {
        ...y, done,
        // Ticking a set you didn't type in means "did what the plan said".
        reps: done && !y.reps ? y.targetReps ?? '' : y.reps,
        weight: done && !y.weight ? y.targetWeight ?? '' : y.weight,
      })),
    }))
    const rest = ex.rest ?? DEFAULT_REST
    if (done && rest > 0 && trackingOf(ex.name) !== 'minutes') {
      setNow(Date.now())
      setRestEnd(Date.now() + rest * 1000)
    }
  }

  function chooseUnit(u: Unit) {
    setUnit(u)
    localStorage.setItem('pushon.unit', u)
  }

  function pick(name: string) {
    if (picking === 'new') setExercises((list) => [...list.filter((x) => x.name.trim() || x.sets.some((s) => s.reps || s.weight)), blankExercise(name)])
    else if (picking) update(picking, (x) => ({ ...x, name }))
    setPicking(null)
  }

  async function save() {
    setError(null)
    // When following a plan, exercises you didn't do (nothing ticked or typed) are left out.
    const toSave = following ? exercises.filter((x) => x.sets.some((y) => y.reps.trim() || y.weight.trim())) : exercises
    const { rows, error: draftError } = draftToSetRows(toSave, unit)
    if (draftError) return setError(draftError)
    setBusy(true)
    try {
      await api.saveWorkout({ title: title.trim() || 'Workout', notes: notes.trim() || null, rows, plan: following ? plan : null })
      onSaved()
    } catch (err) {
      setError(friendlyError(err))
      setBusy(false)
    }
  }

  if (picking) {
    return <Library title="Choose an exercise" onPick={pick} onClose={() => setPicking(null)} />
  }

  const totalSets = exercises.reduce((n, x) => n + x.sets.length, 0)
  const doneSets = exercises.reduce((n, x) => n + x.sets.filter((s) => s.done).length, 0)

  return (
    <main className="page">
      <div className="screen-head">
        <button className="link muted" onClick={onCancel}>{following ? 'Back' : 'Cancel'}</button>
        <h2>{following ? 'Follow workout' : 'Log workout'}</h2>
        <span />
      </div>

      {plan.subtitle && <p className="plan-subtitle">{plan.subtitle}</p>}

      <section className="card name-card">
        <label className="name-field">
          <PencilIcon size={18} />
          <span>
            <span className="tiny">Workout name</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={60} placeholder="Push day, Leg day…" />
          </span>
        </label>
        <div className="toggle" role="group" aria-label="Weight unit">
          {(['lb', 'kg'] as const).map((u) => (
            <button key={u} className={unit === u ? 'on' : ''} onClick={() => chooseUnit(u)}>{u}</button>
          ))}
        </div>
      </section>

      {following && (
        <div className="follow-progress" aria-label={`${doneSets} of ${totalSets} sets done`}>
          <div className="bar"><span style={{ width: `${(doneSets / Math.max(1, totalSets)) * 100}%`, background: 'var(--accent)' }} /></div>
          <span className="muted small">{doneSets}/{totalSets} sets</span>
        </div>
      )}

      <datalist id="exercise-names">
        {LIBRARY.map((e) => <option key={e.name} value={e.name} />)}
      </datalist>

      {exercises.map((ex, exIndex) => {
        const score = draftScore(ex, unit, bodyweightKg, sex)
        const tracking = trackingOf(ex.name)
        const label = TRACKING_LABEL[tracking]
        const showWeight = tracking === 'weight' || tracking === 'reps'
        const info = findExercise(ex.name)
        const allDone = ex.sets.length > 0 && ex.sets.every((s) => s.done)
        return (
          <section className={`card exercise${allDone ? ' all-done' : ''}`} key={ex.key}>
            <div className="exercise-head">
              <DumbbellIcon size={20} className="muted" />
              <input className="exercise-name" list="exercise-names" value={ex.name} maxLength={60}
                placeholder={`Exercise ${exIndex + 1}`} aria-label={`Exercise ${exIndex + 1} name`}
                onChange={(e) => update(ex.key, (x) => ({ ...x, name: e.target.value }))} />
              {score > 0 && <LevelPill score={score} small />}
              <button className="icon small" aria-label="Choose from the exercise library" onClick={() => setPicking(ex.key)}>
                <SearchIcon size={17} />
              </button>
              {exercises.length > 1 && (
                <button className="icon small" aria-label="Remove exercise"
                  onClick={() => setExercises((list) => list.filter((x) => x.key !== ex.key))}>
                  <CloseIcon size={18} />
                </button>
              )}
            </div>
            {(ex.target || info) && (
              <p className="exercise-hint">
                {ex.target && <strong>Target {ex.target}{ex.rest ? ` · rest ${clock(ex.rest)}` : ''}. </strong>}
                {info?.cue}
              </p>
            )}
            <div className={`sets${following ? ' with-check' : ''}`}>
              <div className="set-head">
                <span>Set</span><span>{label.amount}</span><span>{showWeight ? `Weight (${unit})` : ''}</span><span />
                {following && <span />}
              </div>
              {ex.sets.map((s, i) => (
                <div className={`set-row${s.done ? ' done' : ''}`} key={s.key}>
                  <span className="set-num">{i + 1}</span>
                  <input inputMode="numeric" value={s.reps} placeholder={s.targetReps || '–'} aria-label={`Set ${i + 1} ${label.amount.toLowerCase()}`}
                    onChange={(e) => setField(ex.key, s.key, 'reps', e.target.value)} />
                  {showWeight ? (
                    <input inputMode="decimal" value={s.weight} placeholder={s.targetWeight || '–'} aria-label={`Set ${i + 1} weight`}
                      onChange={(e) => setField(ex.key, s.key, 'weight', e.target.value)} />
                  ) : <span />}
                  {ex.sets.length > 1 ? (
                    <button className="icon small" aria-label={`Remove set ${i + 1}`}
                      onClick={() => update(ex.key, (x) => ({ ...x, sets: x.sets.filter((y) => y.key !== s.key) }))}>
                      <CloseIcon size={15} />
                    </button>
                  ) : <span />}
                  {following && (
                    <button className={`check${s.done ? ' on' : ''}`} aria-label={`Set ${i + 1} done`} aria-pressed={!!s.done}
                      onClick={() => toggleDone(ex, s.key)}>
                      <CheckIcon size={16} />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <button className="outline"
              onClick={() => update(ex.key, (x) => {
                const lastSet = x.sets[x.sets.length - 1]
                // Copy the last set so "same again" is one tap.
                return { ...x, sets: [...x.sets, {
                  key: key(), reps: lastSet?.reps ?? '', weight: lastSet?.weight ?? '',
                  targetReps: lastSet?.targetReps, targetWeight: lastSet?.targetWeight,
                }] }
              })}>
              <PlusIcon size={14} /> Add set
            </button>
          </section>
        )
      })}

      <div className="two-buttons">
        <button className="outline gold-outline big-outline" onClick={() => setExercises((list) => [...list, blankExercise()])}>
          <PlusIcon size={16} /> Add exercise
        </button>
        <button className="outline big-outline" onClick={() => setPicking('new')}>
          <SearchIcon size={16} /> Browse library
        </button>
      </div>

      <textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} rows={2}
        placeholder="Notes (optional): how did it feel?" />

      {error && <p className="error" role="alert">{error}</p>}
      <button className="primary big glow" disabled={busy} onClick={save}>
        {busy ? 'Saving…' : following ? 'Finish & save' : 'Save workout'}
      </button>

      {restEnd != null && (
        <div className="rest-timer" role="timer" aria-live="polite">
          <span className="muted small">Rest</span>
          <strong className="num">{clock(restLeft)}</strong>
          <button className="secondary small" onClick={() => setRestEnd((t) => (t ?? Date.now()) + 15_000)}>+15 s</button>
          <button className="secondary small" onClick={() => setRestEnd(null)}>Skip</button>
        </div>
      )}
    </main>
  )
}
