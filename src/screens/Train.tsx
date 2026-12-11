import { useMemo, useState } from 'react'
import {
  ArrowDownIcon, ArrowUpIcon, BookIcon, CalendarIcon, ChevronIcon, ClockIcon, CloseIcon, CopyIcon, DumbbellIcon,
  PencilIcon, PlayIcon, PlusIcon, RouteIcon, TrashIcon,
} from '../components/Icons'
import { Avatar } from '../components/ui'
import {
  COURSES, courseNeeds, courseSession, courseSessions, courseWeeks, findCourse, GOALS, nextSessionIndex, phaseLabel,
  type Course, type Goal,
} from '../lib/courses'
import { EQUIPMENT_LABEL, trackingOf } from '../lib/exercises'
import { defaultItem, describeItem, estimateMinutes, validateRoutine, type Plan, type Routine, type RoutineItem } from '../lib/routines'
import { friendlyError, type CrewMember, type Enrollment, type FeedWorkout, type TrainingApi } from '../lib/supabase'
import { Library } from './Library'

type View =
  | { kind: 'home' }
  | { kind: 'library' }
  | { kind: 'edit'; routine: Routine | null }
  | { kind: 'course'; id: string }

/** Sessions of your current course you've done since you started it. */
export function courseDone(mine: FeedWorkout[], enrollment: Enrollment | undefined): Set<number> {
  const done = new Set<number>()
  if (!enrollment) return done
  for (const w of mine) {
    if (w.course_id === enrollment.course_id && w.course_day != null && w.performed_at >= enrollment.started_at) done.add(w.course_day)
  }
  return done
}

/** The + tab: your course, your saved workouts, ready-made courses and the exercise library. */
export function Train({ userId, crew, routines, enrollments, mine, api, onStart }: {
  userId: string
  crew: CrewMember[]
  routines: Routine[]
  enrollments: Enrollment[]
  mine: FeedWorkout[]
  api: TrainingApi
  onStart: (plan: Plan) => void
}) {
  const [view, setView] = useState<View>({ kind: 'home' })
  const [error, setError] = useState<string | null>(null)
  const [length, setLength] = useState<number | null>(null)
  const [goal, setGoal] = useState<Goal | null>(null)

  const myEnrollment = enrollments.find((e) => e.user_id === userId)
  const myCourse = findCourse(myEnrollment?.course_id)
  const done = useMemo(() => courseDone(mine, myEnrollment), [mine, myEnrollment])
  const myRoutines = routines.filter((r) => r.user_id === userId)
  const crewRoutines = routines.filter((r) => r.user_id !== userId)
  const nameOf = (id: string) => crew.find((c) => c.id === id)

  const go = (v: View) => { setView(v); setError(null); window.scrollTo(0, 0) }

  async function run(fn: () => Promise<void>, after?: () => void) {
    setError(null)
    try { await fn(); after?.() } catch (err) { setError(friendlyError(err)) }
  }

  if (view.kind === 'library') return <Library onClose={() => go({ kind: 'home' })} />
  if (view.kind === 'edit') {
    return (
      <RoutineEditor routine={view.routine} api={api} onDone={() => go({ kind: 'home' })}
        onStart={(p) => onStart(p)} />
    )
  }
  if (view.kind === 'course') {
    const c = findCourse(view.id)!
    const mineNow = myCourse?.id === c.id
    return (
      <CourseDetail course={c} enrolled={mineNow} done={mineNow ? done : new Set()} api={api} error={error}
        crewOnIt={enrollments.filter((e) => e.course_id === c.id && e.user_id !== userId).flatMap((e) => nameOf(e.user_id) ?? [])}
        switching={!!myCourse && !mineNow ? myCourse.name : null}
        onBack={() => go({ kind: 'home' })} onStart={onStart}
        onEnroll={() => run(() => api.setCourse(c.id))}
        onLeave={() => run(() => api.setCourse(null))} />
    )
  }

  const nextIndex = myCourse ? nextSessionIndex(myCourse, done) : null
  const next = myCourse && nextIndex != null ? courseSession(myCourse, nextIndex) : null
  const courses = COURSES.filter((c) => (!length || courseWeeks(c) === length) && (!goal || c.goal === goal))

  return (
    <main className="page">
      <h2 className="row"><DumbbellIcon size={24} className="accent" /> Train</h2>
      {!api.ready && (
        <p className="notice small">
          Saving your own workouts and tracking courses needs a one-time database update. You can still follow any
          workout and log it.
        </p>
      )}
      {error && <p className="error" role="alert">{error}</p>}

      {myCourse && (
        <section className="card course-now">
          <div className="section-head">
            <span className="tiny accent">Your course</span>
            <button className="link small" onClick={() => go({ kind: 'course', id: myCourse.id })}>View plan <ChevronIcon size={14} /></button>
          </div>
          <h3>{myCourse.name}</h3>
          <div className="follow-progress">
            <div className="bar"><span style={{ width: `${(done.size / courseSessions(myCourse)) * 100}%`, background: 'var(--accent)' }} /></div>
            <span className="muted small">{done.size}/{courseSessions(myCourse)}</span>
          </div>
          {next ? (
            <>
              <p className="small"><strong>Next up:</strong> {next.subtitle?.replace(` of ${myCourse.name}`, '')}: {next.dayName}</p>
              <ul className="plan-items">
                {next.items.map((it) => <li key={it.exercise}><span>{it.exercise}</span><span className="num muted">{describeItem(it)}</span></li>)}
              </ul>
              <button className="primary big glow" onClick={() => onStart(next)}>
                <PlayIcon size={18} /> Start session · ~{estimateMinutes(next.items)} min
              </button>
            </>
          ) : <p className="small">🎉 You finished every session. Pick your next course below!</p>}
        </section>
      )}

      <div className="two-buttons">
        <button className="outline big-outline" onClick={() => onStart({ title: '', items: [] })}>
          <PlusIcon size={16} /> Empty workout
        </button>
        <button className="outline big-outline" onClick={() => go({ kind: 'library' })}>
          <BookIcon size={16} /> Exercise library
        </button>
      </div>

      <section className="card">
        <div className="section-head">
          <h3 className="row"><RouteIcon size={20} className="accent" /> My workouts</h3>
          <button className="link small" disabled={!api.ready} onClick={() => go({ kind: 'edit', routine: null })}>
            <PlusIcon size={13} /> Create
          </button>
        </div>
        {myRoutines.length === 0 && (
          <p className="muted small">Build a workout once (exercises, sets, reps and rest), then follow it any time.</p>
        )}
        {myRoutines.map((r) => (
          <RoutineRow key={r.id} routine={r} onStart={() => onStart({ title: r.name, items: r.items, routineId: r.id })}
            onEdit={() => go({ kind: 'edit', routine: r })} />
        ))}
      </section>

      {crewRoutines.length > 0 && (
        <section className="card">
          <h3>From your crew</h3>
          {crewRoutines.map((r) => {
            const who = nameOf(r.user_id)
            return (
              <div className="routine-row" key={r.id}>
                <Avatar emoji={who?.avatar_emoji ?? '💪'} size={32} />
                <span className="routine-main">
                  <strong>{r.name}</strong>
                  <span className="muted small">{who?.display_name ?? 'Crew'} · {r.items.length} exercises · ~{estimateMinutes(r.items)} min</span>
                </span>
                <button className="icon small" aria-label={`Save a copy of ${r.name}`} disabled={!api.ready}
                  onClick={() => run(() => api.saveRoutine({ name: `${r.name} (${who?.display_name ?? 'crew'})`.slice(0, 60), items: r.items }))}>
                  <CopyIcon size={18} />
                </button>
                <button className="icon small accent" aria-label={`Start ${r.name}`}
                  onClick={() => onStart({ title: r.name, items: r.items })}>
                  <PlayIcon size={18} />
                </button>
              </div>
            )
          })}
        </section>
      )}

      <section>
        <h3 className="row"><CalendarIcon size={20} className="accent" /> Courses</h3>
        <p className="muted small">Ready-made plans that tell you what to do each day and get harder as you do.</p>
        <div className="chips">
          {[null, 4, 12, 30].map((n) => (
            <button key={n ?? 'all'} className={`chip${length === n ? ' on' : ''}`} onClick={() => setLength(n)}>
              {n ? `${n} weeks` : 'Any length'}
            </button>
          ))}
        </div>
        <div className="chips">
          {[null, ...GOALS].map((g) => (
            <button key={g ?? 'all'} className={`chip${goal === g ? ' on' : ''}`} onClick={() => setGoal(g)}>
              {g ?? 'Any goal'}
            </button>
          ))}
        </div>
        {courses.map((c) => (
          <button className="card course-card" key={c.id} onClick={() => go({ kind: 'course', id: c.id })}>
            <span className="course-weeks"><strong className="num">{courseWeeks(c)}</strong><span className="tiny">weeks</span></span>
            <span className="course-main">
              <strong>{c.name}{myCourse?.id === c.id && <span className="pill-mini">Following</span>}</strong>
              <span className="muted small">{c.goal} · {c.level} · {c.daysPerWeek} days/week</span>
              <span className="muted small">{courseNeeds(c).length ? courseNeeds(c).map((e) => EQUIPMENT_LABEL[e]).join(', ') : 'No equipment'}</span>
            </span>
            <ChevronIcon size={18} className="muted" />
          </button>
        ))}
        {courses.length === 0 && <p className="muted small">No course matches both filters yet.</p>}
      </section>
    </main>
  )
}

function RoutineRow({ routine: r, onStart, onEdit }: { routine: Routine; onStart: () => void; onEdit: () => void }) {
  return (
    <div className="routine-row">
      <span className="routine-main">
        <strong>{r.name}</strong>
        <span className="muted small">
          {r.items.slice(0, 3).map((i) => i.exercise).join(', ')}{r.items.length > 3 ? ` +${r.items.length - 3}` : ''}
        </span>
        <span className="muted small"><ClockIcon size={12} /> ~{estimateMinutes(r.items)} min</span>
      </span>
      <button className="icon small" aria-label={`Edit ${r.name}`} onClick={onEdit}><PencilIcon size={18} /></button>
      <button className="primary small" onClick={onStart}><PlayIcon size={14} /> Start</button>
    </div>
  )
}

// ---------------------------------------------------------------------------------------------

function RoutineEditor({ routine, api, onDone, onStart }: {
  routine: Routine | null
  api: TrainingApi
  onDone: () => void
  onStart: (p: Plan) => void
}) {
  const [name, setName] = useState(routine?.name ?? '')
  const [items, setItems] = useState<RoutineItem[]>(routine?.items ?? [])
  const [picking, setPicking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const change = (i: number, patch: Partial<RoutineItem>) => setItems((list) => list.map((it, j) => (j === i ? { ...it, ...patch } : it)))
  const move = (i: number, d: number) => setItems((list) => {
    const next = [...list]
    const j = i + d
    if (j < 0 || j >= next.length) return list
    ;[next[i], next[j]] = [next[j], next[i]]
    return next
  })

  async function save(thenStart: boolean) {
    const problem = validateRoutine(name, items)
    if (problem) return setError(problem)
    setBusy(true)
    setError(null)
    try {
      await api.saveRoutine({ id: routine?.id, name: name.trim(), items })
      if (thenStart) onStart({ title: name.trim(), items, routineId: routine?.id ?? null })
      else onDone()
    } catch (err) {
      setError(friendlyError(err))
      setBusy(false)
    }
  }

  async function remove() {
    if (!routine || !confirm(`Delete "${routine.name}"? Workouts you already logged stay.`)) return
    try { await api.deleteRoutine(routine.id); onDone() } catch (err) { setError(friendlyError(err)) }
  }

  if (picking) {
    return <Library title="Add an exercise" onClose={() => setPicking(false)}
      onPick={(n) => { setItems((list) => [...list, defaultItem(n)]); setPicking(false) }} />
  }

  return (
    <main className="page">
      <div className="screen-head">
        <button className="link muted" onClick={onDone}>Cancel</button>
        <h2>{routine ? 'Edit workout' : 'New workout'}</h2>
        <span />
      </div>
      <section className="card name-card">
        <label className="name-field">
          <PencilIcon size={18} />
          <span>
            <span className="tiny">Workout name</span>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="Monday upper body" />
          </span>
        </label>
      </section>

      {items.map((it, i) => {
        const t = trackingOf(it.exercise)
        const amount = t === 'time' ? 'Seconds' : t === 'minutes' ? 'Minutes' : 'Reps'
        return (
          <section className="card routine-item" key={`${it.exercise}-${i}`}>
            <div className="exercise-head">
              <span className="set-num">{i + 1}</span>
              <strong className="grow">{it.exercise}</strong>
              <button className="icon small" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUpIcon size={16} /></button>
              <button className="icon small" aria-label="Move down" disabled={i === items.length - 1} onClick={() => move(i, 1)}><ArrowDownIcon size={16} /></button>
              <button className="icon small" aria-label={`Remove ${it.exercise}`} onClick={() => setItems((l) => l.filter((_, j) => j !== i))}><CloseIcon size={16} /></button>
            </div>
            <div className="item-fields">
              <label><span className="tiny">Sets</span>
                <input inputMode="numeric" value={it.sets || ''} onChange={(e) => change(i, { sets: Number(e.target.value.replace(/\D/g, '')) || 0 })} />
              </label>
              <label><span className="tiny">{amount}</span>
                <input value={it.reps} placeholder={t === 'weight' ? '8-12' : '10'} onChange={(e) => change(i, { reps: e.target.value })} />
              </label>
              <label><span className="tiny">Rest (s)</span>
                <input inputMode="numeric" value={String(it.rest)} onChange={(e) => change(i, { rest: Number(e.target.value.replace(/\D/g, '')) || 0 })} />
              </label>
            </div>
          </section>
        )
      })}

      <button className="outline gold-outline big-outline" onClick={() => setPicking(true)}>
        <PlusIcon size={16} /> Add exercise
      </button>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="two-buttons">
        <button className="secondary big" disabled={busy} onClick={() => save(false)}>Save</button>
        <button className="primary big glow" disabled={busy} onClick={() => save(true)}><PlayIcon size={16} /> Save & start</button>
      </div>
      {routine && <button className="link danger" onClick={remove}><TrashIcon size={15} /> Delete this workout</button>}
    </main>
  )
}

// ---------------------------------------------------------------------------------------------

function CourseDetail({ course: c, enrolled, done, api, error, crewOnIt, switching, onBack, onStart, onEnroll, onLeave }: {
  course: Course
  enrolled: boolean
  done: Set<number>
  api: TrainingApi
  error: string | null
  crewOnIt: CrewMember[]
  switching: string | null
  onBack: () => void
  onStart: (p: Plan) => void
  onEnroll: () => void
  onLeave: () => void
}) {
  const nextIndex = enrolled ? nextSessionIndex(c, done) : null
  const nextWeek = nextIndex != null ? Math.floor(nextIndex / c.daysPerWeek) + 1 : 1
  const [week, setWeek] = useState(nextWeek)
  const weeks = courseWeeks(c)
  const sessions = Array.from({ length: c.daysPerWeek }, (_, d) => courseSession(c, (week - 1) * c.daysPerWeek + d))

  function enroll() {
    if (switching && !confirm(`Switch from ${switching} to ${c.name}? Your progress in ${switching} resets if you come back to it.`)) return
    onEnroll()
  }

  return (
    <main className="page">
      <div className="screen-head">
        <button className="link muted" onClick={onBack}>Back</button>
        <h2>Course</h2>
        <span />
      </div>
      <section className="card course-hero">
        <span className="tiny accent">{c.goal}</span>
        <h2>{c.name}</h2>
        <p className="small">{c.blurb}</p>
        <div className="course-facts">
          <span><strong className="num">{weeks}</strong> weeks</span>
          <span><strong className="num">{c.daysPerWeek}</strong> days/week</span>
          <span><strong>{c.level}</strong></span>
        </div>
        <p className="muted small">
          You need: {courseNeeds(c).length ? courseNeeds(c).map((e) => EQUIPMENT_LABEL[e]).join(', ') : 'nothing but you'}
        </p>
        {crewOnIt.length > 0 && (
          <p className="small row">{crewOnIt.map((m) => <Avatar key={m.id} emoji={m.avatar_emoji} size={24} />)}
            {crewOnIt.map((m) => m.display_name).join(', ')} {crewOnIt.length === 1 ? 'is' : 'are'} doing this too</p>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        {enrolled ? (
          <div className="follow-progress">
            <div className="bar"><span style={{ width: `${(done.size / courseSessions(c)) * 100}%`, background: 'var(--accent)' }} /></div>
            <span className="muted small">{done.size}/{courseSessions(c)} done</span>
          </div>
        ) : (
          <button className="primary big glow" disabled={!api.ready} onClick={enroll}>
            {switching ? 'Switch to this course' : 'Start this course'}
          </button>
        )}
      </section>

      <section className="card">
        <h3>The plan</h3>
        <ol className="phases">
          {c.phases.map((p) => (
            <li key={p.name}><strong>{phaseLabel(p)}</strong><span className="muted small">{p.focus}</span></li>
          ))}
        </ol>
        {weeks >= 8 && <p className="muted small">Every 4th week is lighter so your body can recover.</p>}
      </section>

      <div className="week-picker" role="group" aria-label="Week">
        <button className="icon" aria-label="Previous week" disabled={week <= 1} onClick={() => setWeek(week - 1)}><ChevronIcon size={18} className="flip" /></button>
        <strong>Week {week} of {weeks}</strong>
        <button className="icon" aria-label="Next week" disabled={week >= weeks} onClick={() => setWeek(week + 1)}><ChevronIcon size={18} /></button>
      </div>
      {sessions[0].deload && <p className="notice small">Lighter week: same moves, fewer sets and easier weights.</p>}

      {sessions.map((s) => {
        const isDone = done.has(s.courseDay!)
        const isNext = s.courseDay === nextIndex
        return (
          <section className={`card session${isDone ? ' all-done' : ''}${isNext ? ' next' : ''}`} key={s.courseDay}>
            <div className="section-head">
              <h3>Day {s.day}: {s.dayName}</h3>
              {isDone ? <span className="pill-mini done">Done</span> : isNext ? <span className="pill-mini">Next</span> : null}
            </div>
            <ul className="plan-items">
              {s.items.map((it) => <li key={it.exercise}><span>{it.exercise}</span><span className="num muted">{describeItem(it)}</span></li>)}
            </ul>
            <button className={isNext ? 'primary' : 'secondary'} onClick={() => onStart(enrolled ? s : { ...s, courseId: null, courseDay: null })}>
              <PlayIcon size={14} /> {isDone ? 'Do again' : 'Start'} · ~{estimateMinutes(s.items)} min
            </button>
          </section>
        )
      })}

      {enrolled && <button className="link danger" onClick={() => confirm(`Leave ${c.name}? Your logged workouts stay.`) && onLeave()}>Leave this course</button>}
    </main>
  )
}
