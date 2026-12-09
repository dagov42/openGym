import { describe, expect, it } from 'vitest'
import { REST_PRESETS, presetOf, presetSec } from './rest-presets.js'

describe('rest presets', () => {
  it('finds the preset for a matching rest and leaves anything else custom', () => {
    expect(presetOf(180)?.id).toBe('strength')
    expect(presetOf('90')?.id).toBe('hypertrophy')
    expect(presetOf(91)).toBeNull()
    expect(presetOf(0)).toBeNull()
    expect(presetOf(undefined)).toBeNull()
  })

  it('returns the seconds for an id and a fallback for an unknown one', () => {
    expect(presetSec('conditioning')).toBe(60)
    expect(presetSec('nope', 75)).toBe(75)
    expect(REST_PRESETS.map(p => p.sec)).toEqual([180, 90, 60])
  })
})
