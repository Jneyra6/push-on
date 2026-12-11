import { useState, type FormEvent } from 'react'
import { friendlyError, supabase } from '../lib/supabase'

/** Shown until the person is in at least one group: start a crew, or join one with a code. */
export function GroupSetup({ onDone, onCancel }: { onDone: () => void; onCancel?: () => void }) {
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState<'create' | 'join' | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function create(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setBusy('create')
    const { error } = await supabase.from('groups').insert({ name: name.trim() })
    setBusy(null)
    if (error) setError(friendlyError(error))
    else onDone()
  }

  async function join(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setBusy('join')
    const { error } = await supabase.rpc('join_group', { code: code.trim() })
    setBusy(null)
    if (error) setError(friendlyError(error))
    else onDone()
  }

  return (
    <main className="page">
      <h2>Find your crew</h2>
      <p className="muted">Push On is better together. Start a group and invite people, or join one with its code.</p>

      <form className="card" onSubmit={join}>
        <h3>Join with a code</h3>
        <label>
          Invite code
          <input className="code-input" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())}
            maxLength={6} placeholder="ABC123" autoCapitalize="characters" autoComplete="off" required />
        </label>
        <button className="primary" disabled={busy !== null || code.trim().length !== 6}>
          {busy === 'join' ? 'Joining…' : 'Join group'}
        </button>
      </form>

      <form className="card" onSubmit={create}>
        <h3>Start a new group</h3>
        <label>
          Group name
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40}
            placeholder="Family Gym Crew" required />
        </label>
        <button className="secondary" disabled={busy !== null || !name.trim()}>
          {busy === 'create' ? 'Creating…' : 'Create group'}
        </button>
      </form>

      {error && <p className="error" role="alert">{error}</p>}
      {onCancel && <button className="link" onClick={onCancel}>Cancel</button>}
    </main>
  )
}
