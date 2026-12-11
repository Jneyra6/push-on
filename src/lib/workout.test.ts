import { describe, expect, it } from 'vitest'
import {
  dayStreak, draftToSetRows, friendlyDay, groupSets, summarizeSets, timeAgo, totalVolume, workoutsThisWeek,
  type SetRow,
} from './workout'

const d = (s: string) => new Date(`${s}T18:00:00`)
const set = (exercise: string, n: number, reps: number | null, weight: number | null): SetRow =>
  ({ exercise, set_number: n, reps, weight, unit: 'lb' })

describe('dayStreak', () => {
  const today = d('2026-12-10')
  it('counts days in a row ending today', () => {
    expect(dayStreak([d('2026-12-10'), d('2026-12-09'), d('2026-12-08')], today)).toBe(3)
  })
  it('still counts from yesterday if today has no workout yet', () => {
    expect(dayStreak([d('2026-12-09'), d('2026-12-08')], today)).toBe(2)
  })
  it('breaks on a missed day', () => {
    expect(dayStreak([d('2026-12-10'), d('2026-12-08')], today)).toBe(1)
    expect(dayStreak([d('2026-12-07')], today)).toBe(0)
  })
  it('counts two workouts on one day once', () => {
    expect(dayStreak([d('2026-12-10'), d('2026-12-10')], today)).toBe(1)
  })
  it('crosses month boundaries', () => {
    expect(dayStreak([d('2026-12-01'), d('2026-11-30')], d('2026-12-01'))).toBe(2)
  })
})

describe('workoutsThisWeek', () => {
  it('counts from Monday', () => {
    // 2026-12-10 is a Thursday; Monday is 12-07.
    const dates = [d('2026-12-06'), d('2026-12-07'), d('2026-12-09'), d('2026-12-10')]
    expect(workoutsThisWeek(dates, d('2026-12-10'))).toBe(3)
  })
  it('treats Sunday as the end of the week', () => {
    expect(workoutsThisWeek([d('2026-12-07'), d('2026-12-13')], d('2026-12-13'))).toBe(2)
  })
})

describe('summarizeSets', () => {
  it('uses sets × reps when reps match', () => {
    expect(summarizeSets([set('Squat', 1, 5, 225), set('Squat', 2, 5, 225), set('Squat', 3, 5, 225)]))
      .toBe('3 × 5 @ 225 lb')
  })
  it('lists reps when they differ and shows the top weight', () => {
    expect(summarizeSets([set('Bench', 1, 8, 135), set('Bench', 2, 6, 155)])).toBe('8, 6 reps @ up to 155 lb')
  })
  it('handles bodyweight and empty sets', () => {
    expect(summarizeSets([set('Pull-up', 1, 10, null), set('Pull-up', 2, 10, null)])).toBe('2 × 10')
    expect(summarizeSets([set('Plank', 1, null, null)])).toBe('1 set')
  })
  it('keeps decimals tidy', () => {
    expect(summarizeSets([set('Curl', 1, 12, 27.5)])).toBe('1 × 12 @ 27.5 lb')
  })
})

describe('groupSets and totalVolume', () => {
  const sets = [set('Squat', 1, 5, 200), set('Bench', 3, 5, 100), set('Squat', 2, 5, 200)]
  it('groups by exercise in order', () => {
    expect(groupSets(sets).map((g) => [g.exercise, g.sets.length])).toEqual([['Squat', 2], ['Bench', 1]])
  })
  it('adds reps × weight', () => {
    expect(totalVolume(sets)).toEqual({ lb: 2500, kg: 0 })
  })
})

describe('draftToSetRows', () => {
  const ex = (name: string, sets: [string, string][]) =>
    ({ key: name, name, sets: sets.map(([reps, weight], i) => ({ key: String(i), reps, weight })) })

  it('numbers sets across exercises and skips blank rows', () => {
    const { rows, error } = draftToSetRows([
      ex('Squat', [['5', '225'], ['5', '225'], ['', '']]),
      ex('', [['', '']]),
      ex('Pull-up', [['8', '']]),
    ], 'lb')
    expect(error).toBeNull()
    expect(rows.map((r) => [r.exercise, r.set_number, r.reps, r.weight])).toEqual([
      ['Squat', 1, 5, 225], ['Squat', 2, 5, 225], ['Pull-up', 3, 8, null],
    ])
  })
  it('keeps a named exercise with no numbers as one set', () => {
    expect(draftToSetRows([ex('Yoga', [['', '']])], 'kg').rows).toEqual([
      { exercise: 'Yoga', set_number: 1, reps: null, weight: null, unit: 'kg' },
    ])
  })
  it('explains problems', () => {
    expect(draftToSetRows([], 'lb').error).toBe('Add at least one exercise.')
    expect(draftToSetRows([ex('', [['5', '100']])], 'lb').error).toBe('Give every exercise a name.')
    expect(draftToSetRows([ex('Row', [['5.5', '100']])], 'lb').error).toBe('Check the reps for Row.')
    expect(draftToSetRows([ex('Row', [['5', '-1']])], 'lb').error).toBe('Check the weight for Row.')
  })
})

describe('friendlyDay', () => {
  const today = d('2026-12-10')
  it('says Today and Yesterday', () => {
    expect(friendlyDay(d('2026-12-10'), today)).toBe('Today')
    expect(friendlyDay(d('2026-12-09'), today)).toBe('Yesterday')
  })
})

describe('timeAgo', () => {
  const now = new Date(2026, 11, 11, 18, 0)
  it('says just now, minutes and hours', () => {
    expect(timeAgo(new Date(2026, 11, 11, 17, 59, 40), now)).toBe('Just now')
    expect(timeAgo(new Date(2026, 11, 11, 17, 35), now)).toBe('25m ago')
    expect(timeAgo(new Date(2026, 11, 11, 15, 0), now)).toBe('3h ago')
  })
  it('falls back to the day for older workouts', () => {
    expect(timeAgo(new Date(2026, 11, 10, 9, 0), now)).toBe('Yesterday')
  })
})

describe('summaries for timed moves', () => {
  it('shows seconds for holds and total minutes for cardio', () => {
    const row = (exercise: string, reps: number, n: number) => ({ exercise, set_number: n, reps, weight: null, unit: 'lb' as const })
    expect(summarizeSets([row('Plank', 45, 1), row('Plank', 45, 2)])).toBe('2 × 45 s')
    expect(summarizeSets([row('Run', 20, 1)])).toBe('20 min')
  })
})
