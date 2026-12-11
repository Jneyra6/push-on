import { describe, expect, it } from 'vitest'
import { COURSES, courseSession, courseSessions, courseWeeks, nextSessionIndex } from './courses'
import { EQUIPMENT, LIBRARY, canDo, findExercise, searchLibrary } from './exercises'
import { describeItem, estimateMinutes, targetNumber, validateRoutine } from './routines'
import { EXERCISE_NAMES } from './strength'

describe('exercise dictionary', () => {
  it('has no duplicate names', () => {
    const names = LIBRARY.map((e) => e.name.toLowerCase())
    expect(new Set(names).size).toBe(names.length)
  })
  it('includes every lift the Body tab scores', () => {
    for (const n of EXERCISE_NAMES) expect(findExercise(n), n).toBeDefined()
  })
  it('covers every kind of equipment', () => {
    for (const q of EQUIPMENT) expect(LIBRARY.some((e) => e.equipment.includes(q)), q).toBe(true)
  })
  it('filters by what you have', () => {
    const bandsOnly = searchLibrary({ have: new Set(['band']) })
    expect(bandsOnly.every((e) => canDo(e, new Set(['band'])))).toBe(true)
    expect(bandsOnly.some((e) => e.name === 'Band Row')).toBe(true)
    expect(bandsOnly.some((e) => e.name === 'Push-up')).toBe(true)
    expect(bandsOnly.some((e) => e.name === 'Bench Press')).toBe(false)
  })
  it('searches by words and muscle', () => {
    expect(searchLibrary({ query: 'goblet' }).map((e) => e.name)).toContain('Goblet Squat')
    expect(searchLibrary({ muscle: 'calves' }).every((e) => e.muscles.includes('calves'))).toBe(true)
  })
})

describe('courses', () => {
  it('come in 4, 12 and 30 week lengths', () => {
    const lengths = new Set(COURSES.map(courseWeeks))
    expect([...lengths].sort((a, b) => a - b)).toEqual([4, 12, 30])
  })
  it('only use exercises from the dictionary, and only equipment the course lists', () => {
    for (const c of COURSES) {
      const have = new Set(c.equipment)
      for (let i = 0; i < courseSessions(c); i++) {
        for (const it of courseSession(c, i).items) {
          const ex = findExercise(it.exercise)
          expect(ex, `${c.id}: ${it.exercise}`).toBeDefined()
          expect(canDo(ex!, have), `${c.id} needs gear for ${it.exercise}`).toBe(true)
        }
      }
    }
  })
  it('ramps up through a phase and backs off on deload weeks', () => {
    const c = COURSES.find((x) => x.id === 'barbell-strength')!
    const squat = (week: number) => courseSession(c, (week - 1) * 3).items.find((i) => i.exercise === 'Squat')!
    expect(squat(5).sets).toBeLessThan(squat(7).sets)
    expect(Number(squat(5).reps)).toBeGreaterThan(Number(squat(7).reps))
    expect(courseSession(c, (4 - 1) * 3).deload).toBe(true)
    expect(courseSession(c, (12 - 1) * 3).deload).toBe(false)
  })
  it('labels sessions by week and day', () => {
    const c = COURSES.find((x) => x.id === 'first-steps')!
    const s = courseSession(c, 4)
    expect([s.week, s.day]).toEqual([2, 2])
    expect(s.subtitle).toBe('Week 2 · Day 2 of First Steps')
  })
  it('finds the next session to do', () => {
    const c = COURSES[0]
    expect(nextSessionIndex(c, new Set())).toBe(0)
    expect(nextSessionIndex(c, new Set([0, 1, 3]))).toBe(2)
    expect(nextSessionIndex(c, new Set(Array.from({ length: courseSessions(c) }, (_, i) => i)))).toBeNull()
  })
})

describe('routines', () => {
  it('validates names, sets and reps', () => {
    const ok = { exercise: 'Squat', sets: 3, reps: '8-12', rest: 90 }
    expect(validateRoutine('Leg day', [ok])).toBeNull()
    expect(validateRoutine('', [ok])).toMatch(/name/)
    expect(validateRoutine('Leg day', [])).toMatch(/at least one/)
    expect(validateRoutine('Leg day', [{ ...ok, reps: 'lots' }])).toMatch(/should look like/)
    expect(validateRoutine('Leg day', [{ ...ok, reps: 'max' }])).toBeNull()
    expect(validateRoutine('Leg day', [{ ...ok, sets: 0 }])).toMatch(/sets/)
  })
  it('describes targets with the right unit', () => {
    expect(describeItem({ exercise: 'Plank', sets: 3, reps: '45', rest: 30 })).toBe('3 × 45 s')
    expect(describeItem({ exercise: 'Run', sets: 1, reps: '20', rest: 0 })).toBe('20 min')
    expect(describeItem({ exercise: 'Squat', sets: 5, reps: '5', rest: 180 })).toBe('5 × 5')
  })
  it('reads the number to pre-fill and estimates time', () => {
    expect(targetNumber('8-12')).toBe(8)
    expect(targetNumber('max')).toBeNull()
    expect(estimateMinutes([{ exercise: 'Run', sets: 1, reps: '30', rest: 0 }])).toBe(30)
  })
})
