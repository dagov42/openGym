import { describe, expect, it } from 'vitest'
import { loadRulesFor, allowedLoad } from './load-rules.js'
import { EXIDX } from './exercises.js'

const CURL = '0294' // dumbbell curl
const BENCH = '0289' // dumbbell bench press
const ROW = '0292' // one-arm dumbbell row
const CABLE = '0201' // cable pushdown
const SQUAT = '0043'
const KB = '0517'
const cfg = extra => ({ id: CURL, sets: 3, reps: 10, mode: 'reps', inc: 2.5, ...extra })
const kg = (extra = {}) => loadRulesFor({ unit: 'kg', ...extra }, cfg())

describe('standard dumbbell load rules', () => {
  it('uses the standard kg rack when there is no inventory', () => {
    expect(EXIDX[CURL].eq).toBe('dumbbell')
    const R = kg()
    expect(R).toMatchObject({ source: 'standard-dumbbells', capped: false, pairs: false })
    expect(R.up(0)).toBe(1)
    expect(R.up(9)).toBe(10)
    expect(R.up(10)).toBe(12)
    expect(R.up(12)).toBe(14)
    expect(R.up(10.5)).toBe(12)
    expect(R.down(10.5)).toBe(10)
    expect(R.down(10)).toBe(9)
    expect(R.down(9)).toBe(8)
    expect(R.down(1)).toBeNull()
    expect(R.down(0)).toBeNull()
  })

  it('moves several rungs at once and follows the grid past 50 kg', () => {
    const R = kg()
    expect(R.up(9, 2)).toBe(12)
    expect(R.up(10, 2)).toBe(14)
    expect(R.up(50)).toBe(52)
    expect(R.up(1000)).toBe(1002)
  })

  it('snaps neutrally to the nearest rung, choosing the higher on a tie', () => {
    const R = kg()
    expect(R.snap(10.5)).toBe(10)
    expect(R.snap(11)).toBe(12)
    expect(R.floor(9.5)).toBe(9)
    expect(R.floor(10.5)).toBe(10)
    expect(R.floor(11)).toBe(10)
  })

  it('deloads to a loaded rung strictly below the current one', () => {
    const R = kg()
    expect(R.deload(10.5, 0.9)).toBe(9)
    expect(R.deload(10, 0.9)).toBe(9)
    expect(R.deload(2, 0.9)).toBe(1)
    expect(R.deload(1, 0.9)).toBe(1)
    expect(R.around(8.6, 10, true)).toEqual([8, 9])
  })

  it('doubles the standard rack when both dumbbells are counted together', () => {
    const R = loadRulesFor({ unit: 'kg' }, cfg({ id: BENCH, dbLoad: 'total' }))
    expect(R.pairs).toBe(true)
    expect(R.up(20)).toBe(24)
    expect(R.up(18)).toBe(20)
    expect(R.down(24)).toBe(20)
    expect(R.snap(21)).toBe(20)
    expect(R.snap(22)).toBe(24)
    expect(R.up(0)).toBe(2)
  })

  it('does not double a one-arm exercise even when the meaning says total', () => {
    const R = loadRulesFor({ unit: 'kg' }, cfg({ id: ROW, dbLoad: 'total' }))
    expect(R.pairs).toBe(false)
    expect(R.up(20)).toBe(22)
  })

  it('stays in whole displayed pounds and keeps the increment as the desired step', () => {
    const R = loadRulesFor({ unit: 'lb' }, cfg({ inc: 2.5 }))
    expect(R.up(10)).toBe(13)
    expect(R.down(10)).toBe(7)
    expect(R.down(2)).toBe(1)
    expect(R.snap(10.5)).toBe(11)
    expect(R.snap(10.4)).toBe(10)
    expect(R.deload(5, 0.9)).toBe(4)
    expect(R.up(10, 2)).toBe(16)
    expect(R.around(10.2, 11, false)).toEqual([10, 11])
  })

  it('keeps an explicit integer inventory finite and nonstandard weights allowed', () => {
    const R = loadRulesFor({ unit: 'kg', dumbbells: { kg: { weights: [3, 12.5, 9, 15, 9], _ts: 1 } } }, cfg())
    expect(R).toMatchObject({ source: 'dumbbell-inventory', capped: true })
    expect(R.up(9)).toBe(15)
    expect(R.up(15)).toBeNull()
    expect(R.snap(11)).toBe(9)
    expect(R.snap(12)).toBe(15)
    expect(R.floor(10)).toBe(9)
  })

  it('keeps stacks distinct from an inventory and leaves other equipment alone', () => {
    const stack = loadRulesFor({ unit: 'kg', stackWeights: { [CURL]: { unit: 'kg', weights: [5, 11.3, 18.1], _ts: 1 } } }, cfg())
    expect(stack).toMatchObject({ source: 'stack', capped: true })
    expect(stack.up(5)).toBe(11.3)
    expect(loadRulesFor({ unit: 'kg' }, { ...cfg(), id: SQUAT })).toBeNull()
    expect(loadRulesFor({ unit: 'kg' }, { ...cfg(), id: KB })).toBeNull()
    expect(loadRulesFor({ unit: 'kg' }, { ...cfg(), bodyweight: true })).toBeNull()
  })
})

describe('standard cable load rules', () => {
  it('uses whole pounds without a listed stack', () => {
    expect(EXIDX[CABLE].eq).toBe('cable')
    const R = loadRulesFor({ unit: 'lb' }, cfg({ id: CABLE, inc: 0 }))
    expect(R).toMatchObject({ source: 'standard-cable', capped: false, pairs: false })
    expect(R.up(10)).toBe(15)
    expect(R.down(10)).toBe(5)
    expect(R.snap(10.4)).toBe(10)
    expect(R.snap(10.5)).toBe(11)
    expect(R.deload(10, 0.9)).toBe(9)
    expect(R.around(10.2, 11, false)).toEqual([10, 11])
    expect(allowedLoad(R, 10.5)).toBe(false)
    expect(allowedLoad(R, 11)).toBe(true)
  })

  it('uses x.0 and x.5 kg only without a listed stack', () => {
    const R = loadRulesFor({ unit: 'kg' }, cfg({ id: CABLE, inc: 0 }))
    expect(R).toMatchObject({ source: 'standard-cable', capped: false, pairs: false })
    expect(R.up(10)).toBe(12.5)
    expect(R.down(10)).toBe(7.5)
    expect(R.up(10.2)).toBe(13)
    expect(R.down(10.2)).toBe(7.5)
    expect(R.snap(10.1)).toBe(10)
    expect(R.snap(10.3)).toBe(10.5)
    expect(R.deload(10, 0.9)).toBe(9)
    expect(R.around(10.2, 11, false)).toEqual([10, 10.5])
    expect(R.floor(10.3)).toBe(10)
    expect(allowedLoad(R, 10.3)).toBe(false)
    expect(allowedLoad(R, 10.5)).toBe(true)
    expect(allowedLoad(R, 11)).toBe(true)
  })

  it('respects an exercise step after rounding it up to the cable grid', () => {
    const kg = loadRulesFor({ unit: 'kg' }, cfg({ id: CABLE, inc: 1.25 }))
    expect(kg.up(10)).toBe(11.5)
    const lb = loadRulesFor({ unit: 'lb' }, cfg({ id: CABLE, inc: 2.5 }))
    expect(lb.up(10)).toBe(13)
    expect(lb.down(10)).toBe(7)
  })

  it('never rounds a listed cable stack: real machine values remain authoritative', () => {
    const stack = [5, 11.3, 18.1]
    const S = { unit: 'kg', stackWeights: { [CABLE]: { unit: 'kg', weights: stack, _ts: 1 } } }
    const R = loadRulesFor(S, cfg({ id: CABLE, inc: 0 }))
    expect(R).toMatchObject({ source: 'stack', capped: true })
    expect(R.up(5)).toBe(11.3)
    expect(allowedLoad(R, 11.3)).toBe(true)
  })
})

describe('manual weight validation', () => {
  it('accepts only allowed loads, leaving zero as not set', () => {
    const R = loadRulesFor({ unit: 'kg' }, cfg())
    expect(allowedLoad(R, 0)).toBe(true)
    expect(allowedLoad(R, 10)).toBe(true)
    expect(allowedLoad(R, 10.5)).toBe(false)
    expect(allowedLoad(R, 11)).toBe(false)
    expect(allowedLoad(R, 12)).toBe(true)
    const total = loadRulesFor({ unit: 'kg' }, cfg({ id: BENCH, dbLoad: 'total' }))
    expect(allowedLoad(total, 22)).toBe(false)
    expect(allowedLoad(total, 24)).toBe(true)
  })
})
