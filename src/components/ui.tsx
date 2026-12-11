import { levelFor } from '../lib/strength'
import { CrownIcon } from './Icons'

/** Rounded level badge: color plus name (never color alone). */
export function LevelPill({ score, small }: { score: number; small?: boolean }) {
  const level = levelFor(score)
  return (
    <span className={`pill${small ? ' small' : ''}`} style={{ background: level.color }}>
      <svg viewBox="0 0 10 14" width="7" height="10" aria-hidden="true"><path d="M6 0 0 8h4l-1 6 6-8H5l1-6Z" /></svg>
      {level.name}
    </span>
  )
}

export function Avatar({ emoji, size = 40, ring }: { emoji: string; size?: number; ring?: string }) {
  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.52, borderColor: ring }}
      aria-hidden="true">
      {emoji}
    </span>
  )
}

/** Crew place: a crown for first, a numbered badge otherwise. */
export function PlaceBadge({ place }: { place: number }) {
  if (place === 1) return <span className="place first" aria-label="First place"><CrownIcon size={22} /></span>
  return <span className={`place p${place}`}>{place}</span>
}

export function ScoreBar({ score, color }: { score: number; color?: string }) {
  const c = color ?? levelFor(score).color
  return (
    <span className="bar" role="img" aria-label={`${Math.round(score)} out of 100, ${levelFor(score).name}`}>
      <span style={{ width: `${Math.max(score, score > 0 ? 3 : 0)}%`, background: c }} />
    </span>
  )
}
