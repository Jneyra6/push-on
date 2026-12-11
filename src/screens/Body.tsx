import { useMemo, useState } from 'react'
import { BodyMap } from '../components/BodyMap'
import type { CrewMember } from '../lib/supabase'
import {
  crewPlace, levelFor, LEVELS, MUSCLE_LABEL, MUSCLES, strengthProfile, toKg, type Muscle, type StrengthProfile,
} from '../lib/strength'
import { formatWeight, type SetRow } from '../lib/workout'

export function Body({ crew, setsByUser, myId, onAddBodyweight }: {
  crew: CrewMember[]
  setsByUser: Map<string, SetRow[]>
  myId: string
  onAddBodyweight: () => void
}) {
  const [personId, setPersonId] = useState(myId)
  const [selected, setSelected] = useState<Muscle | null>(null)

  // Everyone's strength profile, so we can place people against each other.
  const profiles = useMemo(() => {
    const map = new Map<string, StrengthProfile>()
    for (const m of crew) {
      const bw = m.bodyweight ? toKg(m.bodyweight, m.bodyweight_unit) : null
      map.set(m.id, strengthProfile(setsByUser.get(m.id) ?? [], bw, m.sex))
    }
    return map
  }, [crew, setsByUser])

  const person = crew.find((m) => m.id === personId) ?? crew.find((m) => m.id === myId)
  if (!person) return null
  const profile = profiles.get(person.id)!
  const isMe = person.id === myId
  const all = [...profiles.values()]
  const overallLevel = levelFor(profile.overall)
  const overallPlace = crewPlace(profile.overall, all.map((p) => p.overall))
  const sel = selected ? profile.muscles[selected] : null

  return (
    <main className="page">
      {crew.length > 1 && (
        <div className="people" role="tablist" aria-label="Whose body">
          {crew.map((m) => (
            <button key={m.id} role="tab" aria-selected={m.id === person.id}
              className={m.id === person.id ? 'on' : ''} onClick={() => { setPersonId(m.id); setSelected(null) }}>
              {m.avatar_emoji} {m.id === myId ? 'You' : m.display_name}
            </button>
          ))}
        </div>
      )}

      <section className="card overall" style={{ borderColor: overallLevel.color }}>
        <div>
          <div className="muted">{isMe ? 'Your' : `${person.display_name}’s`} level</div>
          <div className="level-name" style={{ color: overallLevel.color }}>{overallLevel.name}</div>
        </div>
        <div className="overall-score">
          <strong>{Math.round(profile.overall)}</strong><span>/100</span>
          {overallPlace.place > 0 && overallPlace.of > 1 && (
            <div className="muted">#{overallPlace.place} of {overallPlace.of} in crew</div>
          )}
        </div>
      </section>

      {!person.bodyweight && (
        <div className="card notice">
          {isMe ? (
            <>
              <p>Add your bodyweight so your lifts can be scored. Levels compare what you lift to what you weigh.</p>
              <button className="primary" onClick={onAddBodyweight}>Add bodyweight</button>
            </>
          ) : (
            <p>{person.display_name} hasn’t added a bodyweight yet, so their lifts can’t be scored.</p>
          )}
        </div>
      )}

      <BodyMap
        selected={selected}
        onSelect={(m) => setSelected(m === selected ? null : m)}
        colorFor={(m) => levelFor(profile.muscles[m].score).color}
      />

      {selected && sel ? (
        <section className="card muscle-detail">
          <div className="row between">
            <h3>{MUSCLE_LABEL[selected]}</h3>
            <span className="pill" style={{ background: levelFor(sel.score).color }}>{levelFor(sel.score).name}</span>
          </div>
          <Bar score={sel.score} />
          {sel.from ? (
            <p className="muted">
              From {sel.from.exercise}: {sel.from.set.reps} × {sel.from.set.weight ? `${formatWeight(sel.from.set.weight)} ${sel.from.set.unit}` : 'bodyweight'}
            </p>
          ) : (
            <p className="muted">No scored lifts for this muscle yet.</p>
          )}
          <CrewLine place={crewPlace(sel.score, all.map((p) => p.muscles[selected].score))} />
        </section>
      ) : (
        <p className="muted center">Tap a muscle to see its level.</p>
      )}

      <div className="legend">
        {LEVELS.map((l) => <span key={l.name}><i style={{ background: l.color }} />{l.name}</span>)}
      </div>

      <section className="card">
        <h3>All muscles</h3>
        <ul className="muscle-list">
          {[...MUSCLES].sort((a, b) => profile.muscles[b].score - profile.muscles[a].score).map((m) => (
            <li key={m}>
              <button onClick={() => setSelected(m)}>
                <span>{MUSCLE_LABEL[m]}</span>
                <Bar score={profile.muscles[m].score} />
              </button>
            </li>
          ))}
        </ul>
      </section>

      {profile.exercises.length > 0 && (
        <section className="card">
          <h3>Best lifts</h3>
          <ul className="exercises">
            {profile.exercises.slice(0, 8).map((e) => (
              <li key={e.exercise}>
                <span>{e.exercise}</span>
                <span style={{ color: levelFor(e.score).color }}>{levelFor(e.score).name} · {Math.round(e.score)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {isMe && profile.unrecognized.length > 0 && (
        <p className="muted small">
          Not scored (name not recognized): {profile.unrecognized.join(', ')}. Pick names from the list when logging to
          count them.
        </p>
      )}
    </main>
  )
}

function Bar({ score }: { score: number }) {
  const level = levelFor(score)
  return (
    <span className="bar" aria-label={`${Math.round(score)} out of 100`}>
      <span style={{ width: `${Math.max(score, score > 0 ? 3 : 0)}%`, background: level.color }} />
      <em>{Math.round(score)}</em>
    </span>
  )
}

function CrewLine({ place }: { place: { place: number; of: number } }) {
  if (place.of < 2) return null
  if (place.place === 0) return <p className="muted">Not ranked in the crew yet.</p>
  return <p>{place.place === 1 ? '👑 ' : ''}#{place.place} of {place.of} in your crew</p>
}
