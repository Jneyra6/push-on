import { useState, type FormEvent } from 'react'
import { friendlyError, supabase } from '../lib/supabase'

type Mode = 'signIn' | 'signUp'

export function AuthScreen() {
  const [mode, setMode] = useState<Mode>('signIn')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sentTo, setSentTo] = useState<string | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      if (mode === 'signUp') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { display_name: name.trim() || 'New lifter' },
            emailRedirectTo: window.location.origin + window.location.pathname,
          },
        })
        if (error) throw error
        // With email confirmation on, there's no session until the link is tapped.
        if (!data.session) setSentTo(email.trim())
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
        if (error) throw error
      }
    } catch (err) {
      setError(friendlyError(err))
    } finally {
      setBusy(false)
    }
  }

  if (sentTo) {
    return (
      <main className="auth">
        <Logo />
        <div className="card">
          <h2>Check your email</h2>
          <p>
            We sent a link to <strong>{sentTo}</strong>. Tap it to finish signing up, then come back here.
          </p>
          <button className="link" onClick={() => { setSentTo(null); setMode('signIn') }}>
            Back to sign in
          </button>
        </div>
      </main>
    )
  }

  return (
    <main className="auth">
      <Logo />
      <form className="card" onSubmit={submit}>
        <h2>{mode === 'signIn' ? 'Welcome back' : 'Join the crew'}</h2>
        {mode === 'signUp' && (
          <label>
            Your name
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40}
              placeholder="What friends call you" autoComplete="nickname" required />
          </label>
        )}
        <label>
          Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
            autoComplete="email" required />
        </label>
        <label>
          Password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={6}
            autoComplete={mode === 'signIn' ? 'current-password' : 'new-password'} required />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary" disabled={busy}>
          {busy ? 'One sec…' : mode === 'signIn' ? 'Sign in' : 'Create account'}
        </button>
        <button type="button" className="link"
          onClick={() => { setMode(mode === 'signIn' ? 'signUp' : 'signIn'); setError(null) }}>
          {mode === 'signIn' ? 'New here? Create an account' : 'Already have an account? Sign in'}
        </button>
      </form>
    </main>
  )
}

function Logo() {
  return (
    <header className="logo">
      <img src="./icon.svg" alt="" width={64} height={64} />
      <h1>Push On</h1>
      <p>Workouts with your people.</p>
    </header>
  )
}
