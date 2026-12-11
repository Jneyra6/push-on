import { useState } from 'react'
import {
  CalendarIcon, ChevronIcon, ClockIcon, CloseIcon, DumbbellIcon, FlameIcon, GroupIcon, PencilIcon, ScaleIcon, ShareIcon,
} from '../components/Icons'
import { Avatar, LevelPill } from '../components/ui'
import { friendlyError, supabase, type FeedWorkout, type Group, type Profile as ProfileRow } from '../lib/supabase'
import type { Sex } from '../lib/strength'
import { dayStreak, formatWeight, groupSets, workoutsThisWeek, type Unit } from '../lib/workout'

const EMOJIS = ['💪', '🏋️', '🔥', '🏃', '🚴', '🧘', '🥊', '⚡', '🦍', '🐻', '🦁', '🌟']
const STANDARDS: Record<string, string> = { '': 'Average standards', male: 'Men’s standards', female: 'Women’s standards' }

export function Profile({ profile, groups, myWorkouts, scoreWorkout, onChanged, onAddGroup, onViewAll, startEditing }: {
  startEditing?: boolean
  profile: ProfileRow
  groups: Group[]
  myWorkouts: FeedWorkout[]
  scoreWorkout: (w: FeedWorkout) => number
  onChanged: () => void
  onAddGroup: () => void
  onViewAll: () => void
}) {
  const [editing, setEditing] = useState(startEditing ?? false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const dates = myWorkouts.map((w) => new Date(w.performed_at))

  async function share(g: Group) {
    const text = `Join my Push On group "${g.name}"! Open ${window.location.origin + window.location.pathname} and use invite code ${g.invite_code}`
    try {
      if (navigator.share) await navigator.share({ title: 'Push On', text })
      else {
        await navigator.clipboard.writeText(text)
        setMessage('Invite copied. Paste it in a text to your crew.')
      }
    } catch { /* share sheet closed */ }
  }

  async function leave(g: Group) {
    const owner = g.created_by === profile.id
    const ask = owner
      ? `Delete the group "${g.name}" for everyone? Workouts stay, but nobody will be in it.`
      : `Leave "${g.name}"? You won’t see its members’ workouts anymore.`
    if (!confirm(ask)) return
    const { error } = owner
      ? await supabase.from('groups').delete().eq('id', g.id)
      : await supabase.from('group_members').delete().eq('group_id', g.id).eq('user_id', profile.id)
    if (error) setError(friendlyError(error))
    else onChanged()
  }

  return (
    <main className="page">
      {editing ? (
        <EditProfile profile={profile} onDone={(saved) => {
          setEditing(false)
          if (saved) { setMessage('Saved!'); onChanged() }
        }} />
      ) : (
        <section className="me-head">
          <Avatar emoji={profile.avatar_emoji} size={96} />
          <div className="me-info">
            <div className="row between">
              <h2>{profile.display_name}</h2>
              <button className="icon" aria-label="Edit profile" onClick={() => { setEditing(true); setMessage(null) }}>
                <PencilIcon size={20} />
              </button>
            </div>
            <div className="row muted">
              <ScaleIcon size={18} />
              {profile.bodyweight ? `${formatWeight(profile.bodyweight)} ${profile.bodyweight_unit}` : 'No bodyweight yet'}
            </div>
            <button className="chip" onClick={() => setEditing(true)}>
              {STANDARDS[profile.sex ?? '']} <ChevronIcon size={16} />
            </button>
          </div>
        </section>
      )}

      <section className="stats">
        <div><FlameIcon size={24} className="accent" /><strong className="num">{dayStreak(dates)}</strong><span>Day streak</span></div>
        <div><DumbbellIcon size={24} className="gold" /><strong className="num">{workoutsThisWeek(dates)}</strong><span>Workouts this week</span></div>
        <div><CalendarIcon size={24} className="gold" /><strong className="num">{myWorkouts.length}</strong><span>Total logged</span></div>
      </section>

      <section className="card">
        <h3 className="row"><GroupIcon size={22} className="accent" /> My groups</h3>
        {groups.map((g) => (
          <div className="group-row" key={g.id}>
            <span className="group-icon"><GroupIcon size={20} /></span>
            <strong className="group-name">{g.name}</strong>
            <div className="code-box"><span className="tiny">Invite code</span><span className="code">{g.invite_code}</span></div>
            <button className="share-btn" onClick={() => share(g)}><ShareIcon size={16} /> Share</button>
            <button className="icon small" aria-label={`Leave ${g.name}`} onClick={() => leave(g)}><CloseIcon size={16} /></button>
          </div>
        ))}
        <button className="link" onClick={onAddGroup}>+ Join or start another group</button>
      </section>

      {message && <p className="ok" role="status">{message}</p>}
      {error && <p className="error" role="alert">{error}</p>}

      <section className="card">
        <div className="section-head">
          <h3 className="row"><ClockIcon size={22} className="accent" /> Workout history</h3>
          {myWorkouts.length > 0 && <button className="link" onClick={onViewAll}>View all →</button>}
        </div>
        {myWorkouts.length === 0 && <p className="muted">Nothing logged yet.</p>}
        <ul className="history">
          {myWorkouts.slice(0, 3).map((w) => {
            const d = new Date(w.performed_at)
            const score = scoreWorkout(w)
            return (
              <li key={w.id}>
                <button onClick={onViewAll}>
                  <span className="date-chip">
                    <span>{d.toLocaleDateString(undefined, { month: 'short' })}</span>
                    <strong>{d.getDate()}</strong>
                  </span>
                  <span className="history-text">
                    <strong>{w.title}</strong>
                    <span className="muted small">{groupSets(w.workout_sets).map((g) => g.exercise).join(', ')}</span>
                  </span>
                  {score > 0 && <LevelPill score={score} small />}
                  <ChevronIcon size={18} className="muted" />
                </button>
              </li>
            )
          })}
        </ul>
      </section>

      <button className="link danger" onClick={() => supabase.auth.signOut()}>Sign out</button>
    </main>
  )
}

function EditProfile({ profile, onDone }: { profile: ProfileRow; onDone: (saved: boolean) => void }) {
  const [name, setName] = useState(profile.display_name)
  const [emoji, setEmoji] = useState(profile.avatar_emoji)
  const [bodyweight, setBodyweight] = useState(profile.bodyweight?.toString() ?? '')
  const [bwUnit, setBwUnit] = useState<Unit>(profile.bodyweight_unit ?? 'lb')
  const [sex, setSex] = useState<Sex | ''>(profile.sex ?? '')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function save() {
    setError(null)
    const bw = bodyweight.trim() === '' ? null : Number(bodyweight)
    const min = bwUnit === 'kg' ? 25 : 50
    const max = bwUnit === 'kg' ? 320 : 700
    if (bw != null && (!Number.isFinite(bw) || bw < min || bw > max)) {
      return setError(`Bodyweight should be between ${min} and ${max} ${bwUnit}.`)
    }
    setBusy(true)
    const { error } = await supabase.from('profiles').update({
      display_name: name.trim() || 'New lifter', avatar_emoji: emoji,
      bodyweight: bw == null ? null : Math.round(bw * 10) / 10, bodyweight_unit: bwUnit, sex: sex || null,
    }).eq('id', profile.id)
    setBusy(false)
    if (error) return setError(friendlyError(error))
    onDone(true)
  }

  return (
    <section className="card">
      <h3>Edit profile</h3>
      <div className="emoji-pick" role="radiogroup" aria-label="Your emoji">
        {EMOJIS.map((e) => (
          <button key={e} role="radio" aria-checked={emoji === e} className={emoji === e ? 'on' : ''}
            onClick={() => setEmoji(e)}>{e}</button>
        ))}
      </div>
      <label>Name<input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} /></label>
      <div className="bw-row">
        <label>
          Bodyweight
          <input inputMode="decimal" value={bodyweight} placeholder="e.g. 180" onChange={(e) => setBodyweight(e.target.value)} />
        </label>
        <div className="toggle" role="group" aria-label="Bodyweight unit">
          {(['lb', 'kg'] as const).map((u) => (
            <button key={u} className={bwUnit === u ? 'on' : ''} onClick={() => setBwUnit(u)}>{u}</button>
          ))}
        </div>
      </div>
      <label>
        Strength standards
        <select value={sex} onChange={(e) => setSex(e.target.value as Sex | '')}>
          <option value="">Prefer not to say (average)</option>
          <option value="male">Men’s</option>
          <option value="female">Women’s</option>
        </select>
      </label>
      <p className="muted small">Used to score your lifts on the Body tab. Your groups can see these.</p>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="row">
        <button className="secondary" onClick={() => onDone(false)}>Cancel</button>
        <button className="primary" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>
      </div>
    </section>
  )
}
