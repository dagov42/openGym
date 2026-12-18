import { describe, expect, it } from 'vitest'
import { backfillWorkoutEnergy } from './energy-backfill.js'
import { mergeStates } from './sync-merge.js'

const start = new Date(2026, 9, 1, 18).getTime()
const work = { id: 'w1', d: '2026-10-01', start, end: start + 3600e3, entries: [{ id: '0025', sets: [{ w: 60, r: 8, done: true }] }] }

describe('energy backfill', () => {
  it('fills old workouts once with a field-stamped estimate', () => {
    const S = { unit: 'kg', bodyweight: [{ d: '2026-10-01', w: 80 }], workouts: [work] }
    const first = backfillWorkoutEnergy(S, 1000)
    expect(first.changed).toBe(true)
    const w = first.S.workouts[0]
    expect(w.energy).toMatchObject({ source: 'estimate', basis: 'active', method: 'met-v1', bodyKg: 80, weightSource: 'weigh-in' })
    expect(w._f.energy).toBe(1000)
    expect(w.energy.kcal).toBeGreaterThan(0)
    const second = backfillWorkoutEnergy(first.S, 2000)
    expect(second.changed).toBe(false)
    expect(second.S.workouts[0]).toBe(w)
    expect(backfillWorkoutEnergy(S).S.workouts[0]).not.toBe(work)
  })

  it('skips a workout with no valid time and never replaces an existing snapshot', () => {
    const bad = { ...work, id: 'w2', start: 0 }
    const manual = { ...work, id: 'w3', energy: { kcal: 123, source: 'manual', basis: 'active' } }
    const S = { unit: 'kg', bodyweight: [], workouts: [bad, manual] }
    const out = backfillWorkoutEnergy(S)
    expect(out.changed).toBe(false)
    expect(out.S.workouts[0].energy).toBeUndefined()
    expect(out.S.workouts[1].energy).toEqual(manual.energy)
  })

  it('keeps the new field against an older-client edit in a merge', () => {
    const S = { unit: 'kg', bodyweight: [{ d: '2026-10-01', w: 80 }], workouts: [work] }
    const filled = backfillWorkoutEnergy(S).S
    const oldEdit = { ...filled, _ts: 9, workouts: [work] }
    const merged = mergeStates(oldEdit, filled)
    expect(merged.workouts[0].energy?.kcal).toBe(filled.workouts[0].energy.kcal)
  })
})
