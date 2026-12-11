import { Fragment, type MouseEvent as ReactMouseEvent } from 'react'
import { regionLabel, type Region } from '../lib/strength'
import { BACK, BACK_OUTLINE, FRONT, FRONT_OUTLINE, type Clip, type MusclePath } from './figure'

// The figure itself (outline and muscle shapes) lives in figure.ts, written by ChatGPT as Push On's designer.
type Part = MusclePath

const regionOf = (p: Part): Region => p.section ?? p.muscle
const clipId = (c: Clip) => `clip-${c.join('-')}`.replace(/\./g, '_')
/** A clip as a box: [left, top, right, bottom]. A two-number clip is a full-width band. */
const clipBox = (c: Clip): [number, number, number, number] => (c.length === 2 ? [0, c[0], 200, c[1]] : c)
const CLIPS = [...new Map([...FRONT, ...BACK].flatMap((p) => (p.clip ? [[clipId(p.clip), p.clip] as const] : []))).values()]

export type View = 'front' | 'back'
export interface Point { x: number; y: number }

export function BodyMap({ colorFor, selected, onSelect, pointer }: {
  /** Color for a muscle or a section of one (upper chest, lower glutes…). */
  colorFor: (r: Region) => string
  /** A muscle (highlights all its sections) or one section. */
  selected: Region | null
  /** Called with the tapped muscle or section, which view it was tapped in, and where (in map units, 400 × 422). */
  onSelect: (r: Region, view: View, at: Point) => void
  /** Optional leader line from the selected muscle to its detail card. */
  pointer?: { from: Point; to: Point } | null
}) {
  function tap(e: ReactMouseEvent<SVGPathElement> | null, el: SVGPathElement, p: Part, view: View) {
    e?.stopPropagation()
    const b = el.getBBox()
    // A clipped section only shows part of its shape, so point at the middle of the part that shows.
    const [x0, y0, x1, y1] = p.clip ? clipBox(p.clip) : [-Infinity, -Infinity, Infinity, Infinity]
    const x = (Math.max(x0, b.x) + Math.min(x1, b.x + b.width)) / 2
    const y = (Math.max(y0, b.y) + Math.min(y1, b.y + b.height)) / 2
    onSelect(regionOf(p), view, { x: x + (view === 'back' ? 200 : 0), y })
  }

  // Only the first shape of each region in a view takes keyboard focus; the rest are for touch.
  const drawn = (parts: Part[], view: View) => {
    const seen = new Set<Region>()
    return parts.map((p, i) => {
      const region = regionOf(p)
      const first = !seen.has(region)
      seen.add(region)
      const clipPath = p.clip ? `url(#${clipId(p.clip)})` : undefined
      return (
        <Fragment key={i}>
          <path d={p.d} fill={colorFor(region)} clipPath={clipPath}
            className={`muscle${selected === region || selected === p.muscle ? ' selected' : ''}`}
            role="button" tabIndex={first ? 0 : -1} aria-label={first ? regionLabel(region) : undefined}
            aria-hidden={first ? undefined : true}
            onClick={(e) => tap(e, e.currentTarget, p, view)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(null, e.currentTarget, p, view) }
            }} />
          {/* Soft light from the top left, so the flat shapes read as muscle. */}
          <path d={p.d} fill="url(#sheen)" className="sheen" clipPath={clipPath} />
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
        {CLIPS.map((c) => (
          <clipPath key={clipId(c)} id={clipId(c)}>
            <rect x={clipBox(c)[0]} y={clipBox(c)[1]} width={clipBox(c)[2] - clipBox(c)[0]} height={clipBox(c)[3] - clipBox(c)[1]} />
          </clipPath>
        ))}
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
