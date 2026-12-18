import { describe, expect, it } from 'vitest'
import { projectWorkoutEnergy } from './energy-projection.js'
import { MAX_HOURS } from './active-energy.js'

const now = new Date(2026, 11, 18, 18, 30).getTime()
const start = now - 30 * 60000
const S = { unit: 'kg', bodyweight: [], workouts: [] }
const cardio = (sets) => ({ id: '3666', target: { mode: 'cardio' }, sets })
const active = (entries) => ({ id: 'w-live', d: '2026-12-18', start, cur: 0, entries })

describe('projectWorkoutEnergy', () => {
  it('projects open cardio minutes and applies a cardio change without mutating active', () => {
    const a = active([cardio([{ min: 20, speed: 5, done: false }])])
    const before = projectWorkoutEnergy(S, a, [], { now, targetKcal: 300 })
    expect(before).toMatchObject({ basis: 'active', method: 'met-v1', estimated: true })
    expect(before.beforeKcal).toBeGreaterThan(0)
    expect(before.beforeMinutes).toBe(50)
    expect(before.feasible).toBe(false)
    const change = { id: 'c1', type: 'cardio', entry: 0, exId: '3666', min: 10, speed: 6, why: 'test' }
    const after = projectWorkoutEnergy(S, a, [change], { now, targetKcal: 300 })
    expect(after.projectedKcal).toBeLessThan(after.beforeKcal)
    expect(after.deltaKcal).toBe(after.projectedKcal - after.beforeKcal)
    expect(after.projectedMinutes).toBe(40)
    expect(a.entries[0].sets[0]).toEqual({ min: 20, speed: 5, done: false })
  })

  it('does not invent a kcal effect for a strength set change', () => {
    const a = active([{ id: '0025', target: { mode: 'reps' }, sets: [{ w: 60, r: 8, done: false }] }])
    const before = projectWorkoutEnergy(S, a, [], { now })
    const after = projectWorkoutEnergy(S, a, [{ id: 'c1', type: 'sets', entry: 0, exId: '0025', sets: 3, why: 'test' }], { now })
    expect(after.deltaKcal).toBe(0)
    expect(after.projectedKcal).toBe(before.beforeKcal)
    expect(a.entries[0].sets).toHaveLength(1)
  })

  it('caps the projected kcal at three hours and reports a raw duration over the limit', () => {
    const a = active([cardio([{ min: 180, done: false }])])
    const p = projectWorkoutEnergy(S, a, [], { now, targetKcal: 1 })
    expect(p.maxMinutes).toBe(MAX_HOURS * 60)
    expect(p.projectedMinutes).toBe(MAX_HOURS * 60)
    expect(p.rawProjectedMinutes).toBe(210)
    expect(p.withinLimit).toBe(false)
    expect(p.feasible).toBe(false)
    const short = projectWorkoutEnergy(S, a, [], { now, maxMinutes: 30, targetKcal: 1 })
    expect(short.withinLimit).toBe(false)
    expect(short.feasible).toBe(false)
  })

  it('returns null kcal for a session without a started timer', () => {
    const a = active([cardio([{ min: 20, done: false }])])
    a.start = null
    expect(projectWorkoutEnergy(S, a, [], { now }).beforeKcal).toBe(null)
  })
})
