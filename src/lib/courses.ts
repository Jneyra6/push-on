/**
 * Ready-made courses (4, 12 and 30 weeks). Each course is a few phases; each phase has a weekly rotation of
 * days, and a training style that sets the sets, reps and rest. Doses ramp up through each phase, and every
 * 4th week of a 12- or 30-week course is a lighter "deload" week so the body can catch up.
 */
import { findExercise, trackingOf, type Equipment } from './exercises'
import type { Plan, RoutineItem } from './routines'

export const GOALS = ['Get started', 'Lose fat', 'Build muscle', 'Get stronger', 'Stay healthy', 'Bodyweight skills'] as const
export type Goal = (typeof GOALS)[number]

type Style = 'foundation' | 'muscle' | 'strength' | 'burn' | 'power'
/** main = big lift; acc = accessory; core; cardio; plyo = jumps and throws. */
type Kind = 'main' | 'acc' | 'core' | 'cardio' | 'plyo'
type Move = [exercise: string, kind: Kind]

interface DayTemplate { name: string; moves: Move[] }
interface Phase { name: string; weeks: number; style: Style; focus: string; days: DayTemplate[] }

export interface Course {
  id: string
  name: string
  goal: Goal
  level: 'Beginner' | 'Intermediate' | 'Advanced'
  daysPerWeek: number
  equipment: Equipment[]
  blurb: string
  phases: Phase[]
}

export const courseWeeks = (c: Course) => c.phases.reduce((n, p) => n + p.weeks, 0)
export const courseSessions = (c: Course) => courseWeeks(c) * c.daysPerWeek

const STYLE_LABEL: Record<Style, string> = {
  foundation: 'Foundation', muscle: 'Muscle building', strength: 'Strength', burn: 'Fat burn', power: 'Power',
}

/** [start, end] doses for each style, ramped across a phase. Sets, reps (weight/bodyweight), seconds, minutes, rest. */
const DOSE: Record<Style, Record<Kind, { sets: [number, number]; reps: [number, number]; secs: [number, number]; mins: [number, number]; rest: number }>> = {
  foundation: {
    main: { sets: [2, 3], reps: [10, 12], secs: [20, 40], mins: [10, 15], rest: 75 },
    acc: { sets: [2, 3], reps: [10, 12], secs: [20, 40], mins: [10, 15], rest: 60 },
    core: { sets: [2, 3], reps: [10, 15], secs: [20, 40], mins: [5, 10], rest: 45 },
    cardio: { sets: [1, 1], reps: [10, 15], secs: [20, 40], mins: [10, 20], rest: 0 },
    plyo: { sets: [2, 3], reps: [6, 8], secs: [20, 30], mins: [5, 8], rest: 60 },
  },
  muscle: {
    main: { sets: [3, 4], reps: [10, 8], secs: [30, 50], mins: [15, 20], rest: 90 },
    acc: { sets: [3, 3], reps: [12, 10], secs: [30, 50], mins: [15, 20], rest: 60 },
    core: { sets: [3, 3], reps: [15, 20], secs: [30, 60], mins: [5, 10], rest: 45 },
    cardio: { sets: [1, 1], reps: [12, 15], secs: [30, 45], mins: [15, 20], rest: 0 },
    plyo: { sets: [3, 3], reps: [6, 8], secs: [20, 30], mins: [5, 8], rest: 60 },
  },
  strength: {
    main: { sets: [3, 5], reps: [6, 3], secs: [40, 60], mins: [10, 15], rest: 180 },
    acc: { sets: [3, 3], reps: [10, 8], secs: [30, 50], mins: [10, 15], rest: 90 },
    core: { sets: [3, 3], reps: [12, 15], secs: [40, 60], mins: [5, 10], rest: 60 },
    cardio: { sets: [1, 1], reps: [10, 12], secs: [30, 40], mins: [10, 15], rest: 0 },
    plyo: { sets: [3, 4], reps: [5, 3], secs: [20, 30], mins: [5, 8], rest: 90 },
  },
  burn: {
    main: { sets: [3, 4], reps: [12, 15], secs: [30, 45], mins: [20, 30], rest: 45 },
    acc: { sets: [3, 3], reps: [15, 20], secs: [30, 45], mins: [20, 30], rest: 30 },
    core: { sets: [3, 3], reps: [15, 25], secs: [30, 60], mins: [5, 10], rest: 30 },
    cardio: { sets: [1, 1], reps: [15, 20], secs: [30, 45], mins: [20, 35], rest: 0 },
    plyo: { sets: [3, 4], reps: [10, 15], secs: [30, 45], mins: [8, 12], rest: 30 },
  },
  power: {
    main: { sets: [4, 5], reps: [5, 3], secs: [40, 60], mins: [10, 15], rest: 180 },
    acc: { sets: [3, 3], reps: [8, 6], secs: [30, 50], mins: [10, 15], rest: 90 },
    core: { sets: [3, 3], reps: [12, 15], secs: [40, 60], mins: [5, 10], rest: 60 },
    cardio: { sets: [1, 1], reps: [10, 12], secs: [30, 40], mins: [10, 15], rest: 0 },
    plyo: { sets: [4, 5], reps: [5, 3], secs: [20, 30], mins: [5, 8], rest: 90 },
  },
}

const lerp = ([a, b]: [number, number], t: number) => Math.round(a + (b - a) * t)

function dose(exercise: string, kind: Kind, style: Style, t: number, deload: boolean): RoutineItem {
  const d = DOSE[style][kind]
  const tracking = trackingOf(exercise)
  let sets = lerp(d.sets, t)
  let reps: number
  if (tracking === 'time') reps = Math.round(lerp(d.secs, t) / 5) * 5
  else if (tracking === 'minutes') { reps = lerp(d.mins, t); sets = 1 }
  else if (tracking === 'reps' && kind !== 'plyo' && findExercise(exercise)?.type !== 'cardio') {
    // Bodyweight moves need more reps than loaded lifts to feel as hard.
    reps = Math.round(lerp(d.reps, t) * (style === 'strength' || style === 'power' ? 1.6 : 1.3))
  } else reps = lerp(d.reps, t)
  if (deload) { sets = Math.max(1, sets - 1); if (tracking === 'minutes') reps = Math.round(reps * 0.7) }
  return { exercise, sets, reps: String(reps), rest: tracking === 'minutes' ? 0 : d.rest }
}

/** Where a 0-based session number lands: week, day of week, phase and the workout itself. */
export function courseSession(c: Course, index: number): Plan & { week: number; day: number; phase: Phase; deload: boolean; dayName: string } {
  const week = Math.floor(index / c.daysPerWeek) + 1
  const day = (index % c.daysPerWeek) + 1
  let start = 1
  let phase = c.phases[c.phases.length - 1]
  for (const p of c.phases) {
    if (week < start + p.weeks) { phase = p; break }
    start += p.weeks
  }
  const weekInPhase = Math.min(week - start, phase.weeks - 1)
  const totalWeeks = courseWeeks(c)
  // Deload every 4th week of longer courses (never the very last week, which is a test week).
  const deload = totalWeeks >= 8 && week % 4 === 0 && week !== totalWeeks
  const t = phase.weeks > 1 ? weekInPhase / (phase.weeks - 1) : 1
  const template = phase.days[(day - 1) % phase.days.length]
  const items = template.moves.map(([ex, kind]) => dose(ex, kind, phase.style, deload ? Math.max(0, t - 0.25) : t, deload))
  return {
    week, day, phase, deload, dayName: template.name,
    title: template.name,
    items,
    courseId: c.id,
    courseDay: index,
    subtitle: `Week ${week} · Day ${day} of ${c.name}${deload ? ' (lighter week)' : ''}`,
  }
}

export const phaseLabel = (p: Phase) => `${p.name}: ${STYLE_LABEL[p.style]}`

/** The next session to do: the first one not done yet (null when the course is finished). */
export function nextSessionIndex(c: Course, done: ReadonlySet<number>): number | null {
  for (let i = 0; i < courseSessions(c); i++) if (!done.has(i)) return i
  return null
}

// ---------------------------------------------------------------------------------------------
// Day templates
// ---------------------------------------------------------------------------------------------

const D = (name: string, ...moves: Move[]): DayTemplate => ({ name, moves })

// No equipment
const HOME_A = D('Full Body A', ['Bodyweight Squat', 'main'], ['Incline Push-up', 'main'], ['Glute Bridge', 'acc'], ['Bird Dog', 'core'], ['Plank', 'core'], ['Walk', 'cardio'])
const HOME_B = D('Full Body B', ['Reverse Lunge', 'main'], ['Knee Push-up', 'main'], ['Superman', 'acc'], ['Dead Bug', 'core'], ['Side Plank', 'core'], ['Walk', 'cardio'])
const HOME_C = D('Full Body C', ['Split Squat', 'main'], ['Push-up', 'main'], ['Single-leg Glute Bridge', 'acc'], ['Calf Raise', 'acc'], ['Hollow Hold', 'core'], ['Walk', 'cardio'])

const BURN_A = D('Lower Burn', ['Jump Squat', 'plyo'], ['Walking Lunge', 'main'], ['Glute Bridge', 'acc'], ['Skater Jump', 'plyo'], ['Mountain Climber', 'core'], ['Wall Sit', 'core'])
const BURN_B = D('Upper Burn', ['Push-up', 'main'], ['Pike Push-up', 'main'], ['Plank Shoulder Tap', 'core'], ['Burpee', 'plyo'], ['Bear Crawl', 'core'], ['Jumping Jack', 'cardio'])
const BURN_C = D('Cardio Core', ['High Knees', 'cardio'], ['Bicycle Crunch', 'core'], ['Mountain Climber', 'core'], ['Flutter Kicks', 'core'], ['Run', 'cardio'])
const BURN_D = D('Total Body', ['Burpee', 'plyo'], ['Reverse Lunge', 'main'], ['Diamond Push-up', 'acc'], ['Russian Twist', 'core'], ['Side Plank', 'core'], ['Sprint Intervals', 'cardio'])

// Bands
const BAND_A = D('Bands Upper', ['Band Chest Press', 'main'], ['Band Row', 'main'], ['Band Shoulder Press', 'acc'], ['Band Pull-apart', 'acc'], ['Band Curl', 'acc'], ['Band Tricep Pushdown', 'acc'])
const BAND_B = D('Bands Lower', ['Band Squat', 'main'], ['Band Deadlift', 'main'], ['Band Glute Bridge', 'acc'], ['Band Lateral Walk', 'acc'], ['Band Kickback', 'acc'], ['Band Pallof Press', 'core'])
const BAND_C = D('Bands Full Body', ['Band Squat', 'main'], ['Band Push-up', 'main'], ['Band Lat Pulldown', 'acc'], ['Band Face Pull', 'acc'], ['Band Woodchop', 'core'], ['Plank', 'core'])

// Dumbbells
const DB_UPPER_A = D('Upper A', ['Dumbbell Bench Press', 'main'], ['Dumbbell Row', 'main'], ['Dumbbell Shoulder Press', 'acc'], ['Lateral Raise', 'acc'], ['Dumbbell Curl', 'acc'], ['Overhead Tricep Extension', 'acc'])
const DB_LOWER_A = D('Lower A', ['Goblet Squat', 'main'], ['Dumbbell Romanian Deadlift', 'main'], ['Bulgarian Split Squat', 'acc'], ['Dumbbell Hip Thrust', 'acc'], ['Dumbbell Calf Raise', 'acc'], ['Plank', 'core'])
const DB_UPPER_B = D('Upper B', ['Incline Dumbbell Press', 'main'], ['Chest-supported Row', 'main'], ['Arnold Press', 'acc'], ['Rear Delt Fly', 'acc'], ['Hammer Curl', 'acc'], ['Skull Crusher', 'acc'])
const DB_LOWER_B = D('Lower B', ['Dumbbell Squat', 'main'], ['Single-leg Romanian Deadlift', 'main'], ['Dumbbell Step-up', 'acc'], ['Dumbbell Lunge', 'acc'], ['Dumbbell Side Bend', 'core'], ['Dead Bug', 'core'])

// Barbell
const BB_A = D('Squat & Bench', ['Squat', 'main'], ['Bench Press', 'main'], ['Barbell Row', 'acc'], ['Dumbbell Curl', 'acc'], ['Plank', 'core'])
const BB_B = D('Deadlift & Press', ['Deadlift', 'main'], ['Overhead Press', 'main'], ['Pull-up', 'acc'], ['Tricep Pushdown', 'acc'], ['Hanging Leg Raise', 'core'])
const BB_C = D('Squat & Incline', ['Front Squat', 'main'], ['Incline Bench Press', 'main'], ['Romanian Deadlift', 'acc'], ['Lat Pulldown', 'acc'], ['Face Pull', 'acc'])

// Lean (kettlebell + dumbbells)
const LEAN_A = D('Kettlebell Power', ['Kettlebell Swing', 'main'], ['Kettlebell Goblet Squat', 'main'], ['Kettlebell Row', 'acc'], ['Kettlebell Clean and Press', 'acc'], ['Russian Twist', 'core'], ['Jump Rope', 'cardio'])
const LEAN_B = D('Dumbbell Circuit', ['Dumbbell Thruster', 'main'], ['Renegade Row', 'main'], ['Dumbbell Lunge', 'acc'], ['Dumbbell Floor Press', 'acc'], ['Mountain Climber', 'core'], ['Run', 'cardio'])
const LEAN_C = D('Lower & Core', ['Dumbbell Romanian Deadlift', 'main'], ['Dumbbell Lunge', 'acc'], ['Goblet Squat', 'acc'], ['Turkish Get-up', 'core'], ['Plank', 'core'], ['Jump Rope', 'cardio'])
const LEAN_D = D('Conditioning', ['Burpee', 'plyo'], ['Kettlebell Swing', 'main'], ['Dumbbell Snatch', 'plyo'], ['Suitcase Carry', 'core'], ['Sprint Intervals', 'cardio'])

// Glutes & legs (gym)
const GLUTE_A = D('Glutes: Heavy', ['Hip Thrust', 'main'], ['Romanian Deadlift', 'main'], ['Bulgarian Split Squat', 'acc'], ['Cable Kickback', 'acc'], ['Hip Abduction', 'acc'])
const GLUTE_B = D('Legs: Quads', ['Squat', 'main'], ['Leg Press', 'main'], ['Walking Lunge', 'acc'], ['Leg Extension', 'acc'], ['Calf Raise', 'acc'])
const GLUTE_C = D('Upper Body', ['Lat Pulldown', 'main'], ['Dumbbell Shoulder Press', 'main'], ['Seated Cable Row', 'acc'], ['Push-up', 'acc'], ['Face Pull', 'acc'], ['Plank', 'core'])
const GLUTE_D = D('Glutes: Shape', ['Sumo Deadlift', 'main'], ['Dumbbell Step-up', 'acc'], ['Cable Pull-through', 'acc'], ['Band Lateral Walk', 'acc'], ['Leg Curl', 'acc'], ['Single-leg Glute Bridge', 'acc'])

// Full gym, 4-day upper/lower and push/pull
const GYM_UPPER = D('Upper', ['Bench Press', 'main'], ['Barbell Row', 'main'], ['Dumbbell Shoulder Press', 'acc'], ['Lat Pulldown', 'acc'], ['Barbell Curl', 'acc'], ['Tricep Pushdown', 'acc'])
const GYM_LOWER = D('Lower', ['Squat', 'main'], ['Romanian Deadlift', 'main'], ['Leg Press', 'acc'], ['Leg Curl', 'acc'], ['Calf Raise', 'acc'], ['Hanging Leg Raise', 'core'])
const GYM_PUSH = D('Push', ['Incline Bench Press', 'main'], ['Overhead Press', 'main'], ['Dumbbell Fly', 'acc'], ['Lateral Raise', 'acc'], ['Dip', 'acc'], ['Overhead Cable Extension', 'acc'])
const GYM_PULL_LEGS = D('Pull & Legs', ['Deadlift', 'main'], ['Pull-up', 'main'], ['Seated Cable Row', 'acc'], ['Bulgarian Split Squat', 'acc'], ['Face Pull', 'acc'], ['Hammer Curl', 'acc'])
const GYM_POWER = D('Power', ['Power Clean', 'plyo'], ['Box Jump', 'plyo'], ['Squat', 'main'], ['Push Press', 'main'], ['Medicine Ball Slam', 'plyo'], ['Plank', 'core'])

// Bodyweight skills, in steps
const CAL1_PUSH = D('Push', ['Incline Push-up', 'main'], ['Knee Push-up', 'main'], ['Pike Push-up', 'acc'], ['Bench Dip', 'acc'], ['Plank', 'core'])
const CAL1_PULL = D('Pull', ['Inverted Row', 'main'], ['Negative Pull-up', 'main'], ['Dead Hang', 'acc'], ['Scapular Pull-up', 'acc'], ['Hanging Knee Raise', 'core'])
const CAL1_LEGS = D('Legs', ['Bodyweight Squat', 'main'], ['Reverse Lunge', 'main'], ['Glute Bridge', 'acc'], ['Calf Raise', 'acc'], ['Hollow Hold', 'core'])
const CAL2_PUSH = D('Push', ['Push-up', 'main'], ['Dip', 'main'], ['Pike Push-up', 'acc'], ['Diamond Push-up', 'acc'], ['Hollow Hold', 'core'])
const CAL2_PULL = D('Pull', ['Pull-up', 'main'], ['Chin-up', 'main'], ['Inverted Row', 'acc'], ['Dead Hang', 'acc'], ['Hanging Leg Raise', 'core'])
const CAL2_LEGS = D('Legs', ['Split Squat', 'main'], ['Jump Squat', 'plyo'], ['Single-leg Glute Bridge', 'acc'], ['Nordic Curl', 'acc'], ['Side Plank', 'core'])
const CAL3_PUSH = D('Push', ['Archer Push-up', 'main'], ['Dip', 'main'], ['Handstand Push-up', 'acc'], ['Decline Push-up', 'acc'], ['V-up', 'core'])
const CAL3_PULL = D('Pull', ['Pull-up', 'main'], ['Muscle-up', 'main'], ['Chin-up', 'acc'], ['Toes to Bar', 'core'], ['Dead Hang', 'acc'])
const CAL3_LEGS = D('Legs', ['Pistol Squat', 'main'], ['Broad Jump', 'plyo'], ['Nordic Curl', 'acc'], ['Single-leg Calf Raise', 'acc'], ['Hollow Hold', 'core'])

// Healthy for life (dumbbells + bands)
const LIFE_A = D('Strength & Balance', ['Goblet Squat', 'main'], ['Dumbbell Floor Press', 'main'], ['Band Row', 'acc'], ['Single-leg Romanian Deadlift', 'acc'], ['Bird Dog', 'core'], ['Walk', 'cardio'])
const LIFE_B = D('Move & Stretch', ['World’s Greatest Stretch', 'core'], ['Cat-Cow', 'core'], ['Hip Flexor Stretch', 'core'], ['Hamstring Stretch', 'core'], ['Band Pull-apart', 'acc'], ['Bike', 'cardio'])
const LIFE_C = D('Total Body', ['Dumbbell Step-up', 'main'], ['Dumbbell Row', 'main'], ['Dumbbell Shoulder Press', 'acc'], ['Band Pallof Press', 'core'], ['Farmer’s Carry', 'core'], ['Walk', 'cardio'])

// ---------------------------------------------------------------------------------------------
// The courses
// ---------------------------------------------------------------------------------------------

export const COURSES: Course[] = [
  {
    id: 'first-steps', name: 'First Steps', goal: 'Get started', level: 'Beginner', daysPerWeek: 3,
    equipment: ['bodyweight'],
    blurb: 'Brand new or coming back? Three short full-body sessions a week at home, building the habit and the basics.',
    phases: [{ name: 'Weeks 1–4', weeks: 4, style: 'foundation', focus: 'Learn the moves, build the habit', days: [HOME_A, HOME_B, HOME_C] }],
  },
  {
    id: 'home-burn', name: 'Home Burn', goal: 'Lose fat', level: 'Beginner', daysPerWeek: 4,
    equipment: ['bodyweight'],
    blurb: 'Four sweaty, no-equipment sessions a week with short rests to burn calories and lift your fitness.',
    phases: [{ name: 'Weeks 1–4', weeks: 4, style: 'burn', focus: 'Short rests, more work each week', days: [BURN_A, BURN_B, BURN_C, BURN_D] }],
  },
  {
    id: 'band-strong', name: 'Band Strong', goal: 'Build muscle', level: 'Beginner', daysPerWeek: 3,
    equipment: ['band'],
    blurb: 'All you need is a set of resistance bands. Upper, lower and full-body days to tone up anywhere.',
    phases: [{ name: 'Weeks 1–4', weeks: 4, style: 'muscle', focus: 'Use a tougher band when the reps get easy', days: [BAND_A, BAND_B, BAND_C] }],
  },
  {
    id: 'dumbbell-builder', name: 'Dumbbell Builder', goal: 'Build muscle', level: 'Intermediate', daysPerWeek: 4,
    equipment: ['dumbbell', 'bench'],
    blurb: 'A 12-week upper/lower split with just dumbbells and a bench. Ideal for a home gym.',
    phases: [
      { name: 'Weeks 1–4', weeks: 4, style: 'foundation', focus: 'Groove the lifts, find your weights', days: [DB_UPPER_A, DB_LOWER_A, DB_UPPER_B, DB_LOWER_B] },
      { name: 'Weeks 5–8', weeks: 4, style: 'muscle', focus: 'More sets, heavier dumbbells', days: [DB_UPPER_A, DB_LOWER_A, DB_UPPER_B, DB_LOWER_B] },
      { name: 'Weeks 9–12', weeks: 4, style: 'strength', focus: 'Heavier, fewer reps', days: [DB_UPPER_A, DB_LOWER_A, DB_UPPER_B, DB_LOWER_B] },
    ],
  },
  {
    id: 'barbell-strength', name: 'Barbell Strength', goal: 'Get stronger', level: 'Intermediate', daysPerWeek: 3,
    equipment: ['barbell', 'bench', 'pullup_bar', 'cable', 'dumbbell'],
    blurb: 'Three days a week on the big lifts (squat, bench, deadlift and press) to push your numbers up over 12 weeks.',
    phases: [
      { name: 'Weeks 1–4', weeks: 4, style: 'muscle', focus: 'Volume to build a base', days: [BB_A, BB_B, BB_C] },
      { name: 'Weeks 5–8', weeks: 4, style: 'strength', focus: 'Heavier, sets of 3–6', days: [BB_A, BB_B, BB_C] },
      { name: 'Weeks 9–12', weeks: 4, style: 'power', focus: 'Peak: heavy triples, then test', days: [BB_A, BB_B, BB_C] },
    ],
  },
  {
    id: 'lean-machine', name: 'Lean Machine', goal: 'Lose fat', level: 'Intermediate', daysPerWeek: 4,
    equipment: ['kettlebell', 'dumbbell', 'jump_rope'],
    blurb: 'Twelve weeks of kettlebell and dumbbell circuits plus cardio. Keep muscle while the fat comes off.',
    phases: [
      { name: 'Weeks 1–4', weeks: 4, style: 'foundation', focus: 'Learn the swing and circuits', days: [LEAN_A, LEAN_B, LEAN_C, LEAN_D] },
      { name: 'Weeks 5–8', weeks: 4, style: 'burn', focus: 'Shorter rests, more rounds', days: [LEAN_A, LEAN_B, LEAN_C, LEAN_D] },
      { name: 'Weeks 9–12', weeks: 4, style: 'burn', focus: 'Heavier bells, longer cardio', days: [LEAN_A, LEAN_B, LEAN_C, LEAN_D] },
    ],
  },
  {
    id: 'glutes-legs', name: 'Glutes & Legs', goal: 'Build muscle', level: 'Intermediate', daysPerWeek: 4,
    equipment: ['barbell', 'bench', 'machine', 'cable', 'dumbbell', 'band', 'box'],
    blurb: 'Three lower-body days and one upper day a week for 12 weeks, targeting upper and lower glutes.',
    phases: [
      { name: 'Weeks 1–4', weeks: 4, style: 'muscle', focus: 'Feel the glutes working', days: [GLUTE_A, GLUTE_B, GLUTE_C, GLUTE_D] },
      { name: 'Weeks 5–8', weeks: 4, style: 'muscle', focus: 'Add weight every week', days: [GLUTE_A, GLUTE_B, GLUTE_C, GLUTE_D] },
      { name: 'Weeks 9–12', weeks: 4, style: 'strength', focus: 'Heavy hip thrusts and squats', days: [GLUTE_A, GLUTE_B, GLUTE_C, GLUTE_D] },
    ],
  },
  {
    id: 'transformation-30', name: '30-Week Transformation', goal: 'Build muscle', level: 'Intermediate', daysPerWeek: 4,
    equipment: ['barbell', 'bench', 'dumbbell', 'cable', 'machine', 'pullup_bar', 'box', 'medicine_ball'],
    blurb: 'The full journey: foundation, muscle building, strength, a second muscle block, then a power peak.',
    phases: [
      { name: 'Weeks 1–6', weeks: 6, style: 'foundation', focus: 'Technique and work capacity', days: [GYM_UPPER, GYM_LOWER, GYM_PUSH, GYM_PULL_LEGS] },
      { name: 'Weeks 7–14', weeks: 8, style: 'muscle', focus: 'Build size with more volume', days: [GYM_UPPER, GYM_LOWER, GYM_PUSH, GYM_PULL_LEGS] },
      { name: 'Weeks 15–22', weeks: 8, style: 'strength', focus: 'Turn new muscle into strength', days: [GYM_UPPER, GYM_LOWER, GYM_PUSH, GYM_PULL_LEGS] },
      { name: 'Weeks 23–28', weeks: 6, style: 'muscle', focus: 'Second growth block, heavier weights', days: [GYM_UPPER, GYM_LOWER, GYM_PUSH, GYM_PULL_LEGS] },
      { name: 'Weeks 29–30', weeks: 2, style: 'power', focus: 'Peak and test your lifts', days: [GYM_POWER, GYM_LOWER, GYM_UPPER, GYM_PULL_LEGS] },
    ],
  },
  {
    id: 'bodyweight-mastery', name: 'Bodyweight Mastery', goal: 'Bodyweight skills', level: 'Beginner', daysPerWeek: 3,
    equipment: ['pullup_bar', 'bench'],
    blurb: 'From your first push-up to pull-ups, pistols and muscle-ups in 30 weeks with just a bar.',
    phases: [
      { name: 'Weeks 1–10', weeks: 10, style: 'foundation', focus: 'Build up to full push-ups and your first pull-up', days: [CAL1_PUSH, CAL1_PULL, CAL1_LEGS] },
      { name: 'Weeks 11–20', weeks: 10, style: 'muscle', focus: 'Pull-ups, dips and single-leg strength', days: [CAL2_PUSH, CAL2_PULL, CAL2_LEGS] },
      { name: 'Weeks 21–30', weeks: 10, style: 'strength', focus: 'Archer push-ups, pistols, muscle-ups', days: [CAL3_PUSH, CAL3_PULL, CAL3_LEGS] },
    ],
  },
  {
    id: 'fit-for-life', name: 'Fit for Life', goal: 'Stay healthy', level: 'Beginner', daysPerWeek: 3,
    equipment: ['dumbbell', 'band', 'bench', 'cardio_machine'],
    blurb: 'Thirty weeks of gentle, steady strength, balance and mobility for any age. Great for parents and grandparents.',
    phases: [
      { name: 'Weeks 1–10', weeks: 10, style: 'foundation', focus: 'Light weights, good form, daily walks', days: [LIFE_A, LIFE_B, LIFE_C] },
      { name: 'Weeks 11–20', weeks: 10, style: 'foundation', focus: 'A little heavier, longer walks', days: [LIFE_A, LIFE_B, LIFE_C] },
      { name: 'Weeks 21–30', weeks: 10, style: 'muscle', focus: 'Stronger legs and back for everyday life', days: [LIFE_A, LIFE_B, LIFE_C] },
    ],
  },
]

export const findCourse = (id: string | null | undefined) => COURSES.find((c) => c.id === id)

/** Everything a course needs that isn't just your body. */
export const courseNeeds = (c: Course) => c.equipment.filter((e) => e !== 'bodyweight')
