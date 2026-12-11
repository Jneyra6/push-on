import { useMemo, useState } from 'react'
import { BodyMap, type Point, type View } from '../components/BodyMap'
import { ChartIcon, CloseIcon, CrownIcon, DumbbellIcon, TrophyIcon } from '../components/Icons'
import { Avatar, LevelPill, ScoreBar } from '../components/ui'
import type { CrewMember } from '../lib/supabase'
import {
  crewPlace, isSection, levelFor, LEVELS, MUSCLE_LABEL, MUSCLE_OF_SECTION, MUSCLES, regionLabel, regionScore,
  SECTION_LABEL, SECTIONS_OF, type Muscle, type Region, type Section, type StrengthProfile,
} from '../lib/strength'
import { formatWeight, type SetRow } from '../lib/workout'

// Where the floating muscle card sits over the map (fractions of the map's width and height).
const CARD_TOP = 0.08
const CARD_WIDTH = 0.47

export function Body({ crew, profiles, myId, onAddBodyweight }: {
  crew: CrewMember[]
  profiles: Map<string, StrengthProfile>
  myId: string
  onAddBodyweight: () => void
}) {
  const [personId, setPersonId] = useState(myId)
  const [selected, setSelected] = useState<{ region: Region; view: View; at: Point } | null>(null)
  const [showAll, setShowAll] = useState(false)
  const all = useMemo(() => [...profiles.values()], [profiles])

  const person = crew.find((m) => m.id === personId) ?? crew.find((m) => m.id === myId)
  if (!person) return null
  const profile = profiles.get(person.id)!
  const isMe = person.id === myId
  const overallLevel = levelFor(profile.overall)
  const overallPlace = crewPlace(profile.overall, all.map((p) => p.overall))
  const sel = selected ? (isSection(selected.region) ? profile.sections[selected.region] : profile.muscles[selected.region]) : null
  // Put the card over the other figure, so the tapped one stays visible.
  const cardSide = selected?.view === 'back' ? 'left' : 'right'
  const pointerTo = { x: 400 * (cardSide === 'right' ? 1 - CARD_WIDTH : CARD_WIDTH), y: 422 * CARD_TOP + 22 }
  const ranked = [...MUSCLES].sort((a, b) => profile.muscles[b].score - profile.muscles[a].score)

  return (
    <main className="page">
      <section className="card hero" style={{ borderColor: `${overallLevel.color}66` }}>
        <span className="shield" style={{ background: overallLevel.color }}><CrownIcon size={22} /></span>
        <div className="hero-level">
          <div className="hero-name" style={{ color: overallLevel.color }}>{overallLevel.name}</div>
          <div className="hero-score"><strong className="num">{Math.round(profile.overall)}</strong> / 100</div>
        </div>
        <div className="hero-place">
          <div className="muted small">{isMe ? 'Crew place' : `${person.display_name}’s place`}</div>
          {overallPlace.place > 0 && overallPlace.of > 1
            ? <div className="hero-rank num">#{overallPlace.place} <span>of {overallPlace.of}</span></div>
            : <div className="hero-rank muted">–</div>}
        </div>
      </section>

      {crew.length > 1 && (
        <div className="people card" role="tablist" aria-label="Whose body">
          {crew.map((m) => (
            <button key={m.id} role="tab" aria-selected={m.id === person.id}
              className={m.id === person.id ? 'on' : ''}
              onClick={() => { setPersonId(m.id); setSelected(null) }}>
              <Avatar emoji={m.avatar_emoji} size={42} ring={m.id === person.id ? '#facc15' : undefined} />
              <span>{m.id === myId ? 'You' : m.display_name}</span>
            </button>
          ))}
        </div>
      )}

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

      <div className="map-wrap" onClick={() => setSelected(null)}>
        <BodyMap
          selected={selected?.region ?? null}
          onSelect={(region, view, at) =>
            setSelected(selected?.region === region && selected.view === view ? null : { region, view, at })}
          colorFor={(r) => levelFor(regionScore(profile, r)).color}
          pointer={selected ? { from: selected.at, to: pointerTo } : null}
        />
        {selected && sel && (
          <section className="muscle-card" onClick={(e) => e.stopPropagation()}
            style={{ top: `${CARD_TOP * 100}%`, width: `${CARD_WIDTH * 100}%`, [cardSide]: 0 }}>
            <button className="card-close" aria-label="Close" onClick={() => setSelected(null)}>
              <CloseIcon size={16} />
            </button>
            <h3>{regionLabel(selected.region)}</h3>
            <div className="level-word" style={{ color: levelFor(sel.score).color }}>{levelFor(sel.score).name}</div>
            <ScoreBar score={sel.score} />
            <div className="small"><strong className="num">{Math.round(sel.score)}</strong> <span className="muted">/ 100</span></div>
            <hr />
            {sel.from ? (
              <div className="card-line">
                <DumbbellIcon size={18} />
                <div>
                  <strong>{sel.from.exercise}</strong>
                  <div className="muted small">{liftText(sel.from.set)}</div>
                </div>
              </div>
            ) : <p className="muted small">No scored lifts yet.</p>}
            {isSection(selected.region) && <PartOf section={selected.region} profile={profile} />}
            <CrewLine place={crewPlace(sel.score, all.map((p) => regionScore(p, selected.region)))} />
          </section>
        )}
      </div>

      <div className="legend" aria-label="Levels">
        {LEVELS.map((l) => <span key={l.name}><i style={{ background: l.color }} />{l.name}</span>)}
      </div>
      {!selected && <p className="muted center small">Tap a muscle to see its level.</p>}

      <section className="card">
        <div className="section-head">
          <h3><ChartIcon size={18} className="accent" /> Muscle breakdown</h3>
          <button className="link" onClick={() => setShowAll((v) => !v)}>{showAll ? 'Show less' : 'View all →'}</button>
        </div>
        <ul className="muscle-list">
          {(showAll ? ranked : ranked.slice(0, 6)).map((m) => {
            const parts = (SECTIONS_OF as Partial<Record<Muscle, readonly Section[]>>)[m] ?? []
            return [
              <ScoreRow key={m} label={MUSCLE_LABEL[m]} score={profile.muscles[m].score} />,
              ...parts.map((sec) => (
                <ScoreRow key={sec} sub label={SECTION_LABEL[sec].replace(/ (chest|glutes)$/, '')}
                  score={profile.sections[sec].score} />
              )),
            ]
          })}
        </ul>
      </section>

      {profile.exercises.length > 0 && (
        <section className="card">
          <h3><TrophyIcon size={18} className="gold" /> Best lifts</h3>
          <div className="best-lifts">
            {profile.exercises.slice(0, 3).map((e) => (
              <div key={e.exercise}>
                <span className="muted small">{e.exercise}</span>
                <strong className="num">
                  {e.set.weight ? `${formatWeight(e.set.weight)} ${e.set.unit}` : `${e.set.reps} reps`}
                </strong>
                <span className="muted small">{e.set.weight ? `× ${e.set.reps}` : 'bodyweight'}</span>
                <LevelPill score={e.score} small />
              </div>
            ))}
          </div>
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

function ScoreRow({ label, score, sub }: { label: string; score: number; sub?: boolean }) {
  return (
    <li className={sub ? 'sub' : undefined}>
      <span className="muscle-name">{label}</span>
      <ScoreBar score={score} />
      <span className="muscle-score">
        <span><strong className="num">{Math.round(score)}</strong><span className="muted"> / 100</span></span>
        <em style={{ color: levelFor(score).color }}>{levelFor(score).name}</em>
      </span>
    </li>
  )
}

/** For a section: how the whole muscle stands, since it's the average of its sections. */
function PartOf({ section, profile }: { section: Section; profile: StrengthProfile }) {
  const m = MUSCLE_OF_SECTION[section]
  const score = profile.muscles[m].score
  return (
    <p className="muted small">
      {MUSCLE_LABEL[m]} overall: <strong style={{ color: levelFor(score).color }}>{Math.round(score)}</strong>
      {' '}(average of its sections)
    </p>
  )
}

function liftText(set: SetRow) {
  return set.weight ? `${set.reps} × ${formatWeight(set.weight)} ${set.unit}` : `${set.reps} reps (bodyweight)`
}

function CrewLine({ place }: { place: { place: number; of: number } }) {
  if (place.of < 2) return null
  return (
    <>
      <hr />
      <div className="card-line">
        {place.place === 1 ? <CrownIcon size={18} className="gold" /> : <span className="rank-dot">#</span>}
        <div>
          {place.place === 0
            ? <span className="muted small">Not ranked yet</span>
            : <><strong>#{place.place} of {place.of}</strong><div className="muted small">in crew</div></>}
        </div>
      </div>
    </>
  )
}
