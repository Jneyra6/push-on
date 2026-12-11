/**
 * Strength scoring: turns logged sets into a 0–100 score per exercise, per muscle and overall.
 *
 * Method (a common, published approach; numbers are Push On's own approximations):
 *   1. Estimate a one-rep max from each set (Epley: weight × (1 + reps / 30)).
 *   2. Divide by bodyweight, so a 150 lb and a 250 lb lifter are compared fairly.
 *   3. Compare the ratio to strength standards for that exercise (separate for men and women):
 *      beginner → 20, novice → 40, intermediate → 60, advanced → 80, elite → 100.
 *      Bodyweight moves (pull-ups, push-ups…) use max reps instead.
 *   4. A muscle's score is its best exercise score, scaled by how much that exercise works it.
 *      Chest and glutes are split into sections (upper/middle/lower chest, upper/lower glutes); each
 *      section is scored from the lifts that target it, and the muscle's score is the sections' average.
 *   5. The overall score is the average of the twelve main muscles (untrained muscles count as 0),
 *      so a balanced body scores higher than one huge lift.
 */
import type { SetRow, Unit } from './workout'

export type Sex = 'male' | 'female'

export const MUSCLES = [
  'chest', 'shoulders', 'traps', 'lats', 'biceps', 'triceps', 'forearms',
  'abs', 'glutes', 'quads', 'hamstrings', 'calves',
] as const
export type Muscle = (typeof MUSCLES)[number]

export const MUSCLE_LABEL: Record<Muscle, string> = {
  chest: 'Chest', shoulders: 'Shoulders', traps: 'Traps', lats: 'Back', biceps: 'Biceps',
  triceps: 'Triceps', forearms: 'Forearms', abs: 'Abs & core', glutes: 'Glutes', quads: 'Quads',
  hamstrings: 'Hamstrings', calves: 'Calves',
}

/** Sections of the bigger muscles. Different lifts hit different parts (incline → upper chest, dips → lower). */
export const SECTIONS_OF = {
  chest: ['upper_chest', 'mid_chest', 'lower_chest'],
  shoulders: ['front_delts', 'side_delts', 'rear_delts'],
  abs: ['upper_abs', 'lower_abs', 'obliques'],
  lats: ['lats_main', 'lower_back'],
  glutes: ['upper_glutes', 'lower_glutes'],
} as const satisfies Partial<Record<Muscle, readonly string[]>>
export type Section = (typeof SECTIONS_OF)[keyof typeof SECTIONS_OF][number]
export const SECTIONS: Section[] = Object.values(SECTIONS_OF).flat()
export const SECTION_LABEL: Record<Section, string> = {
  upper_chest: 'Upper chest', mid_chest: 'Middle chest', lower_chest: 'Lower chest',
  front_delts: 'Front delts', side_delts: 'Side delts', rear_delts: 'Rear delts',
  upper_abs: 'Upper abs', lower_abs: 'Lower abs', obliques: 'Obliques',
  lats_main: 'Lats', lower_back: 'Lower back',
  upper_glutes: 'Upper glutes', lower_glutes: 'Lower glutes',
}
/** Short names for the rows under each muscle in the breakdown. */
export const SECTION_SHORT: Record<Section, string> = {
  upper_chest: 'Upper', mid_chest: 'Middle', lower_chest: 'Lower',
  front_delts: 'Front', side_delts: 'Side', rear_delts: 'Rear',
  upper_abs: 'Upper', lower_abs: 'Lower', obliques: 'Obliques',
  lats_main: 'Lats', lower_back: 'Lower back',
  upper_glutes: 'Upper', lower_glutes: 'Lower',
}
export const MUSCLE_OF_SECTION = Object.fromEntries(
  Object.entries(SECTIONS_OF).flatMap(([m, list]) => list.map((sec) => [sec, m])),
) as Record<Section, Muscle>
const sectionsOf = (m: Muscle): readonly Section[] => (SECTIONS_OF as Partial<Record<Muscle, readonly Section[]>>)[m] ?? []

/** Anything the body map can show: a whole muscle or one section of it. */
export type Region = Muscle | Section
export const isSection = (r: Region): r is Section => r in SECTION_LABEL
export const regionLabel = (r: Region) => (isSection(r) ? SECTION_LABEL[r] : MUSCLE_LABEL[r])

/** Five benchmarks: beginner, novice, intermediate, advanced, elite. */
type Benchmarks = [number, number, number, number, number]

interface ExerciseInfo {
  name: string
  aliases: string[]
  /** 'ratio': 1RM ÷ bodyweight. 'perDumbbell': same, but the weight is one dumbbell. 'reps': bodyweight reps. */
  kind: 'ratio' | 'perDumbbell' | 'reps'
  male: Benchmarks
  female: Benchmarks
  muscles: Partial<Record<Muscle, number>>
  /**
   * How much each section is hit, 0–1. If a lift names any section of a muscle, the ones it leaves out get 0;
   * if it names none, every section of that muscle gets the full share.
   */
  focus?: Partial<Record<Section, number>>
}

export const EXERCISES: ExerciseInfo[] = [
  { name: 'Bench Press', aliases: ['bench', 'barbell bench', 'flat bench', 'barbell bench press'], kind: 'ratio',
    male: [0.5, 0.75, 1.0, 1.5, 2.0], female: [0.25, 0.5, 0.75, 1.0, 1.5],
    muscles: { chest: 1, triceps: 0.6, shoulders: 0.6 }, focus: { front_delts: 1, side_delts: 0.3, rear_delts: 0.1, upper_chest: 0.7, mid_chest: 1, lower_chest: 0.8 } },
  { name: 'Incline Bench Press', aliases: ['incline bench', 'incline press'], kind: 'ratio',
    male: [0.4, 0.65, 0.85, 1.2, 1.6], female: [0.2, 0.4, 0.6, 0.85, 1.2],
    muscles: { chest: 1, shoulders: 0.7, triceps: 0.5 }, focus: { front_delts: 1, side_delts: 0.3, rear_delts: 0.1, upper_chest: 1, mid_chest: 0.75, lower_chest: 0.4 } },
  { name: 'Dumbbell Bench Press', aliases: ['db bench', 'dumbbell bench', 'db bench press', 'dumbbell press'], kind: 'perDumbbell',
    male: [0.2, 0.35, 0.5, 0.7, 0.9], female: [0.1, 0.2, 0.3, 0.45, 0.6],
    muscles: { chest: 1, triceps: 0.5, shoulders: 0.6 }, focus: { front_delts: 1, side_delts: 0.3, rear_delts: 0.1, upper_chest: 0.7, mid_chest: 1, lower_chest: 0.8 } },
  { name: 'Incline Dumbbell Press', aliases: ['incline db press', 'incline dumbbell bench', 'incline db bench'], kind: 'perDumbbell',
    male: [0.15, 0.3, 0.42, 0.6, 0.8], female: [0.08, 0.17, 0.26, 0.38, 0.52],
    muscles: { chest: 1, shoulders: 0.7, triceps: 0.4 }, focus: { front_delts: 1, side_delts: 0.3, rear_delts: 0.1, upper_chest: 1, mid_chest: 0.75, lower_chest: 0.4 } },
  { name: 'Decline Bench Press', aliases: ['decline bench', 'decline press'], kind: 'ratio',
    male: [0.5, 0.8, 1.05, 1.55, 2.05], female: [0.25, 0.5, 0.8, 1.05, 1.55],
    muscles: { chest: 1, triceps: 0.6, shoulders: 0.4 }, focus: { front_delts: 1, side_delts: 0.2, rear_delts: 0.1, upper_chest: 0.35, mid_chest: 0.8, lower_chest: 1 } },
  { name: 'Squat', aliases: ['back squat', 'barbell squat', 'squats'], kind: 'ratio',
    male: [0.75, 1.25, 1.5, 2.25, 2.75], female: [0.5, 0.75, 1.25, 1.75, 2.25],
    muscles: { lats: 0.5, quads: 1, glutes: 0.8, hamstrings: 0.4, abs: 0.3 }, focus: { lower_back: 1, lower_glutes: 1, upper_glutes: 0.6 } },
  { name: 'Front Squat', aliases: [], kind: 'ratio',
    male: [0.6, 1.0, 1.25, 1.75, 2.25], female: [0.4, 0.6, 1.0, 1.4, 1.8],
    muscles: { quads: 1, glutes: 0.6, abs: 0.4 }, focus: { lower_glutes: 1, upper_glutes: 0.5 } },
  { name: 'Deadlift', aliases: ['conventional deadlift', 'deadlifts', 'barbell deadlift'], kind: 'ratio',
    male: [1.0, 1.5, 2.0, 2.5, 3.0], female: [0.5, 1.0, 1.25, 1.75, 2.5],
    muscles: { hamstrings: 1, glutes: 1, lats: 1, traps: 0.6, forearms: 0.6, quads: 0.4 }, focus: { lats_main: 0.5, lower_back: 1, lower_glutes: 1, upper_glutes: 0.6 } },
  { name: 'Romanian Deadlift', aliases: ['rdl', 'romanian deadlifts', 'stiff leg deadlift'], kind: 'ratio',
    male: [0.6, 1.0, 1.4, 1.9, 2.4], female: [0.4, 0.7, 1.0, 1.4, 1.9],
    muscles: { lats: 1, hamstrings: 1, glutes: 0.8, forearms: 0.4 }, focus: { lats_main: 0.2, lower_back: 0.9, lower_glutes: 1, upper_glutes: 0.5 } },
  { name: 'Hip Thrust', aliases: ['barbell hip thrust', 'hip thrusts', 'glute bridge'], kind: 'ratio',
    male: [0.75, 1.25, 1.75, 2.5, 3.25], female: [0.5, 1.0, 1.5, 2.25, 3.0],
    muscles: { glutes: 1, hamstrings: 0.5 }, focus: { lower_glutes: 1, upper_glutes: 0.75 } },
  { name: 'Leg Press', aliases: [], kind: 'ratio',
    male: [1.0, 2.0, 2.75, 3.75, 4.75], female: [0.75, 1.5, 2.25, 3.0, 4.0],
    muscles: { quads: 1, glutes: 0.6 }, focus: { lower_glutes: 1, upper_glutes: 0.4 } },
  { name: 'Bulgarian Split Squat', aliases: ['split squat', 'split squats', 'bulgarian split squats'], kind: 'perDumbbell',
    male: [0.15, 0.3, 0.45, 0.65, 0.85], female: [0.08, 0.18, 0.3, 0.45, 0.6],
    muscles: { glutes: 1, quads: 0.9, hamstrings: 0.3 }, focus: { upper_glutes: 1, lower_glutes: 0.8 } },
  { name: 'Lunge', aliases: ['lunges', 'walking lunge', 'walking lunges', 'dumbbell lunge', 'dumbbell lunges'], kind: 'perDumbbell',
    male: [0.1, 0.2, 0.35, 0.5, 0.7], female: [0.05, 0.12, 0.22, 0.35, 0.5],
    muscles: { quads: 1, glutes: 0.8 }, focus: { upper_glutes: 0.9, lower_glutes: 0.8 } },
  { name: 'Hip Abduction', aliases: ['hip abductor', 'abductor', 'abduction machine', 'cable abduction', 'abductions'], kind: 'ratio',
    male: [0.4, 0.7, 1.0, 1.4, 1.8], female: [0.3, 0.55, 0.8, 1.15, 1.5],
    muscles: { glutes: 1 }, focus: { upper_glutes: 1, lower_glutes: 0.3 } },
  { name: 'Overhead Press', aliases: ['ohp', 'military press', 'shoulder press', 'standing press', 'barbell overhead press'], kind: 'ratio',
    male: [0.35, 0.55, 0.8, 1.05, 1.35], female: [0.2, 0.35, 0.5, 0.75, 1.0],
    muscles: { shoulders: 1, triceps: 0.6, traps: 0.4 }, focus: { front_delts: 1, side_delts: 0.7, rear_delts: 0.3 } },
  { name: 'Dumbbell Shoulder Press', aliases: ['db shoulder press', 'dumbbell overhead press', 'seated dumbbell press'], kind: 'perDumbbell',
    male: [0.15, 0.25, 0.4, 0.55, 0.7], female: [0.08, 0.15, 0.22, 0.32, 0.45],
    muscles: { shoulders: 1, triceps: 0.5 }, focus: { front_delts: 1, side_delts: 0.75, rear_delts: 0.3 } },
  { name: 'Lateral Raise', aliases: ['lateral raises', 'side raise', 'dumbbell lateral raise'], kind: 'perDumbbell',
    male: [0.05, 0.1, 0.15, 0.25, 0.35], female: [0.03, 0.06, 0.1, 0.15, 0.22],
    muscles: { shoulders: 1 }, focus: { side_delts: 1, front_delts: 0.35, rear_delts: 0.35 } },
  { name: 'Rear Delt Fly', aliases: ['reverse fly', 'rear delt flyes', 'reverse flyes', 'rear fly', 'bent over fly'], kind: 'perDumbbell',
    male: [0.04, 0.08, 0.13, 0.2, 0.28], female: [0.02, 0.05, 0.08, 0.12, 0.18],
    muscles: { shoulders: 1, traps: 0.4 }, focus: { rear_delts: 1, side_delts: 0.4 } },
  { name: 'Face Pull', aliases: ['face pulls', 'cable face pull'], kind: 'ratio',
    male: [0.2, 0.35, 0.5, 0.7, 0.9], female: [0.12, 0.22, 0.32, 0.45, 0.6],
    muscles: { shoulders: 1, traps: 0.5 }, focus: { rear_delts: 1, side_delts: 0.5 } },
  { name: 'Barbell Row', aliases: ['bent over row', 'row', 'rows', 'pendlay row'], kind: 'ratio',
    male: [0.5, 0.75, 1.0, 1.5, 1.75], female: [0.25, 0.4, 0.65, 0.9, 1.2],
    muscles: { shoulders: 0.6, lats: 1, traps: 0.6, biceps: 0.5, forearms: 0.4 }, focus: { rear_delts: 1, side_delts: 0.3, lats_main: 1, lower_back: 0.4 } },
  { name: 'Dumbbell Row', aliases: ['db row', 'one arm row', 'single arm row'], kind: 'perDumbbell',
    male: [0.2, 0.35, 0.55, 0.75, 1.0], female: [0.1, 0.2, 0.3, 0.45, 0.6],
    muscles: { shoulders: 0.6, lats: 1, biceps: 0.5, traps: 0.4 }, focus: { rear_delts: 1, side_delts: 0.3, lats_main: 1, lower_back: 0.15 } },
  { name: 'Seated Cable Row', aliases: ['cable row', 'seated row'], kind: 'ratio',
    male: [0.5, 0.75, 1.0, 1.4, 1.75], female: [0.3, 0.5, 0.7, 1.0, 1.3],
    muscles: { shoulders: 0.6, lats: 1, traps: 0.6, biceps: 0.5 }, focus: { rear_delts: 1, side_delts: 0.3, lats_main: 1, lower_back: 0.2 } },
  { name: 'Lat Pulldown', aliases: ['pulldown', 'lat pull down', 'pull down'], kind: 'ratio',
    male: [0.5, 0.75, 1.0, 1.25, 1.6], female: [0.3, 0.5, 0.7, 0.95, 1.2],
    muscles: { lats: 1, biceps: 0.6 }, focus: { lats_main: 1 } },
  { name: 'Pull-up', aliases: ['pullup', 'pull ups', 'pullups', 'pull-ups'], kind: 'reps',
    male: [1, 5, 10, 18, 25], female: [0.5, 1, 4, 9, 14],
    muscles: { lats: 1, biceps: 0.6, forearms: 0.5 }, focus: { lats_main: 1 } },
  { name: 'Chin-up', aliases: ['chinup', 'chin ups', 'chinups', 'chin-ups'], kind: 'reps',
    male: [1, 6, 12, 20, 28], female: [0.5, 2, 5, 10, 16],
    muscles: { lats: 0.9, biceps: 0.8, forearms: 0.4 }, focus: { lats_main: 1 } },
  { name: 'Dumbbell Curl', aliases: ['db curl', 'curl', 'curls', 'bicep curl', 'biceps curl', 'hammer curl'], kind: 'perDumbbell',
    male: [0.1, 0.2, 0.3, 0.45, 0.6], female: [0.05, 0.1, 0.18, 0.28, 0.38],
    muscles: { biceps: 1, forearms: 0.5 } },
  { name: 'Barbell Curl', aliases: ['ez bar curl', 'ez curl'], kind: 'ratio',
    male: [0.2, 0.4, 0.6, 0.85, 1.15], female: [0.1, 0.2, 0.35, 0.5, 0.7],
    muscles: { biceps: 1, forearms: 0.5 } },
  { name: 'Tricep Pushdown', aliases: ['triceps pushdown', 'pushdown', 'cable pushdown', 'tricep extension'], kind: 'ratio',
    male: [0.25, 0.45, 0.65, 0.9, 1.2], female: [0.15, 0.25, 0.4, 0.6, 0.8],
    muscles: { triceps: 1 } },
  { name: 'Dip', aliases: ['dips', 'tricep dips', 'parallel bar dip'], kind: 'reps',
    male: [2, 8, 15, 25, 35], female: [0.5, 2, 6, 12, 20],
    muscles: { triceps: 1, chest: 0.7, shoulders: 0.4 }, focus: { front_delts: 1, side_delts: 0.2, rear_delts: 0.1, upper_chest: 0.3, mid_chest: 0.6, lower_chest: 1 } },
  { name: 'Push-up', aliases: ['pushup', 'push ups', 'pushups', 'push-ups'], kind: 'reps',
    male: [5, 15, 30, 50, 70], female: [2, 8, 18, 32, 48],
    muscles: { chest: 1, triceps: 0.6, shoulders: 0.5, abs: 0.3 }, focus: { front_delts: 1, side_delts: 0.3, rear_delts: 0.1, upper_chest: 0.6, mid_chest: 1, lower_chest: 0.75 } },
  { name: 'Back Extension', aliases: ['back extensions', 'hyperextension', 'hyperextensions', 'roman chair'], kind: 'reps',
    male: [5, 12, 20, 30, 40], female: [3, 8, 15, 25, 35],
    muscles: { lats: 1, glutes: 0.5, hamstrings: 0.5 }, focus: { lower_back: 1, lower_glutes: 1 } },
  { name: 'Russian Twist', aliases: ['russian twists', 'oblique twist', 'seated twist'], kind: 'reps',
    male: [10, 25, 40, 60, 80], female: [8, 20, 35, 50, 70],
    muscles: { abs: 1 }, focus: { obliques: 1, upper_abs: 0.5, lower_abs: 0.4 } },
  { name: 'Leg Extension', aliases: ['leg extensions'], kind: 'ratio',
    male: [0.5, 0.8, 1.15, 1.6, 2.1], female: [0.3, 0.5, 0.8, 1.15, 1.5],
    muscles: { quads: 1 } },
  { name: 'Leg Curl', aliases: ['leg curls', 'hamstring curl', 'lying leg curl', 'seated leg curl'], kind: 'ratio',
    male: [0.4, 0.6, 0.85, 1.15, 1.5], female: [0.25, 0.4, 0.6, 0.85, 1.1],
    muscles: { hamstrings: 1 } },
  { name: 'Calf Raise', aliases: ['calf raises', 'standing calf raise', 'seated calf raise'], kind: 'ratio',
    male: [0.75, 1.25, 1.75, 2.5, 3.25], female: [0.5, 0.9, 1.3, 1.9, 2.5],
    muscles: { calves: 1 } },
  { name: 'Shrug', aliases: ['shrugs', 'barbell shrug', 'dumbbell shrug'], kind: 'ratio',
    male: [0.75, 1.0, 1.5, 2.0, 2.75], female: [0.4, 0.7, 1.0, 1.4, 1.9],
    muscles: { traps: 1, forearms: 0.5 } },
  { name: 'Sit-up', aliases: ['situp', 'sit ups', 'situps', 'crunch', 'crunches'], kind: 'reps',
    male: [10, 25, 40, 60, 80], female: [8, 20, 35, 50, 70],
    muscles: { abs: 1 }, focus: { upper_abs: 1, lower_abs: 0.6, obliques: 0.5 } },
  { name: 'Hanging Leg Raise', aliases: ['leg raise', 'leg raises', 'hanging leg raises', 'toes to bar'], kind: 'reps',
    male: [2, 6, 12, 20, 28], female: [1, 4, 8, 14, 20],
    muscles: { abs: 1, forearms: 0.3 }, focus: { lower_abs: 1, upper_abs: 0.6, obliques: 0.5 } },
]

export const EXERCISE_NAMES = EXERCISES.map((e) => e.name)

const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
const LOOKUP = new Map<string, ExerciseInfo>()
for (const ex of EXERCISES) for (const n of [ex.name, ...ex.aliases]) LOOKUP.set(normalize(n), ex)

export function findExercise(name: string): ExerciseInfo | undefined {
  return LOOKUP.get(normalize(name))
}

export const toKg = (w: number, unit: Unit) => (unit === 'kg' ? w : w * 0.45359237)

/** Epley estimate. Sets above 12 reps are capped at 12, where the estimate stops being reliable. */
export function estimateOneRepMax(weight: number, reps: number): number {
  if (reps <= 0 || weight <= 0) return 0
  if (reps === 1) return weight
  return weight * (1 + Math.min(reps, 12) / 30)
}

/** Map a value onto 0–100 using five benchmarks (20, 40, 60, 80, 100), linear in between. */
export function benchmarkScore(value: number, b: Benchmarks): number {
  if (value <= 0) return 0
  const points: [number, number][] = [[0, 0], [b[0], 20], [b[1], 40], [b[2], 60], [b[3], 80], [b[4], 100]]
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1]
    const [x1, y1] = points[i]
    if (value <= x1) return x1 === x0 ? y1 : y0 + ((value - x0) / (x1 - x0)) * (y1 - y0)
  }
  return 100
}

function benchmarksFor(ex: ExerciseInfo, sex: Sex | null): Benchmarks {
  if (sex) return ex[sex]
  return ex.male.map((m, i) => (m + ex.female[i]) / 2) as Benchmarks
}

/** Score one set of a known exercise (0–100), or 0 if it can't be scored. */
export function scoreSet(ex: ExerciseInfo, set: SetRow, bodyweightKg: number, sex: Sex | null): number {
  const reps = set.reps ?? 0
  if (reps <= 0 || bodyweightKg <= 0) return 0
  const b = benchmarksFor(ex, sex)
  const weightKg = set.weight ? toKg(set.weight, set.unit) : 0
  if (ex.kind === 'reps') {
    // Added weight (weighted pull-ups, dips) counts as extra reps at the same estimated strength.
    const effectiveReps = weightKg > 0
      ? (estimateOneRepMax(bodyweightKg + weightKg, reps) / bodyweightKg - 1) * 30
      : reps
    return benchmarkScore(effectiveReps, b)
  }
  if (weightKg <= 0) return 0
  return benchmarkScore(estimateOneRepMax(weightKg, reps) / bodyweightKg, b)
}

export interface ExerciseBest {
  exercise: string
  score: number
  set: SetRow
}

export interface StrengthProfile {
  overall: number
  muscles: Record<Muscle, { score: number; from: ExerciseBest | null }>
  sections: Record<Section, { score: number; from: ExerciseBest | null }>
  exercises: ExerciseBest[]
  unrecognized: string[]
}

/** Score everything a person has logged. */
export function strengthProfile(sets: SetRow[], bodyweightKg: number | null, sex: Sex | null): StrengthProfile {
  const best = new Map<string, ExerciseBest>()
  const unrecognized = new Set<string>()
  for (const s of sets) {
    const ex = findExercise(s.exercise)
    if (!ex) { unrecognized.add(s.exercise.trim()); continue }
    if (!bodyweightKg) continue
    const score = scoreSet(ex, s, bodyweightKg, sex)
    const prev = best.get(ex.name)
    if (score > 0 && (!prev || score > prev.score)) best.set(ex.name, { exercise: ex.name, score, set: s })
  }

  const muscles = Object.fromEntries(MUSCLES.map((m) => [m, { score: 0, from: null }])) as StrengthProfile['muscles']
  const sections = Object.fromEntries(SECTIONS.map((sec) => [sec, { score: 0, from: null }])) as StrengthProfile['sections']
  for (const b of best.values()) {
    const ex = findExercise(b.exercise)!
    for (const [m, involvement] of Object.entries(ex.muscles) as [Muscle, number][]) {
      const parts = sectionsOf(m)
      if (parts.length === 0) {
        const s = b.score * involvement
        if (s > muscles[m].score) muscles[m] = { score: s, from: b }
        continue
      }
      // If the lift names any section of this muscle, unnamed sections get nothing; otherwise all get a full share.
      const named = parts.some((sec) => ex.focus?.[sec] !== undefined)
      for (const sec of parts) {
        const s = b.score * involvement * (named ? ex.focus?.[sec] ?? 0 : 1)
        if (s > sections[sec].score) sections[sec] = { score: s, from: b }
      }
    }
  }
  // A sectioned muscle is the average of its sections, so training every angle is what raises it.
  for (const [m, parts] of Object.entries(SECTIONS_OF) as [Muscle, readonly Section[]][]) {
    const score = parts.reduce((sum, sec) => sum + sections[sec].score, 0) / parts.length
    const top = parts.map((sec) => sections[sec]).sort((a, b) => b.score - a.score)[0]
    muscles[m] = { score, from: top.from }
  }
  const overall = MUSCLES.reduce((sum, m) => sum + muscles[m].score, 0) / MUSCLES.length
  return {
    overall,
    muscles,
    sections,
    exercises: [...best.values()].sort((a, b) => b.score - a.score),
    unrecognized: [...unrecognized].filter(Boolean).sort(),
  }
}

/** Push On's own level names. */
export const LEVELS = [
  // Colors from the Push On design direction. The level name is always shown with the color.
  { name: 'Untrained', min: 0, color: '#64748b' },
  { name: 'Rookie', min: 1, color: '#38bdf8' },
  { name: 'Builder', min: 20, color: '#22c55e' },
  { name: 'Solid', min: 40, color: '#a3d977' },
  { name: 'Strong', min: 60, color: '#facc15' },
  { name: 'Powerhouse', min: 80, color: '#fb923c' },
  { name: 'Peak', min: 95, color: '#f472b6' },
] as const

export function levelFor(score: number) {
  let level: (typeof LEVELS)[number] = LEVELS[0]
  for (const l of LEVELS) if (score >= l.min) level = l
  return level
}

/** Where a person places among a group for one score: 1 = best. Ties share a place. */
export function crewPlace(myScore: number, allScores: number[]): { place: number; of: number } {
  const ranked = allScores.filter((s) => s > 0)
  if (myScore <= 0) return { place: 0, of: ranked.length }
  return { place: ranked.filter((s) => s > myScore + 1e-9).length + 1, of: ranked.length }
}

/** The level of a single workout: its best-scoring lift. 0 when nothing in it can be scored. */
export function workoutScore(sets: SetRow[], bodyweightKg: number | null, sex: Sex | null): number {
  return strengthProfile(sets, bodyweightKg, sex).exercises[0]?.score ?? 0
}

/** Score of a muscle or a section. */
export function regionScore(p: StrengthProfile, r: Region): number {
  return isSection(r) ? p.sections[r].score : p.muscles[r].score
}
