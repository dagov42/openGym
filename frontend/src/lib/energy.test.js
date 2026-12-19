import { describe, expect, it } from 'vitest'
import { energyUnitOf, energyValue, formatEnergy, KJ_PER_KCAL } from './energy.js'

describe('energy display units', () => {
  it('stores kcal and defaults old profiles to kcal', () => {
    expect(energyUnitOf({})).toBe('kcal')
    expect(energyUnitOf({ energyUnit: 'nope' })).toBe('kcal')
    expect(energyValue(320, { energyUnit: 'kJ' })).toBe(Math.round(320 * KJ_PER_KCAL))
    expect(energyValue(320, { energyUnit: 'kcal' })).toBe(320)
    expect(formatEnergy(320, { energyUnit: 'kJ' })).toBe('≈\u00a01,339\u00a0kJ')
    expect(formatEnergy(320, { energyUnit: 'kcal' })).toBe('≈\u00a0320\u00a0kcal')
  })
  it('does not turn a missing or invalid value into 0', () => {
    expect(energyValue(null)).toBeNull()
    expect(formatEnergy(undefined)).toBe('')
    expect(formatEnergy(NaN)).toBe('')
    expect(formatEnergy(0, {}, { approx: false })).toBe('0\u00a0kcal')
  })
})
