import { describe, expect, it } from 'vitest'
import { cleanCal, calOf, withCal, effectiveLoad, calFingerprint, basisKey, loadCalSnapshot, loadCalFor, calChangedSince, calLine, ratioLabel, canCalibrate } from './machine-calibration.js'

const S = (cal, extra = {}) => ({ unit: 'kg', stackWeights: { '1046': { unit: 'kg', weights: [20, 30, 40], cal, _ts: 1 } }, ...extra })

describe('machine calibration', () => {
  it('reads valid calibration and treats 1:1 stack as raw', () => {
    expect(cleanCal({ ratio: 2, offset: 2.5, basis: 'stack' })).toEqual({ ratio: 2, offset: 2.5, basis: 'stack' })
    expect(cleanCal({ ratio: 1, offset: 0, basis: 'stack' })).toBeNull()
    expect(cleanCal({ ratio: 0 })).toBeNull()
    expect(calOf(S({ ratio: 4, basis: 'stack' }), '1046').ratio).toBe(4)
    expect(calOf(S({ ratio: 2 }), 'nope')).toBeNull()
  })

  it('computes effective load only for the stack basis', () => {
    expect(effectiveLoad(60, { ratio: 2, basis: 'stack' })).toBe(30)
    expect(effectiveLoad(60, { ratio: 2, offset: 10, basis: 'stack' })).toBe(35)
    expect(effectiveLoad(60, { ratio: 2, basis: 'effective' })).toBe(60)
    expect(effectiveLoad(60, null)).toBe(60)
    expect(calLine({ ratio: 2, basis: 'stack' }, 60, 'kg')).toBe('2:1 · 30 kg effective')
    expect(ratioLabel(2.5)).toBe('2.5:1')
  })

  it('writes/clears cal without dropping the stack', () => {
    const next = withCal(S(null), '1046', { ratio: 2, offset: 1, basis: 'stack' }, 9)
    expect(next['1046']).toMatchObject({ unit: 'kg', weights: [20, 30, 40], _ts: 9, cal: { ratio: 2, offset: 1, basis: 'stack' } })
    const cleared = withCal({ stackWeights: next }, '1046', null, 10)
    expect(cleared['1046'].cal).toBeUndefined()
    expect(cleared['1046'].weights).toEqual([20, 30, 40])
  })

  it('fingerprints comparable bases and snapshots', () => {
    expect(calFingerprint({ ratio: 2, basis: 'stack' })).toBe('2|0|stack|1')
    expect(calFingerprint(null)).toBe('raw|0|raw|1')
    expect(basisKey({ gymId: 'g1', exId: '1046', brand: 'Life', cal: { ratio: 2 } })).toBe('g1|1046|Life|2|0|stack|1')
    expect(loadCalSnapshot({ ratio: 2, basis: 'stack' }, 'lb')).toEqual({ ratio: 2, offset: 0, basis: 'stack', unit: 'lb', version: 1 })
    expect(loadCalFor(S({ ratio: 2 }), '1046')).toMatchObject({ ratio: 2, unit: 'kg' })
  })

  it('detects a machine recalibration from the entry snapshot', () => {
    const entry = { loadCal: { ratio: 2, offset: 0, basis: 'stack', unit: 'kg', version: 1 } }
    expect(calChangedSince(entry, { ratio: 2 })).toBe(false)
    expect(calChangedSince(entry, { ratio: 1 })).toBe(true)
    expect(calChangedSince({}, null)).toBe(false)
    expect(calChangedSince({}, { ratio: 2 })).toBe(true)
  })

  it('marks assisted and cardio exercises as not calibratable', () => {
    expect(canCalibrate('1046')).toBe(true)
    expect(canCalibrate('0294')).toBe(false)
    expect(calOf({ stackWeights: { '0294': { cal: { ratio: 2 } } } }, '0294')).toBeNull()
  })
})
