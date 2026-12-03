import { describe, expect, it } from 'vitest'
import { nextPrescription } from './progression.js'

const cfg = (over = {}) => ({ id: '0025', mode: 'reps', sets: 3, reps: 8, weight: 100, prog: 'rir', ...over })
const target = (over = {}) => ({ id: '0025', mode: 'reps', sets: 3, reps: 8, weight: 100, prog: 'rir', ...over })
const session = (sets, over = {}) => ({
  workouts: [{
    id: 'w', d: '2026-12-01', start: 1, routineIds: ['r'],
    entries: [{ id: '0025', target: target(over.target), outcome: over.outcome, sets }],
  }],
  unit: 'kg', routines: [],
})
const set = (rir, over = {}) => ({ w: 100, r: 8, done: true, rir, ...over })

describe('RIR progression (#1661)', () => {
  it('keeps the load at the same RIR', () => {
    const p = nextPrescription(session([set(2), set(2), set(2)]), cfg(), { id: 'r' })
    expect(p.weight).toBe(100)
    expect(p.kind).toBe('hold')
  })

  it('lowers the load for a set taken to failure', () => {
    const p = nextPrescription(session([set(0), set(0), set(0)]), cfg(), { id: 'r' })
    expect(p.weight).toBe(95)
    expect(p.kind).toBe('deload')
  })

  it('pauses after pain', () => {
    const p = nextPrescription(session([set(1)], { outcome: 'pain' }), cfg(), { id: 'r' })
    expect(p.paused).toBe(true)
    expect(p.weight).toBe(100)
  })

  it('uses body mass plus added load, then returns the external load at today’s body weight', () => {
    const S = session([set(0, { w: 10 })])
    S.bodyweight = [{ d: '2026-12-01', w: 80, t: Date.parse('2026-12-01T12:00:00') }]
    const p = nextPrescription(S, cfg({ bodyweight: true, weight: 10 }), { id: 'r' })
    // 90 x 8 @ 0 is e1RM 114; at 8 reps and 2 RIR the effective load is 85.5, less 80 kg body = 5.5 kg.
    expect(p.weight).toBe(5)
  })

  it('does not regress after a mental stop', () => {
    const p = nextPrescription(session([set(0)], { outcome: 'mental' }), cfg(), { id: 'r' })
    expect(p.weight).toBe(100)
    expect(p.kind).toBe('hold')
  })

  it('holds instead of guessing when no RIR was logged', () => {
    const p = nextPrescription(session([{ w: 100, r: 8, done: true }]), cfg(), { id: 'r' })
    expect(p.weight).toBe(100)
    expect(p.why[0]).toContain('No RIR')
  })
})
