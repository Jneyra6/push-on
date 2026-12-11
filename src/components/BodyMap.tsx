import type { Muscle } from '../lib/strength'

/** One drawn area of the body. Mirrored areas (left/right) share a muscle. */
interface Part { muscle: Muscle | null; d: string }

// Push On's own stylized figure, drawn on a 200 × 420 grid per view. null = not scored (head, hands, joints).
const FRONT: Part[] = [
  { muscle: null, d: 'M100 14a20 20 0 1 1 0 40a20 20 0 1 1 0-40Z' },
  { muscle: 'traps', d: 'M92 56 L72 70 L92 70 Z' },
  { muscle: 'traps', d: 'M108 56 L128 70 L108 70 Z' },
  { muscle: 'shoulders', d: 'M50 80a14 13 0 1 0 28 0a14 13 0 1 0 -28 0Z' },
  { muscle: 'shoulders', d: 'M122 80a14 13 0 1 0 28 0a14 13 0 1 0 -28 0Z' },
  { muscle: 'chest', d: 'M98 72 L76 74 Q70 92 78 104 Q90 110 98 106 Z' },
  { muscle: 'chest', d: 'M102 72 L124 74 Q130 92 122 104 Q110 110 102 106 Z' },
  { muscle: 'biceps', d: 'M47 112a9 20 0 1 0 18 0a9 20 0 1 0 -18 0Z' },
  { muscle: 'biceps', d: 'M135 112a9 20 0 1 0 18 0a9 20 0 1 0 -18 0Z' },
  { muscle: 'forearms', d: 'M42 158a8 24 0 1 0 16 0a8 24 0 1 0 -16 0Z' },
  { muscle: 'forearms', d: 'M142 158a8 24 0 1 0 16 0a8 24 0 1 0 -16 0Z' },
  { muscle: null, d: 'M39 192a7 7 0 1 0 14 0a7 7 0 1 0 -14 0Z M147 192a7 7 0 1 0 14 0a7 7 0 1 0 -14 0Z' },
  { muscle: 'abs', d: 'M88 110 H112 Q116 110 116 116 V166 Q116 172 110 172 H90 Q84 172 84 166 V116 Q84 110 88 110 Z' },
  { muscle: 'abs', d: 'M82 112 L74 110 Q71 140 80 172 L82 172 Z' },
  { muscle: 'abs', d: 'M118 112 L126 110 Q129 140 120 172 L118 172 Z' },
  { muscle: null, d: 'M78 176 H122 L116 198 H84 Z' },
  { muscle: 'quads', d: 'M80 200 Q70 240 77 290 H96 Q100 240 98 202 Z' },
  { muscle: 'quads', d: 'M120 200 Q130 240 123 290 H104 Q100 240 102 202 Z' },
  { muscle: null, d: 'M78 294 H96 V304 H78 Z M104 294 H122 V304 H104 Z' },
  { muscle: 'calves', d: 'M78 308 Q73 345 80 384 H92 Q97 345 96 308 Z' },
  { muscle: 'calves', d: 'M122 308 Q127 345 120 384 H108 Q103 345 104 308 Z' },
  { muscle: null, d: 'M76 388 H94 L96 400 H72 Z M106 388 H124 L128 400 H104 Z' },
]

const BACK: Part[] = [
  { muscle: null, d: 'M100 14a20 20 0 1 1 0 40a20 20 0 1 1 0-40Z' },
  { muscle: 'traps', d: 'M100 56 L74 72 L100 118 L126 72 Z' },
  { muscle: 'shoulders', d: 'M50 80a14 13 0 1 0 28 0a14 13 0 1 0 -28 0Z' },
  { muscle: 'shoulders', d: 'M122 80a14 13 0 1 0 28 0a14 13 0 1 0 -28 0Z' },
  { muscle: 'lats', d: 'M76 90 L97 122 V162 H85 Q70 132 76 90 Z' },
  { muscle: 'lats', d: 'M124 90 L103 122 V162 H115 Q130 132 124 90 Z' },
  { muscle: null, d: 'M86 164 H114 L116 176 H84 Z' },
  { muscle: 'triceps', d: 'M47 112a9 20 0 1 0 18 0a9 20 0 1 0 -18 0Z' },
  { muscle: 'triceps', d: 'M135 112a9 20 0 1 0 18 0a9 20 0 1 0 -18 0Z' },
  { muscle: 'forearms', d: 'M42 158a8 24 0 1 0 16 0a8 24 0 1 0 -16 0Z' },
  { muscle: 'forearms', d: 'M142 158a8 24 0 1 0 16 0a8 24 0 1 0 -16 0Z' },
  { muscle: null, d: 'M39 192a7 7 0 1 0 14 0a7 7 0 1 0 -14 0Z M147 192a7 7 0 1 0 14 0a7 7 0 1 0 -14 0Z' },
  { muscle: 'glutes', d: 'M80 180 Q76 212 98 214 V180 Z' },
  { muscle: 'glutes', d: 'M120 180 Q124 212 102 214 V180 Z' },
  { muscle: 'hamstrings', d: 'M79 218 Q72 252 78 290 H96 Q99 252 98 218 Z' },
  { muscle: 'hamstrings', d: 'M121 218 Q128 252 122 290 H104 Q101 252 102 218 Z' },
  { muscle: null, d: 'M78 294 H96 V304 H78 Z M104 294 H122 V304 H104 Z' },
  { muscle: 'calves', d: 'M77 308 Q70 334 80 362 H93 Q99 334 96 308 Z' },
  { muscle: 'calves', d: 'M123 308 Q130 334 120 362 H107 Q101 334 104 308 Z' },
  { muscle: null, d: 'M80 366 H93 V384 H80 Z M107 366 H120 V384 H107 Z M76 388 H94 L96 400 H72 Z M106 388 H124 L128 400 H104 Z' },
]

export function BodyMap({ colorFor, selected, onSelect }: {
  colorFor: (m: Muscle) => string
  selected: Muscle | null
  onSelect: (m: Muscle) => void
}) {
  const view = (parts: Part[], label: string, offsetX: number) => (
    <g transform={`translate(${offsetX} 0)`} aria-label={label}>
      {parts.map((p, i) =>
        p.muscle ? (
          <path key={i} d={p.d} fill={colorFor(p.muscle)}
            className={`muscle${selected === p.muscle ? ' selected' : ''}`}
            role="button" tabIndex={0} aria-label={p.muscle}
            onClick={() => onSelect(p.muscle!)}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onSelect(p.muscle!) }} />
        ) : (
          <path key={i} d={p.d} className="body-base" />
        ),
      )}
      <text x={100} y={416} textAnchor="middle" className="body-label">{label}</text>
    </g>
  )
  return (
    <svg className="body-map" viewBox="0 0 400 422" role="group" aria-label="Muscle map, front and back">
      {view(FRONT, 'FRONT', 0)}
      {view(BACK, 'BACK', 200)}
    </svg>
  )
}
