import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import {
  friendlyError, PROFILE_FIELDS, supabase, type CrewMember, type Enrollment, type FeedWorkout, type Group,
  type TrainingApi,
} from './lib/supabase'
import type { Plan, Routine } from './lib/routines'
import { Train } from './screens/Train'
import type { SetRow } from './lib/workout'
import { AuthScreen } from './screens/AuthScreen'
import { Body } from './screens/Body'
import { Feed } from './screens/Feed'
import { GroupSetup } from './screens/GroupSetup'
import { LogWorkout } from './screens/LogWorkout'
import { History } from './screens/History'
import { Profile } from './screens/Profile'
import { BodyIcon, FeedIcon, LogIcon, Logo, MeIcon, PlusIcon } from './components/Icons'
import { Avatar } from './components/ui'
import { strengthProfile, toKg, workoutScore, type Sex, type StrengthProfile } from './lib/strength'

type Tab = 'body' | 'feed' | 'new' | 'log' | 'me'

const BASE_FIELDS =
  'id, user_id, title, performed_at, notes, profiles(display_name, avatar_emoji), workout_sets(exercise, set_number, reps, weight, unit)'
/** The extra columns from database update 003. */
const PLAN_FIELDS = ', routine_id, course_id, course_day'
/** Postgres/PostgREST "that column or table doesn't exist": update 003 hasn't been run yet. */
const isMissingUpdate = (e: { code?: string; message?: string } | null) =>
  !!e && (e.code === '42703' || e.code === '42P01' || e.code === 'PGRST205' || /routine|course_/.test(e.message ?? ''))

export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (session === undefined) return <Splash />
  if (!session) return <AuthScreen />
  return <SignedIn userId={session.user.id} key={session.user.id} />
}

/** Sets from the last year for everyone you can see, for strength scoring. */
async function loadAllSets() {
  const since = new Date()
  since.setFullYear(since.getFullYear() - 1)
  return supabase
    .from('workout_sets')
    .select('exercise, set_number, reps, weight, unit, workouts!inner(user_id, performed_at)')
    .gte('workouts.performed_at', since.toISOString())
    .limit(10000)
}

function SignedIn({ userId }: { userId: string }) {
  const [crew, setCrew] = useState<CrewMember[] | null>(null)
  const [groups, setGroups] = useState<Group[] | null>(null)
  const [feed, setFeed] = useState<FeedWorkout[]>([])
  const [mine, setMine] = useState<FeedWorkout[]>([])
  const [sets, setSets] = useState<(SetRow & { user_id: string })[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [addingGroup, setAddingGroup] = useState(false)
  const [routines, setRoutines] = useState<Routine[]>([])
  const [enrollments, setEnrollments] = useState<Enrollment[]>([])
  // Until database update 003 is run, load workouts without its columns and keep training features read-only.
  const updated = useRef(true)
  const [ready, setReady] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    const fields = BASE_FIELDS + (updated.current ? PLAN_FIELDS : '')
    const [c, g, f, m, s, r, e] = await Promise.all([
      supabase.from('profiles').select(PROFILE_FIELDS),
      supabase.from('group_members').select('groups(id, name, invite_code, created_by)').eq('user_id', userId),
      supabase.from('workouts').select(fields).order('performed_at', { ascending: false }).limit(100),
      supabase.from('workouts').select(fields).eq('user_id', userId)
        .order('performed_at', { ascending: false }).limit(366),
      loadAllSets(),
      supabase.from('routines').select('id, user_id, name, items, updated_at').order('updated_at', { ascending: false }),
      supabase.from('course_enrollments').select('user_id, course_id, started_at'),
    ])
    if (updated.current && [f.error, m.error, r.error, e.error].some(isMissingUpdate)) {
      updated.current = false
      setReady(false)
      return load()
    }
    if (r.data) setRoutines(r.data as Routine[])
    if (e.data) setEnrollments(e.data as Enrollment[])
    const firstError = c.error ?? g.error ?? f.error ?? m.error ?? s.error
    if (firstError) setError(friendlyError(firstError))
    if (c.data) {
      const list = c.data as CrewMember[]
      // You first, then everyone else by name.
      setCrew(list.sort((a, b) => (a.id === userId ? -1 : b.id === userId ? 1 : a.display_name.localeCompare(b.display_name))))
    }
    if (g.data) {
      const list = g.data.flatMap((row) => (row.groups ? [row.groups as unknown as Group] : []))
      setGroups(list.sort((a, b) => a.name.localeCompare(b.name)))
    }
    if (f.data) setFeed(f.data as unknown as FeedWorkout[])
    if (m.data) setMine(m.data as unknown as FeedWorkout[])
    if (s.data) {
      setSets((s.data as unknown as (SetRow & { workouts: { user_id: string } })[])
        .map(({ workouts, ...row }) => ({ ...row, user_id: workouts.user_id })))
    }
    setLoading(false)
  }, [userId])

  useEffect(() => { load() }, [load])

  const api = useMemo<TrainingApi>(() => ({
    ready,
    async saveWorkout({ title, notes, rows, plan }) {
      const extra = ready && plan
        ? { routine_id: plan.routineId ?? null, course_id: plan.courseId ?? null, course_day: plan.courseDay ?? null }
        : {}
      const { data: workout, error } = await supabase.from('workouts')
        .insert({ user_id: userId, title, notes, ...extra }).select('id').single()
      if (error) throw error
      const { error: setsError } = await supabase.from('workout_sets')
        .insert(rows.map((row) => ({ ...row, workout_id: workout.id })))
      if (setsError) {
        // Don't leave an empty workout behind.
        await supabase.from('workouts').delete().eq('id', workout.id)
        throw setsError
      }
      await load()
    },
    async saveRoutine({ id, name, items }) {
      const row = { name, items, updated_at: new Date().toISOString() }
      const { error } = id
        ? await supabase.from('routines').update(row).eq('id', id)
        : await supabase.from('routines').insert({ ...row, user_id: userId })
      if (error) throw error
      await load()
    },
    async deleteRoutine(id) {
      const { error } = await supabase.from('routines').delete().eq('id', id)
      if (error) throw error
      await load()
    },
    async setCourse(courseId) {
      const { error } = courseId
        ? await supabase.from('course_enrollments')
          .upsert({ user_id: userId, course_id: courseId, started_at: new Date().toISOString() })
        : await supabase.from('course_enrollments').delete().eq('user_id', userId)
      if (error) throw error
      await load()
    },
  }), [ready, userId, load])

  const setsByUser = useMemo(() => {
    const map = new Map<string, SetRow[]>()
    for (const { user_id, ...row } of sets) {
      if (!map.has(user_id)) map.set(user_id, [])
      map.get(user_id)!.push(row)
    }
    return map
  }, [sets])

  const profile = crew?.find((c) => c.id === userId) ?? null
  if (!profile || groups === null) {
    return error ? <ErrorPage message={error} onRetry={load} /> : <Splash />
  }
  if (groups.length === 0 || addingGroup) {
    return (
      <GroupSetup
        onDone={() => { setAddingGroup(false); load() }}
        onCancel={groups.length > 0 ? () => setAddingGroup(false) : undefined}
      />
    )
  }
  return (
    <AppShell userId={userId} crew={crew!} groups={groups} feed={feed} mine={mine} setsByUser={setsByUser}
      routines={routines} enrollments={enrollments} api={api}
      loading={loading} error={error} onReload={load} onAddGroup={() => setAddingGroup(true)} />
  )
}

/** Everything you see once signed in. Takes plain data, so the local demo can show it too. */
export function AppShell({
  userId, crew, groups, feed, mine, setsByUser, routines, enrollments, api, loading, error, onReload, onAddGroup,
}: {
  userId: string
  crew: CrewMember[]
  groups: Group[]
  feed: FeedWorkout[]
  mine: FeedWorkout[]
  setsByUser: Map<string, SetRow[]>
  routines: Routine[]
  enrollments: Enrollment[]
  api: TrainingApi
  loading: boolean
  error: string | null
  onReload: () => void
  onAddGroup: () => void
}) {
  const [tab, setTab] = useState<Tab>('body')
  const [editProfile, setEditProfile] = useState(false)
  /** The workout being logged: null = still choosing on the Train screen; a plan with no items = blank log. */
  const [plan, setPlan] = useState<Plan | null>(null)
  const profile = crew.find((c) => c.id === userId)!

  // Everyone's bodyweight, standards and strength profile, for levels across the app.
  const people = useMemo(() => {
    const map = new Map<string, { bwKg: number | null; sex: Sex | null }>()
    for (const m of crew) map.set(m.id, { bwKg: m.bodyweight ? toKg(m.bodyweight, m.bodyweight_unit) : null, sex: m.sex })
    return map
  }, [crew])
  const profiles = useMemo(() => {
    const map = new Map<string, StrengthProfile>()
    for (const m of crew) {
      const p = people.get(m.id)!
      map.set(m.id, strengthProfile(setsByUser.get(m.id) ?? [], p.bwKg, p.sex))
    }
    return map
  }, [crew, people, setsByUser])
  const scoreWorkout = useCallback((w: FeedWorkout) => {
    const p = people.get(w.user_id)
    return p ? workoutScore(w.workout_sets, p.bwKg, p.sex) : 0
  }, [people])
  const overallFor = useCallback((id: string) => profiles.get(id)?.overall ?? 0, [profiles])

  const go = (t: Tab) => { setTab(t); setEditProfile(false); setPlan(null); window.scrollTo(0, 0) }
  const startPlan = (p: Plan) => { setPlan(p); window.scrollTo(0, 0) }
  const me = people.get(userId)!

  return (
    <div className="app">
      <header className="topbar">
        <Logo size={26} />
        <span className="wordmark">Push On</span>
        <button className="topbar-me" aria-label="Me" onClick={() => go('me')}>
          <Avatar emoji={profile.avatar_emoji} size={34} />
        </button>
      </header>

      {tab === 'body' && (
        <Body crew={crew} profiles={profiles} myId={userId}
          onAddBodyweight={() => { go('me'); setEditProfile(true) }} />
      )}
      {tab === 'feed' && (
        <Feed workouts={feed} loading={loading} error={error} onRefresh={onReload} myId={userId}
          overallFor={overallFor} scoreWorkout={scoreWorkout} />
      )}
      {tab === 'new' && !plan && (
        <Train userId={userId} crew={crew} routines={routines} enrollments={enrollments} mine={mine} api={api}
          onStart={startPlan} />
      )}
      {tab === 'new' && plan && (
        <LogWorkout plan={plan} myWorkouts={mine} bodyweightKg={me.bwKg} sex={me.sex} api={api}
          onSaved={() => go('log')} onCancel={() => { setPlan(null); window.scrollTo(0, 0) }} />
      )}
      {tab === 'log' && (
        <History workouts={mine} scoreWorkout={scoreWorkout} onChanged={onReload} onLogNew={() => go('new')} />
      )}
      {tab === 'me' && (
        <Profile key={editProfile ? 'edit' : 'view'} startEditing={editProfile} profile={profile} groups={groups}
          myWorkouts={mine} scoreWorkout={scoreWorkout} onChanged={onReload} onAddGroup={onAddGroup}
          onViewAll={() => go('log')} />
      )}

      <nav className="tabs" aria-label="Main">
        <button className={tab === 'body' ? 'on' : ''} onClick={() => go('body')}><BodyIcon />Body</button>
        <button className={tab === 'feed' ? 'on' : ''} onClick={() => go('feed')}><FeedIcon />Feed</button>
        <button className={`new${tab === 'new' ? ' on' : ''}`} aria-label="Train" onClick={() => go('new')}>
          <span><PlusIcon size={26} /></span>
        </button>
        <button className={tab === 'log' ? 'on' : ''} onClick={() => go('log')}><LogIcon />Log</button>
        <button className={tab === 'me' ? 'on' : ''} onClick={() => go('me')}><MeIcon />Me</button>
      </nav>
    </div>
  )
}

function Splash() {
  return <main className="splash"><img src="./icon.svg" alt="Push On" width={72} height={72} /></main>
}

function ErrorPage({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <main className="page">
      <p className="error" role="alert">{message}</p>
      <button className="primary" onClick={onRetry}>Try again</button>
      <button className="link" onClick={() => supabase.auth.signOut()}>Sign out</button>
    </main>
  )
}
