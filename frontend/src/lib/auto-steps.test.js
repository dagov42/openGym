import { describe, expect, it } from 'vitest'
import {
  autoStepsOn, autoStepsEligible, previousWorkSetCount, previousWorkWeights, observedStep, workStepWeights, autoStepPlan,
} from './auto-steps.js'

describe('automatic working steps', () => {
  it('is on unless explicitly turned off', () => {
    expect(autoStepsOn({ autoSteps: true })).toBe(true)
    expect(autoStepsOn({ autoSteps: false })).toBe(false)
  })

  it('only fits loaded rep work without a manual pyramid, back-off or intensifier', () => {
    const base = { mode: 'reps', weight: 60, sets: 3, autoSteps: true }
    expect(autoStepsEligible(base)).toBe(true)
    expect(autoStepsEligible({ ...base, autoSteps: false })).toBe(false)
    expect(autoStepsEligible({ ...base, mode: 'time' })).toBe(false)
    expect(autoStepsEligible({ ...base, weight: 0 })).toBe(true)
    expect(autoStepsEligible({ ...base, sets: 1 })).toBe(false)
    expect(autoStepsEligible({ ...base, pyramid: [8, 5, 3] })).toBe(false)
    expect(autoStepsEligible({ ...base, backoff: true })).toBe(false)
    expect(autoStepsEligible({ ...base, intensifier: { type: 'dropset' } })).toBe(false)
    expect(autoStepsEligible(base, { bodyweight: true })).toBe(true)
    expect(autoStepsEligible(base, { assisted: true })).toBe(false)
  })

  it('counts completed work sets, not warm-ups', () => {
    expect(previousWorkSetCount({ sets: [
      { w: 40, r: 10, done: true, warmup: true },
      { w: 80, r: 5, done: true },
      { w: 70, r: 5, done: true },
      { w: 90, r: 5, done: false },
    ] })).toBe(2)
    expect(previousWorkSetCount(null)).toBe(0)
  })

  it('reads completed work weights, not warm-ups', () => {
    expect(previousWorkWeights({ sets: [
      { w: 40, r: 10, done: true, warmup: true },
      { w: 80, r: 5, done: true },
      { w: 70, r: 5, done: true },
      { w: 90, r: 5, done: false },
    ] })).toEqual([70, 80])
    expect(observedStep([70, 80, 90])).toBe(10)
    expect(observedStep([80, 80, 80])).toBe(0)
    expect(observedStep([80])).toBe(0)
  })

  it('builds an ascending ladder ending at the target from the observed step', () => {
    expect(workStepWeights({ top: 85, count: 3, previous: [60, 70, 80], fallbackStep: 2.5 })).toEqual([65, 75, 85])
    expect(workStepWeights({ top: 100, count: 3, previous: [80, 80, 80], fallbackStep: 2.5 })).toEqual([80, 90, 100])
    expect(workStepWeights({ top: 100, count: 1 })).toEqual([100])
    expect(workStepWeights({ top: 0, count: 3 })).toEqual([])
  })

  it('respects the gym grid and never goes below the floor', () => {
    const down5 = w => Math.floor(w / 5) * 5
    expect(workStepWeights({ top: 100, count: 3, previous: [80, 90], roundDown: down5, floor: 20 })).toEqual([80, 90, 100])
    expect(workStepWeights({ top: 22, count: 3, previous: [15, 18], roundDown: down5, floor: 20 })).toEqual([20, 21, 22])
  })

  it('turns the prescribed work rows into pyramid weights and rep targets', () => {
    const rows = [{ w: 100, r: 5 }, { w: 100, r: 5 }, { w: 100, r: 5 }, { w: 40, r: 10, warmup: true }]
    expect(autoStepPlan({ rows, top: 100, previous: [80, 90], fallbackStep: 5 })).toEqual({
      weights: [80, 90, 100],
      pyramid: [5, 5, 5],
    })
    expect(autoStepPlan({ rows: [{ w: 100, r: 5 }], top: 100 })).toBeNull()
  })
})
