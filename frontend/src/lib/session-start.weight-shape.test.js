// #2305: "Your last session" keeps the previous per-set weights when a progression rule is on,
// and "Last time means" chooses which session supplies both those weights and the work set count.
import { describe, expect, it } from 'vitest'
import { buildCombinedEntries } from './session-merge.js'
import { isWarmupRow } from './workout-model.js'

const BENCH = '0025'   // barbell bench press
const work = e => e.sets.filter(s => !isWarmupRow(s))
const state = (routines, extra = {}) => ({ unit: 'kg', exWeights: {}, routines, workouts: [], week: {}, dayPlan: {}, ...extra })
const routine = (id, cfg = {}) => ({ id, name: id, ex: [{ id: BENCH, sets: 3, reps: 8, weight: 50, prog: 'linear', ...cfg }] })
const workout = (id, d, rid, rows) => ({
  id, d, routineIds: [rid], name: rid, entries: [{
    id: BENCH, rid, target: { sets: rows.length, reps: 8, weight: 50, mode: 'reps' },
    sets: rows.map(([w, r]) => ({ w, r, done: true })),
  }],
})
const startA = st => buildCombinedEntries(st, ['A']).entries[0]

describe('the shape of last session\'s rows when a progression rule is on', () => {
  it('keeps per-set weights from the last session and inherits its set count', () => {
    const st = state([routine('A')], { startFrom: 'last' })
    st.workouts.push(workout('w', '2026-08-01', 'A', [[40, 8], [70, 8], [90, 6], [80, 8]]))
    const e = startA(st)
    expect(e.plan.kind).toBe('hold')
    expect(e.target.sets).toBe(4)
    expect(work(e).map(s => [s.w, s.r])).toEqual([[40, 8], [70, 8], [90, 6], [80, 8]])
  })

  it('shifts that pattern by the top weight the progression raises, instead of flattening it', () => {
    const st = state([routine('A')], { startFrom: 'last' })
    st.workouts.push(workout('w', '2026-08-01', 'A', [[40, 8], [70, 8], [90, 8], [80, 8]]))
    const e = startA(st)
    expect(e.plan.kind).toBe('up')
    expect(e.target.weight).toBe(92.5)
    expect(e.target.sets).toBe(4)
    expect(work(e).map(s => s.w)).toEqual([42.5, 72.5, 92.5, 82.5])
  })

  it('"Last time means: Any workout" takes both weights and count from the newer other routine', () => {
    const st = state([routine('A', { prog: 'off' }), routine('B', { prog: 'off' })], { startFrom: 'last', lastFrom: 'any' })
    st.workouts.push(workout('wa', '2026-08-01', 'A', [[55, 8], [60, 8], [65, 6]]))
    st.workouts.push(workout('wb', '2026-08-02', 'B', [[30, 8], [50, 8], [70, 8], [80, 8], [90, 8], [80, 8]]))
    const any = startA(st)
    expect(any.target.sets).toBe(6)
    expect(work(any).map(s => s.w)).toEqual([30, 50, 70, 80, 90, 80])
    st.lastFrom = 'routine'
    const own = startA(st)
    expect(own.target.sets).toBe(3)
    expect(work(own).map(s => s.w)).toEqual([55, 60, 65])
  })

  it('keeps that source and its count under progression too', () => {
    const st = state([routine('A'), routine('B')], { startFrom: 'last', lastFrom: 'any' })
    st.workouts.push(workout('wa', '2026-08-01', 'A', [[60, 8], [62.5, 8], [65, 6]]))
    st.workouts.push(workout('wb', '2026-08-02', 'B', [[30, 8], [50, 8], [70, 8], [80, 8], [90, 8], [80, 8]]))
    const any = startA(st)
    expect(any.plan.kind).toBe('up')
    expect(any.target.sets).toBe(6)
    expect(work(any).map(s => s.w)).toEqual([32.5, 52.5, 72.5, 82.5, 92.5, 82.5])
    st.lastFrom = 'routine'
    const own = startA(st)
    expect(own.target.sets).toBe(3)
    expect(work(own).map(s => [s.w, s.r])).toEqual([[60, 8], [62.5, 8], [65, 6]])
  })

  it('a plain planned session also keeps a previous ramp and its count with working steps off', () => {
    const st = state([routine('A', { autoSteps: false })])
    st.workouts.push(workout('w', '2026-08-01', 'A', [[40, 8], [70, 8], [90, 6], [80, 8]]))
    const e = startA(st)
    expect(e.target.sets).toBe(4)
    expect(e.target.pyramid).toBeUndefined()
    expect(work(e).map(s => s.w)).toEqual([40, 70, 90, 80])
    expect(work(e).map(s => s.r)).toEqual([8, 8, 8, 8])
  })

  it('with working steps on, a plain plan carries the previous ramp in its pyramid fields too', () => {
    const st = state([routine('A', { autoSteps: true })])
    st.workouts.push(workout('w', '2026-08-01', 'A', [[40, 8], [70, 8], [90, 6], [80, 8]]))
    const e = startA(st)
    expect(e.target.sets).toBe(4)
    expect(e.target.pyramid).toEqual([8, 8, 8, 8])
    expect(e.target.pyramidWeight).toEqual([40, 70, 90, 80])
    expect(work(e).map(s => s.w)).toEqual([40, 70, 90, 80])
  })

  it('"Last time means" picks the ramp and count in a plain planned session as well', () => {
    const st = state([routine('A', { autoSteps: true }), routine('B', { autoSteps: true })], { lastFrom: 'any' })
    st.workouts.push(workout('wa', '2026-08-01', 'A', [[60, 8], [62.5, 8], [65, 6]]))
    st.workouts.push(workout('wb', '2026-08-02', 'B', [[30, 8], [50, 8], [70, 8], [80, 8], [90, 8], [80, 8]]))
    const any = startA(st)
    expect(any.target.sets).toBe(6)
    expect(work(any).map(s => s.w)).toEqual([32.5, 52.5, 72.5, 82.5, 92.5, 82.5])
    expect(any.target.pyramidWeight).toEqual([32.5, 52.5, 72.5, 82.5, 92.5, 82.5])
    st.lastFrom = 'routine'
    const own = startA(st)
    expect(own.target.sets).toBe(3)
    expect(work(own).map(s => s.w)).toEqual([60, 62.5, 65])
  })
})

describe('the shape of last session\'s rows with progression off', () => {
  it('keeps the previous per-set weights and count instead of building an auto-steps ladder', () => {
    const CURL = '0285'   // dumbbell alternate biceps curl
    const st = {
      unit: 'kg', exWeights: {}, routines: [{ id: 'A', name: 'A', ex: [{ id: CURL, sets: 5, reps: 10, weight: 20, prog: 'off', autoSteps: true }] }],
      workouts: [{ id: 'w', d: '2026-12-27', routineIds: ['A'], entries: [{ id: CURL, target: { sets: 5, reps: 10, weight: 20, mode: 'reps' }, sets: [[18, 14], [18, 16], [20, 14], [20, 14], [20, 14]].map(([w, r]) => ({ w, r, done: true })) }] }],
      week: {}, dayPlan: {},
    }
    const e = buildCombinedEntries(st, ['A']).entries[0]
    expect(e.plan.kind).toBe('off')
    expect(e.target.sets).toBe(5)
    expect(e.target.pyramidWeight).toEqual([18, 18, 20, 20, 20])
    expect(work(e).map(s => [s.w, s.r])).toEqual([[18, 10], [18, 10], [20, 10], [20, 10], [20, 10]])
  })
})
