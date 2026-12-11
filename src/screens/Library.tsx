import { useMemo, useState } from 'react'
import { BookIcon, ChevronIcon, CloseIcon, PlusIcon, SearchIcon } from '../components/Icons'
import {
  EQUIPMENT, EQUIPMENT_LABEL, LIBRARY, searchLibrary, TYPE_LABEL, type Equipment, type ExerciseType,
} from '../lib/exercises'
import { MUSCLE_LABEL, MUSCLES, type Muscle } from '../lib/strength'

const GEAR_KEY = 'pushon.gear'
const loadGear = (): Equipment[] | null => {
  try { return JSON.parse(localStorage.getItem(GEAR_KEY) ?? 'null') } catch { return null }
}

/** The exercise dictionary: search, filter by muscle, type and the equipment you have. Pick mode returns a name. */
export function Library({ title = 'Exercise library', onPick, onClose }: {
  title?: string
  onPick?: (name: string) => void
  onClose: () => void
}) {
  const [query, setQuery] = useState('')
  const [muscle, setMuscle] = useState<Muscle | null>(null)
  const [type, setType] = useState<ExerciseType | null>(null)
  // null = show everything; otherwise only moves you can do with the gear you ticked.
  const [gear, setGear] = useState<Equipment[] | null>(loadGear)
  const [open, setOpen] = useState<string | null>(null)

  const results = useMemo(
    () => searchLibrary({ query, muscle, type, have: gear ? new Set(gear) : null }),
    [query, muscle, type, gear],
  )

  function saveGear(next: Equipment[] | null) {
    setGear(next)
    if (next) localStorage.setItem(GEAR_KEY, JSON.stringify(next))
    else localStorage.removeItem(GEAR_KEY)
  }
  const toggleGear = (q: Equipment) => {
    const cur = gear ?? []
    saveGear(cur.includes(q) ? cur.filter((x) => x !== q) : [...cur, q])
  }

  return (
    <main className="page">
      <div className="screen-head">
        <button className="link muted" onClick={onClose}>{onPick ? 'Cancel' : 'Back'}</button>
        <h2>{title}</h2>
        <span />
      </div>

      <label className="search">
        <SearchIcon size={18} />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Search ${LIBRARY.length} exercises`}
          aria-label="Search exercises" />
        {query && <button className="icon small" aria-label="Clear search" onClick={() => setQuery('')}><CloseIcon size={16} /></button>}
      </label>

      <section className="card filters">
        <div className="filter-head">
          <strong className="small">Equipment you have</strong>
          <button className="link small" onClick={() => saveGear(gear ? null : [])}>
            {gear ? 'Show everything' : 'Pick my gear'}
          </button>
        </div>
        {gear ? (
          <div className="chips">
            {EQUIPMENT.filter((q) => q !== 'bodyweight').map((q) => (
              <button key={q} className={`chip${gear.includes(q) ? ' on' : ''}`} aria-pressed={gear.includes(q)}
                onClick={() => toggleGear(q)}>{EQUIPMENT_LABEL[q]}</button>
            ))}
          </div>
        ) : <p className="muted small">Showing moves for every kind of equipment. No-equipment moves are always included.</p>}
        <div className="filter-row">
          <select value={muscle ?? ''} onChange={(e) => setMuscle((e.target.value || null) as Muscle | null)} aria-label="Muscle">
            <option value="">All muscles</option>
            {MUSCLES.map((m) => <option key={m} value={m}>{MUSCLE_LABEL[m]}</option>)}
          </select>
          <select value={type ?? ''} onChange={(e) => setType((e.target.value || null) as ExerciseType | null)} aria-label="Type">
            <option value="">All types</option>
            {(Object.keys(TYPE_LABEL) as ExerciseType[]).map((t) => <option key={t} value={t}>{TYPE_LABEL[t]}</option>)}
          </select>
        </div>
      </section>

      <p className="muted small">{results.length} {results.length === 1 ? 'exercise' : 'exercises'}</p>
      {onPick && query.trim() && !results.some((r) => r.name.toLowerCase() === query.trim().toLowerCase()) && (
        <button className="outline" onClick={() => onPick(query.trim().slice(0, 60))}>
          <PlusIcon size={14} /> Use “{query.trim().slice(0, 40)}”
        </button>
      )}

      <ul className="library">
        {results.map((e) => (
          <li key={e.name} className={open === e.name ? 'open' : ''}>
            <button className="library-row" onClick={() => (onPick ? onPick(e.name) : setOpen(open === e.name ? null : e.name))}>
              <span className="library-main">
                <strong>{e.name}</strong>
                <span className="muted small">
                  {e.muscles.map((m) => MUSCLE_LABEL[m]).join(', ')} · {e.equipment.map((q) => EQUIPMENT_LABEL[q]).join(' + ')}
                </span>
              </span>
              {onPick ? <PlusIcon size={18} className="accent" /> : <ChevronIcon size={18} className="muted" />}
            </button>
            {(open === e.name || onPick) && <p className="library-cue small">{e.cue}</p>}
          </li>
        ))}
      </ul>
      {results.length === 0 && (
        <div className="empty"><BookIcon size={28} /><p>No exercises match. Try fewer filters.</p></div>
      )}
    </main>
  )
}
