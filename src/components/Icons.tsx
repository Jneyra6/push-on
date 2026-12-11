/** Push On's line icons (24 × 24, stroke = currentColor). */
import type { ReactNode, SVGProps } from 'react'

function Icon({ children, size = 22, ...rest }: SVGProps<SVGSVGElement> & { size?: number; children: ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>
      {children}
    </svg>
  )
}

type P = { size?: number; className?: string }

export const BodyIcon = (p: P) => (
  <Icon {...p}><path d="M7 21l1.5-6.5L6 11l3-4h6l3 4-2.5 3.5L17 21" /><circle cx="12" cy="4" r="1.6" fill="currentColor" stroke="none" /><path d="M9.5 10.5h5" /></Icon>
)
export const FeedIcon = (p: P) => (
  <Icon {...p}><circle cx="9" cy="8" r="3" /><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" /><circle cx="17" cy="9" r="2.4" /><path d="M16 14.2c2.8.2 5 2.6 5 5.8" /></Icon>
)
export const PlusIcon = (p: P) => <Icon {...p} strokeWidth={3}><path d="M12 5v14M5 12h14" /></Icon>
export const LogIcon = (p: P) => (
  <Icon {...p}><path d="M5 20v-6M10 20V9M15 20v-9M20 20V5" /></Icon>
)
export const MeIcon = (p: P) => (
  <Icon {...p}><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8" /></Icon>
)
export const TrophyIcon = (p: P) => (
  <Icon {...p}><path d="M8 4h8v5a4 4 0 0 1-8 0V4ZM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8M9.5 17h5" /></Icon>
)
export const CrownIcon = (p: P) => (
  <Icon {...p} fill="currentColor" strokeWidth={1.5}><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 10H5L3 8Z" /></Icon>
)
export const DumbbellIcon = (p: P) => (
  <Icon {...p}><path d="M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12" /></Icon>
)
export const FlameIcon = (p: P) => (
  <Icon {...p} fill="currentColor" strokeWidth={1}><path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 0 2 1 3 2 3 0-3-1-5.5.5-9Z" /></Icon>
)
export const CalendarIcon = (p: P) => (
  <Icon {...p}><rect x="4" y="5" width="16" height="16" rx="2" /><path d="M4 10h16M8 3v4M16 3v4" /></Icon>
)
export const ClockIcon = (p: P) => <Icon {...p}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></Icon>
export const PencilIcon = (p: P) => <Icon {...p}><path d="M4 20h4L19 9l-4-4L4 16v4ZM13 7l4 4" /></Icon>
export const ShareIcon = (p: P) => <Icon {...p}><path d="M12 15V3M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" /></Icon>
export const ChevronIcon = (p: P) => <Icon {...p}><path d="M9 6l6 6-6 6" /></Icon>
export const NoteIcon = (p: P) => <Icon {...p}><path d="M4 5h16v11H9l-5 4V5Z" /></Icon>
export const GroupIcon = (p: P) => (
  <Icon {...p}><circle cx="12" cy="8" r="3" /><circle cx="5" cy="10" r="2" /><circle cx="19" cy="10" r="2" /><path d="M6 20c0-3.3 2.7-6 6-6s6 2.7 6 6M1.5 19c0-2.2 1.6-4 3.5-4M22.5 19c0-2.2-1.6-4-3.5-4" /></Icon>
)
export const CloseIcon = (p: P) => <Icon {...p}><path d="M6 6l12 12M18 6L6 18" /></Icon>
export const ChartIcon = (p: P) => (
  <Icon {...p} strokeWidth={3}><path d="M6 20v-5M12 20V9M18 20V4" /></Icon>
)
export const ScaleIcon = (p: P) => (
  <Icon {...p}><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M9 9a4 4 0 0 1 6 0l-3 3" /></Icon>
)
export const TrashIcon = (p: P) => <Icon {...p}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></Icon>

/** The Push On mark: a dumbbell with a lightning bolt through it. */
export const CheckIcon = (p: P) => <Icon {...p} strokeWidth={3}><path d="M5 12.5l4.5 4.5L19 7.5" /></Icon>
export const SearchIcon = (p: P) => <Icon {...p}><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></Icon>
export const PlayIcon = (p: P) => <Icon {...p}><path d="M8 5.5v13l10.5-6.5L8 5.5Z" fill="currentColor" /></Icon>
export const BookIcon = (p: P) => <Icon {...p}><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5v-15ZM4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5" /></Icon>
export const RouteIcon = (p: P) => <Icon {...p}><circle cx="6" cy="19" r="2.5" /><circle cx="18" cy="5" r="2.5" /><path d="M8.5 19H16a3.5 3.5 0 0 0 0-7H8a3.5 3.5 0 0 1 0-7h7.5" /></Icon>
export const CopyIcon = (p: P) => <Icon {...p}><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" /></Icon>
export const ArrowUpIcon = (p: P) => <Icon {...p}><path d="M12 19V5M6 11l6-6 6 6" /></Icon>
export const ArrowDownIcon = (p: P) => <Icon {...p}><path d="M12 5v14M6 13l6 6 6-6" /></Icon>

export function Logo({ size = 30 }: { size?: number }) {
  return (
    <svg width={size * 1.4} height={size} viewBox="0 0 42 30" aria-hidden="true">
      <g fill="#94a3b8">
        <rect x="1" y="11" width="3" height="8" rx="1" /><rect x="5" y="6" width="4" height="18" rx="1.5" />
        <rect x="33" y="6" width="4" height="18" rx="1.5" /><rect x="38" y="11" width="3" height="8" rx="1" />
        <rect x="9" y="13.5" width="24" height="3" />
      </g>
      <path d="M24 1 13 17h7l-3 12 12-17h-7l2-11Z" fill="#facc15" stroke="#0b1220" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  )
}
