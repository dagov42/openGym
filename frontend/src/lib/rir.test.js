import { describe, expect, it } from 'vitest'
import { rirOf, rirNextLoad, rirTargetOf } from './rir.js'

describe('RIR-based load', () => {
  it('reads RIR directly, or converts an RPE', () => {
    expect(rirOf({ rir: 0 })).toBe(0)
    expect(rirOf({ rir: 3 })).toBe(3)
    expect(rirOf({ rpe: 9 })).toBe(1)
    expect(rirOf({ rpe: 10 })).toBe(0)
    expect(rirOf({})).toBeNull()
  })

  it('keeps the load when the same reps are left at the same RIR', () => {
    expect(rirNextLoad({ weight: 100, reps: 8, rir: 2, targetReps: 8, targetRir: 2, step: 2.5 }).weight).toBe(100)
  })

  it('lowers the load when the last set had no reps in reserve', () => {
    // 100 x 8 @ 0 is an e1RM of 126.7; at 8 reps and 2 RIR that is 95.
    expect(rirNextLoad({ weight: 100, reps: 8, rir: 0, targetReps: 8, targetRir: 2, step: 2.5 }).weight).toBe(95)
  })

  it('never goes below -20 % or above +7.5 % of the last load', () => {
    const low = rirNextLoad({ weight: 100, reps: 1, rir: 0, targetReps: 12, targetRir: 0, step: 2.5 })
    const high = rirNextLoad({ weight: 100, reps: 12, rir: 0, targetReps: 1, targetRir: 0, step: 2.5 })
    expect(low.weight).toBe(80)
    expect(high.weight).toBe(107.5)
  })

  it('returns null without a usable exposure', () => {
    expect(rirNextLoad({ weight: 0, reps: 8, rir: 2, targetReps: 8, step: 2.5 })).toBeNull()
    expect(rirNextLoad({ weight: 100, reps: 0, rir: 2, targetReps: 8, step: 2.5 })).toBeNull()
    expect(rirNextLoad({ weight: 100, reps: 8, rir: null, targetReps: 8, step: 2.5 })).toBeNull()
  })

  it('bounds the target RIR to 0..5 and defaults it to 2', () => {
    expect(rirTargetOf({})).toBe(2)
    expect(rirTargetOf({ rirTarget: -3 })).toBe(0)
    expect(rirTargetOf({ rirTarget: 9 })).toBe(5)
  })
})
