import { courseSession, findCourse } from '../lib/courses'
import { useMemo } from 'react'
import { CalendarIcon, DumbbellIcon, FeedIcon, NoteIcon, TrashIcon, TrophyIcon } from '../components/Icons'
import { Avatar, LevelPill, PlaceBadge } from '../components/ui'
import type { FeedWorkout } from '../lib/supabase'
import { groupSets, summarizeSets, timeAgo, workoutsThisWeek } from '../lib/workout'

export function Feed({ workouts, loading, error, onRefresh, myId, overallFor, scoreWorkout }: {
  workouts: FeedWorkout[]
  loading: boolean
  error: string | null
  onRefresh: () => void
  myId: string
  overallFor: (userId: string) => number
  scoreWorkout: (w: FeedWorkout) => number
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
    const rows = [...byUser.entries()]
      .map(([id, e]) => ({ id, name: e.name, emoji: e.emoji, count: workoutsThisWeek(e.dates) }))
      .filter((e) => e.count > 0)
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    // Ties share a place.
    return rows.map((r) => ({ ...r, place: rows.filter((o) => o.count > r.count).length + 1 }))
  }, [workouts])
  const thisWeek = useMemo(() => {
    const monday = new Date()
    monday.setHours(0, 0, 0, 0)
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7))
    return workouts.filter((w) => new Date(w.performed_at) >= monday)
  }, [workouts])

  return (
    <main className="page">
      <section className="card board">
        <div className="section-head">
          <div className="row">
            <TrophyIcon size={26} className="gold" />
            <div>
              <h3>This week’s leaderboard</h3>
              <p className="muted small">Workouts logged by your crew</p>
            </div>
          </div>
        </div>
        {board.length === 0 ? (
          <p className="muted small">Nobody has logged a workout this week yet. Be the first!</p>
        ) : (
          <ol>
            {board.map((p) => (
              <li key={p.id} className={p.id === myId ? 'me' : ''}>
                <PlaceBadge place={p.place} />
                <Avatar emoji={p.emoji} size={38} />
                <span className="who">
                  <strong>{p.id === myId ? 'You' : p.name}</strong>
                  {overallFor(p.id) > 0 && <LevelPill score={overallFor(p.id)} small />}
                </span>
                <span className="count"><strong className="num">{p.count}</strong>
                  <span>{p.count === 1 ? 'workout' : 'workouts'}</span></span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <div className="section-head">
        <h2 className="row"><FeedIcon size={24} className="accent" /> Crew feed</h2>
        <button className="link" onClick={onRefresh} disabled={loading}>{loading ? 'Loading…' : '↻ Refresh'}</button>
      </div>

      {error && <p className="error" role="alert">{error}</p>}
      {!loading && !error && workouts.length === 0 && (
        <div className="empty">
          <p>No workouts yet.</p>
          <p className="muted">Log the first one and get the crew moving!</p>
        </div>
      )}
      {workouts.length > 0 && thisWeek.length === 0 && <p className="muted small">Nothing yet this week. Earlier workouts:</p>}

      {workouts.map((w) => <WorkoutCard key={w.id} workout={w} score={scoreWorkout(w)} />)}
    </main>
  )
}

export function WorkoutCard({ workout: w, score, onDelete }: {
  workout: FeedWorkout
  score: number
  onDelete?: () => void
}) {
  const when = new Date(w.performed_at)
  const course = findCourse(w.course_id)
  return (
    <article className="card workout">
      <header className="row">
        <Avatar emoji={w.profiles?.avatar_emoji ?? '💪'} size={36} />
        <strong>{w.profiles?.display_name ?? 'Someone'}</strong>
        <span className="muted small" title={when.toLocaleString()}>{timeAgo(when)}</span>
        {onDelete && (
          <button className="icon small push-right" aria-label={`Delete ${w.title}`} onClick={onDelete}>
            <TrashIcon size={17} />
          </button>
        )}
      </header>
      <div className="section-head">
        <h3 className="row"><DumbbellIcon size={20} className="muted" /> {w.title}</h3>
        {score > 0 && <LevelPill score={score} small />}
      </div>
      {course && w.course_day != null && (
        <p className="plan-tag small"><CalendarIcon size={14} /> {courseSession(course, w.course_day).subtitle?.replace(' (lighter week)', '')}</p>
      )}
      <ul className="exercises">
        {groupSets(w.workout_sets).map((g) => (
          <li key={g.exercise}><span>{g.exercise}</span><span className="num">{summarizeSets(g.sets)}</span></li>
        ))}
      </ul>
      {w.notes && (
        <p className="notes"><NoteIcon size={16} /> <span><strong>Notes:</strong> {w.notes}</span></p>
      )}
    </article>
  )
}
