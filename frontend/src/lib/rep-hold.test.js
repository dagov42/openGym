import { describe, it, expect } from 'vitest'
import { cleanRepHold, repHoldOf, repHoldSteps, REP_HOLD_MAX } from './rep-hold.js'
import { exLine, setLabel } from './history.js'
import { createRoutine, updateRoutine } from './routine-write.js'
import { buildPlanBundle, parsePlan } from './plan-share.js'

describe('hold each rep', () => {
  it('cleans and reads holds', () => {
    expect(cleanRepHold('5.4')).toBe(5)
    expect(cleanRepHold(0)).toBe(0)
    expect(cleanRepHold(999)).toBe(REP_HOLD_MAX)
    expect(repHoldOf({ repHold: 5 }, { repHold: 8 })).toBe(8)
  })
  it('scripts holds and back-to-rest', () => {
    expect(repHoldSteps(5, 2).map(s => [s.phase, s.at, s.sec])).toEqual([['hold', 0, 5], ['back', 5, 3], ['hold', 8, 5]])
  })
  it('shows the hold in plan and set lines', () => {
    expect(exLine({ id: '0025', sets: 3, reps: 10, weight: 20, repHold: 5 }, 'kg')).toBe('3 × 10 · 20 kg · hold 5 s')
    expect(setLabel('0025', { w: 20, r: 10, done: true }, { id: '0025', repHold: 5 })).toBe('20×10 · hold 5 s')
  })
  it('travels through routines and plans and clears with 0', () => {
    const S = { unit: 'kg', routines: [{ id: 'r1', name: 'Rehab', ex: [{ id: '0025', sets: 3, reps: 10, repHold: 5, mode: 'reps' }] }], week: {}, customEx: [] }
    expect(updateRoutine(S, 'r1', { exercises: [{ exercise: '0025', hold_sec: 6 }] }).routine.ex[0].repHold).toBe(6)
    expect(updateRoutine(S, 'r1', { exercises: [{ exercise: '0025', hold_sec: 0 }] }).routine.ex[0]).not.toHaveProperty('repHold')
    const bundle = buildPlanBundle({ ...S, routines: [{ id: 'r1', name: 'Rehab', ex: [{ id: '0025', sets: 3, reps: 10, repHold: 5, mode: 'reps' }] }] }, 'P')
    expect(parsePlan(JSON.stringify(bundle)).routines[0].ex[0].repHold).toBe(5)
  })
})
