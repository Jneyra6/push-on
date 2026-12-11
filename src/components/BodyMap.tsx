import { Fragment, type MouseEvent as ReactMouseEvent } from 'react'
import type { Muscle } from '../lib/strength'
import { BACK, BACK_OUTLINE, FRONT, FRONT_OUTLINE, type MusclePath } from './figure'

// The figure itself (outline and muscle shapes) lives in figure.ts, written by ChatGPT as Push On's designer.
type Part = MusclePath

export type View = 'front' | 'back'
export interface Point { x: number; y: number }

export function BodyMap({ colorFor, selected, onSelect, pointer }: {
  colorFor: (m: Muscle) => string
  selected: Muscle | null
  /** Called with the tapped muscle, which view it was tapped in, and where (in map units, 400 × 422). */
  onSelect: (m: Muscle, view: View, at: Point) => void
  /** Optional leader line from the selected muscle to its detail card. */
  pointer?: { from: Point; to: Point } | null
}) {
  function tap(e: ReactMouseEvent<SVGPathElement> | null, el: SVGPathElement, p: Part, view: View) {
    e?.stopPropagation()
    const b = el.getBBox()
    onSelect(p.muscle, view, { x: b.x + b.width / 2 + (view === 'back' ? 200 : 0), y: b.y + b.height / 2 })
  }

  // Only the first shape of each muscle in a view takes keyboard focus; the rest are for touch.
  const drawn = (parts: Part[], view: View) => {
    const seen = new Set<Muscle>()
    return parts.map((p, i) => {
      const first = !seen.has(p.muscle)
      seen.add(p.muscle)
      return (
        <Fragment key={i}>
          <path d={p.d} fill={colorFor(p.muscle)}
            className={`muscle${selected === p.muscle ? ' selected' : ''}`}
            role="button" tabIndex={first ? 0 : -1} aria-label={first ? p.muscle : undefined}
            aria-hidden={first ? undefined : true}
            onClick={(e) => tap(e, e.currentTarget, p, view)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(null, e.currentTarget, p, view) }
            }} />
          {/* Soft light from the top left, so the flat shapes read as muscle. */}
          <path d={p.d} fill="url(#sheen)" className="sheen" />
        </Fragment>
      )
    })
  }

  const figure = (parts: Part[], outline: string, view: View, label: string) => (
    <g transform={view === 'back' ? 'translate(200 0)' : undefined}>
      <path d={outline} className="body-base" />
      {drawn(parts, view)}
      <text x={100} y={418} textAnchor="middle" className="body-label">{label}</text>
    </g>
  )

  return (
    <svg className="body-map" viewBox="0 0 400 422" role="group" aria-label="Muscle map, front and back">
      <defs>
        <linearGradient id="sheen" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.3" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.28" />
        </linearGradient>
      </defs>
      {figure(FRONT, FRONT_OUTLINE, 'front', 'FRONT')}
      {figure(BACK, BACK_OUTLINE, 'back', 'BACK')}
      {pointer && (
        <g className="pointer" aria-hidden="true">
          <line x1={pointer.from.x} y1={pointer.from.y} x2={pointer.to.x} y2={pointer.to.y} />
          <circle cx={pointer.from.x} cy={pointer.from.y} r={4} />
        </g>
      )}
    </svg>
  )
}
