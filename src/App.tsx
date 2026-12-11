import { useCallback, useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { friendlyError, supabase, type FeedWorkout, type Group, type Profile as ProfileRow } from './lib/supabase'
import { AuthScreen } from './screens/AuthScreen'
import { Feed } from './screens/Feed'
import { GroupSetup } from './screens/GroupSetup'
import { LogWorkout } from './screens/LogWorkout'
import { Profile } from './screens/Profile'

type Tab = 'feed' | 'log' | 'me'

const WORKOUT_FIELDS =
  'id, user_id, title, performed_at, notes, profiles(display_name, avatar_emoji), workout_sets(exercise, set_number, reps, weight, unit)'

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

function SignedIn({ userId }: { userId: string }) {
  const [tab, setTab] = useState<Tab>('feed')
  const [profile, setProfile] = useState<ProfileRow | null>(null)
  const [groups, setGroups] = useState<Group[] | null>(null)
  const [feed, setFeed] = useState<FeedWorkout[]>([])
  const [mine, setMine] = useState<FeedWorkout[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [addingGroup, setAddingGroup] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    const [p, g, f, m] = await Promise.all([
      supabase.from('profiles').select('id, display_name, avatar_emoji').eq('id', userId).single(),
      supabase.from('group_members').select('groups(id, name, invite_code, created_by)').eq('user_id', userId),
      supabase.from('workouts').select(WORKOUT_FIELDS).order('performed_at', { ascending: false }).limit(100),
      supabase.from('workouts').select(WORKOUT_FIELDS).eq('user_id', userId)
        .order('performed_at', { ascending: false }).limit(366),
    ])
    const firstError = p.error ?? g.error ?? f.error ?? m.error
    if (firstError) setError(friendlyError(firstError))
    if (p.data) setProfile(p.data)
    if (g.data) {
      const list = g.data.flatMap((row) => (row.groups ? [row.groups as unknown as Group] : []))
      setGroups(list.sort((a, b) => a.name.localeCompare(b.name)))
    }
    if (f.data) setFeed(f.data as unknown as FeedWorkout[])
    if (m.data) setMine(m.data as unknown as FeedWorkout[])
    setLoading(false)
  }, [userId])

  useEffect(() => { load() }, [load])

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
    <div className="app">
      <header className="topbar">
        <img src="./icon.svg" alt="" width={28} height={28} />
        <span>Push On</span>
        <span className="hello">{profile.avatar_emoji} {profile.display_name}</span>
      </header>

      {tab === 'feed' && <Feed workouts={feed} loading={loading} error={error} onRefresh={load} myId={userId} />}
      {tab === 'log' && <LogWorkout userId={userId} onSaved={() => { setTab('feed'); load() }} />}
      {tab === 'me' && (
        <Profile profile={profile} groups={groups} myWorkouts={mine} onChanged={load}
          onAddGroup={() => setAddingGroup(true)} />
      )}

      <nav className="tabs">
        <button className={tab === 'feed' ? 'on' : ''} onClick={() => setTab('feed')}><span>🏠</span>Feed</button>
        <button className={`log ${tab === 'log' ? 'on' : ''}`} onClick={() => setTab('log')}><span>＋</span>Log</button>
        <button className={tab === 'me' ? 'on' : ''} onClick={() => setTab('me')}><span>👤</span>Me</button>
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
