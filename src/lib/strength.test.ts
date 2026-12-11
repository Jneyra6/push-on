import { describe, expect, it } from 'vitest'
import {
  benchmarkScore, crewPlace, estimateOneRepMax, findExercise, levelFor, MUSCLES, scoreSet, strengthProfile, toKg,
} from './strength'
import type { SetRow } from './workout'

const set = (exercise: string, reps: number | null, weight: number | null, unit: 'lb' | 'kg' = 'lb'): SetRow =>
  ({ exercise, set_number: 1, reps, weight, unit })
const BW = toKg(200, 'lb')

describe('estimateOneRepMax', () => {
  it('uses Epley and keeps singles as-is', () => {
    expect(estimateOneRepMax(100, 1)).toBe(100)
    expect(estimateOneRepMax(100, 10)).toBeCloseTo(133.33, 1)
  })
  it('caps high-rep sets at 12 reps', () => {
    expect(estimateOneRepMax(100, 30)).toBeCloseTo(estimateOneRepMax(100, 12))
  })
  it('ignores empty sets', () => {
    expect(estimateOneRepMax(0, 5)).toBe(0)
    expect(estimateOneRepMax(100, 0)).toBe(0)
  })
})

describe('benchmarkScore', () => {
  const b: [number, number, number, number, number] = [0.5, 0.75, 1, 1.5, 2]
  it('hits each benchmark exactly', () => {
    expect(benchmarkScore(0.5, b)).toBe(20)
    expect(benchmarkScore(1, b)).toBe(60)
    expect(benchmarkScore(2, b)).toBe(100)
  })
  it('interpolates and caps', () => {
    expect(benchmarkScore(1.25, b)).toBe(70)
    expect(benchmarkScore(0.25, b)).toBe(10)
    expect(benchmarkScore(5, b)).toBe(100)
    expect(benchmarkScore(0, b)).toBe(0)
  })
})

describe('findExercise', () => {
  it('matches names and nicknames loosely', () => {
    expect(findExercise('bench')?.name).toBe('Bench Press')
    expect(findExercise('  OHP ')?.name).toBe('Overhead Press')
    expect(findExercise('Pull Ups')?.name).toBe('Pull-up')
    expect(findExercise('Zumba')).toBeUndefined()
  })
})

describe('scoreSet', () => {
  const bench = findExercise('Bench Press')!
  it('bodyweight bench for a single is intermediate for men (60)', () => {
    expect(scoreSet(bench, set('Bench Press', 1, 200), BW, 'male')).toBeCloseTo(60)
  })
  it('the same lift scores higher on women’s standards', () => {
    expect(scoreSet(bench, set('Bench Press', 1, 200), BW, 'female')).toBeCloseTo(80)
  })
  it('kg and lb give the same score', () => {
    expect(scoreSet(bench, set('Bench Press', 1, toKg(200, 'lb'), 'kg'), BW, 'male')).toBeCloseTo(60)
  })
  it('scores pull-ups by reps, and counts added weight as extra reps', () => {
    const pull = findExercise('Pull-up')!
    expect(scoreSet(pull, set('Pull-up', 10, null), BW, 'male')).toBe(60)
    expect(scoreSet(pull, set('Pull-up', 10, 45), BW, 'male')).toBeGreaterThan(60)
  })
  it('needs reps and a bodyweight', () => {
    expect(scoreSet(bench, set('Bench Press', null, 200), BW, 'male')).toBe(0)
    expect(scoreSet(bench, set('Bench Press', 5, 200), 0, 'male')).toBe(0)
  })
})

describe('strengthProfile', () => {
  const sets = [
    set('Bench Press', 1, 200), set('bench', 5, 150), set('Squat', 5, 225), set('Pull-up', 10, null),
    set('Zumba', 1, null),
  ]
  const p = strengthProfile(sets, BW, 'male')

  it('keeps the best set per exercise', () => {
    expect(p.exercises.find((e) => e.exercise === 'Bench Press')?.score).toBeCloseTo(60)
  })
  it('flat bench hits the middle chest hardest; triceps get a share', () => {
    expect(p.sections.mid_chest.score).toBeCloseTo(60)
    expect(p.sections.upper_chest.score).toBeCloseTo(42)
    expect(p.sections.lower_chest.score).toBeCloseTo(48)
    expect(p.muscles.triceps.score).toBeCloseTo(36)
  })
  it('chest is the average of its three sections', () => {
    expect(p.muscles.chest.score).toBeCloseTo((60 + 42 + 48) / 3)
    expect(p.muscles.chest.from?.exercise).toBe('Bench Press')
  })
  it('incline and decline fill in the upper and lower chest', () => {
    const q = strengthProfile([...sets, set('Incline Bench Press', 1, 170), set('Decline Bench Press', 1, 210)], BW, 'male')
    expect(q.sections.upper_chest.from?.exercise).toBe('Incline Bench Press')
    expect(q.sections.lower_chest.from?.exercise).toBe('Decline Bench Press')
    expect(q.muscles.chest.score).toBeGreaterThan(p.muscles.chest.score)
  })
  it('pressing builds front delts; lateral raises side delts; rows rear delts', () => {
    const press = strengthProfile([set('Overhead Press', 1, 160)], BW, 'male')
    expect(press.sections.front_delts.score).toBeGreaterThan(press.sections.side_delts.score)
    const raise = strengthProfile([set('Lateral Raise', 10, 30)], BW, 'male')
    expect(raise.sections.side_delts.score).toBeGreaterThan(raise.sections.front_delts.score)
    const row = strengthProfile([set('Barbell Row', 5, 185)], BW, 'male')
    expect(row.sections.rear_delts.score).toBeGreaterThan(0)
    expect(row.sections.front_delts.score).toBe(0)
  })
  it('pull-ups build the lats but not the lower back; deadlifts build the lower back', () => {
    expect(p.sections.lats_main.score).toBeCloseTo(60)
    const dl = strengthProfile([set('Deadlift', 1, 400)], BW, 'male')
    expect(dl.sections.lower_back.score).toBeGreaterThan(dl.sections.lats_main.score)
  })
  it('russian twists hit the obliques hardest', () => {
    const q = strengthProfile([set('Russian Twist', 40, null)], BW, 'male')
    expect(q.sections.obliques.score).toBeGreaterThan(q.sections.upper_abs.score)
  })
  it('hip abduction works the upper glutes more than the lower', () => {
    const q = strengthProfile([set('Hip Abduction', 10, 150)], BW, 'male')
    expect(q.sections.upper_glutes.score).toBeGreaterThan(q.sections.lower_glutes.score)
    expect(q.muscles.glutes.score).toBeCloseTo((q.sections.upper_glutes.score + q.sections.lower_glutes.score) / 2)
  })
  it('a muscle takes the best of its exercises', () => {
    // Biceps: pull-up 60 × 0.6 = 36 is the only source.
    expect(p.muscles.biceps.score).toBeCloseTo(36)
    expect(p.muscles.calves.score).toBe(0)
  })
  it('overall averages all twelve muscles', () => {
    const avg = MUSCLES.reduce((s, m) => s + p.muscles[m].score, 0) / 12
    expect(p.overall).toBeCloseTo(avg)
  })
  it('lists exercises it could not score', () => {
    expect(p.unrecognized).toEqual(['Zumba'])
  })
  it('scores nothing without a bodyweight, but still finds unknown names', () => {
    const none = strengthProfile(sets, null, 'male')
    expect(none.overall).toBe(0)
    expect(none.unrecognized).toEqual(['Zumba'])
  })
})

describe('levels and crew place', () => {
  it('names levels', () => {
    expect(levelFor(0).name).toBe('Untrained')
    expect(levelFor(10).name).toBe('Rookie')
    expect(levelFor(60).name).toBe('Strong')
    expect(levelFor(99).name).toBe('Peak')
  })
  it('ranks within the crew, sharing ties', () => {
    expect(crewPlace(50, [80, 50, 50, 20])).toEqual({ place: 2, of: 4 })
    expect(crewPlace(80, [80, 50, 0])).toEqual({ place: 1, of: 2 })
    expect(crewPlace(0, [80, 50])).toEqual({ place: 0, of: 2 })
  })
})
