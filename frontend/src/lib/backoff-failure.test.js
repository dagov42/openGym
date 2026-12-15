import { describe, expect, it } from 'vitest'
import { failureSetsOf, failureFieldsOf } from './failure-selection.js'
import { applyBackoff, backoffPctOf, backoffRepsOf } from './backoff.js'
import { applyFailurePlan } from './history.js'
import { buildPlanBundle, parsePlan } from './plan-share.js'

describe('sets to failure and percent back-off', () => {
  it('selects all, last, or chosen work sets', () => {
    expect(failureSetsOf({ failureSets: 'all' })).toBe('all')
    expect(failureSetsOf({ failureSets: [3, 1, 3] })).toEqual([1, 3])
    expect(failureFieldsOf('last')).toEqual({ lastToFailure: true })
    const rows = [{ w: 60, r: 5 }, { w: 60, r: 5 }, { w: 60, r: 5 }]
    expect(applyFailurePlan(rows, { failureSets: [1, 3] }).map(s => !!s.failure)).toEqual([true, false, true])
    expect(applyFailurePlan(rows, { failureSets: 'all' }).map(s => !!s.failure)).toEqual([true, true, true])
  })
  it('lands back-off sets on a percentage and reps', () => {
    const cfg = { id: '0025', mode: 'reps', backoff: true, backoffPct: 90, backoffReps: 8 }
    expect(backoffPctOf(cfg)).toBe(90)
    expect(backoffRepsOf(cfg)).toBe(8)
    expect(applyBackoff([{ w: 100, r: 5 }, { w: 100, r: 5 }, { w: 100, r: 5 }], 5, 90).map(s => s.w)).toEqual([100, 90, 90])
  })
  it('travels through plan files', () => {
    const S = { unit: 'kg', routines: [{ id: 'r1', name: 'P', ex: [{ id: '0025', sets: 3, reps: 5, weight: 100, backoff: true, backoffPct: 90, backoffReps: 8, failureSets: [1, 3] }] }], week: {}, customEx: [] }
    const b = buildPlanBundle(S, 'P')
    expect(b.routines[0].ex[0]).toMatchObject({ backoff: true, backoffPct: 90, backoffReps: 8, failureSets: [1, 3] })
    expect(parsePlan(JSON.stringify(b)).routines[0].ex[0]).toMatchObject({ backoff: true, backoffPct: 90, backoffReps: 8, failureSets: [1, 3] })
  })
})
