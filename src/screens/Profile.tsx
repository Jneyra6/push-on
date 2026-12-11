import { useState } from 'react'
import { friendlyError, supabase, type FeedWorkout, type Group, type Profile as ProfileRow } from '../lib/supabase'
import type { Sex } from '../lib/strength'
import { dayStreak, workoutsThisWeek, type Unit } from '../lib/workout'
import { WorkoutCard } from './Feed'

const EMOJIS = ['💪', '🏋️', '🔥', '🏃', '🚴', '🧘', '🥊', '⚡', '🦍', '🐻', '🦁', '🌟']

export function Profile({ profile, groups, myWorkouts, onChanged, onAddGroup }: {
  profile: ProfileRow
  groups: Group[]
  myWorkouts: FeedWorkout[]
  onChanged: () => void
  onAddGroup: () => void
}) {
  const [name, setName] = useState(profile.display_name)
  const [emoji, setEmoji] = useState(profile.avatar_emoji)
  const [bodyweight, setBodyweight] = useState(profile.bodyweight?.toString() ?? '')
  const [bwUnit, setBwUnit] = useState<Unit>(profile.bodyweight_unit ?? 'lb')
  const [sex, setSex] = useState<Sex | ''>(profile.sex ?? '')
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const dates = myWorkouts.map((w) => new Date(w.performed_at))
  const changed = name.trim() !== profile.display_name || emoji !== profile.avatar_emoji
    || bodyweight !== (profile.bodyweight?.toString() ?? '') || bwUnit !== (profile.bodyweight_unit ?? 'lb')
    || sex !== (profile.sex ?? '')

  async function saveProfile() {
    setError(null)
    const bw = bodyweight.trim() === '' ? null : Number(bodyweight)
    const min = bwUnit === 'kg' ? 25 : 50
    const max = bwUnit === 'kg' ? 320 : 700
    if (bw != null && (!Number.isFinite(bw) || bw < min || bw > max)) {
      return setError(`Bodyweight should be between ${min} and ${max} ${bwUnit}.`)
    }
    const { error } = await supabase.from('profiles').update({
      display_name: name.trim() || 'New lifter', avatar_emoji: emoji,
      bodyweight: bw == null ? null : Math.round(bw * 10) / 10, bodyweight_unit: bwUnit, sex: sex || null,
    }).eq('id', profile.id)
    if (error) return setError(friendlyError(error))
    setMessage('Saved!')
    onChanged()
  }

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

  async function remove(w: FeedWorkout) {
    if (!confirm(`Delete "${w.title}"? This can’t be undone.`)) return
    const { error } = await supabase.from('workouts').delete().eq('id', w.id)
    if (error) setError(friendlyError(error))
    else onChanged()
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
      <section className="stats">
        <div><strong>{dayStreak(dates)}</strong><span>day streak</span></div>
        <div><strong>{workoutsThisWeek(dates)}</strong><span>this week</span></div>
        <div><strong>{myWorkouts.length}</strong><span>logged</span></div>
      </section>

      <section className="card">
        <h3>You</h3>
        <div className="emoji-pick" role="radiogroup" aria-label="Your emoji">
          {EMOJIS.map((e) => (
            <button key={e} role="radio" aria-checked={emoji === e} className={emoji === e ? 'on' : ''}
              onClick={() => { setEmoji(e); setMessage(null) }}>{e}</button>
          ))}
        </div>
        <label>
          Name
          <input value={name} maxLength={40} onChange={(e) => { setName(e.target.value); setMessage(null) }} />
        </label>
        <div className="bw-row">
          <label>
            Bodyweight
            <input inputMode="decimal" value={bodyweight} placeholder="e.g. 180"
              onChange={(e) => { setBodyweight(e.target.value); setMessage(null) }} />
          </label>
          <div className="toggle" role="group" aria-label="Bodyweight unit">
            {(['lb', 'kg'] as const).map((u) => (
              <button key={u} className={bwUnit === u ? 'on' : ''} onClick={() => { setBwUnit(u); setMessage(null) }}>{u}</button>
            ))}
          </div>
        </div>
        <label>
          Strength standards
          <select value={sex} onChange={(e) => { setSex(e.target.value as Sex | ''); setMessage(null) }}>
            <option value="">Prefer not to say (average)</option>
            <option value="male">Men’s</option>
            <option value="female">Women’s</option>
          </select>
        </label>
        <p className="muted small">Used to score your lifts on the Body tab. Your groups can see these.</p>
        <button className="primary" disabled={!changed} onClick={saveProfile}>Save</button>
      </section>

      <section className="card">
        <h3>Your groups</h3>
        {groups.map((g) => (
          <div className="group-row" key={g.id}>
            <div>
              <strong>{g.name}</strong>
              <div className="muted">Invite code <span className="code">{g.invite_code}</span></div>
            </div>
            <div className="row">
              <button className="secondary small" onClick={() => share(g)}>Invite</button>
              <button className="icon small" aria-label={`Leave ${g.name}`} onClick={() => leave(g)}>✕</button>
            </div>
          </div>
        ))}
        <button className="link" onClick={onAddGroup}>+ Join or start another group</button>
      </section>

      {message && <p className="ok" role="status">{message}</p>}
      {error && <p className="error" role="alert">{error}</p>}

      <h3>Your workouts</h3>
      {myWorkouts.length === 0 && <p className="muted">Nothing logged yet.</p>}
      {myWorkouts.map((w) => <WorkoutCard key={w.id} workout={w} onDelete={() => remove(w)} />)}

      <button className="link danger" onClick={() => supabase.auth.signOut()}>Sign out</button>
    </main>
  )
}
