import { describe, expect, it } from 'vitest'
import { energySeries } from './energy-stats.js'

const at = (d, h = 10) => new Date(d + 'T' + String(h).padStart(2, '0') + ':00:00').getTime()
const energy = (kcal, source = 'estimate') => ({ kcal, source, basis: 'active', method: 'met-v1', bodyKg: 80, weightSource: 'weigh-in' })
const w = (id, d, kcal) => ({ id, d, start: at(d), end: at(d, 11), name: 'Push', entries: [], ...(kcal != null ? { energy: energy(kcal) } : {}) })

describe('energySeries', () => {
  const list = [w('b', '2026-10-02', 400), w('a', '2026-10-01', 300), w('c', '2026-10-03', null), w('d', '2026-10-04', 500)]

  it('has one point per workout with a stored snapshot, sorted by time, and counts coverage', () => {
    const s = energySeries(list, 'kcal')
    expect(s.points.map(p => [p.workoutId, p.y])).toEqual([['a', 300], ['b', 400], ['d', 500]])
    expect(s.total).toBe(4)
    expect(s.withEnergy).toBe(3)
    expect(s.delta).toBe(100)
  })

  it('converts y only for display and filters by the range', () => {
    const s = energySeries(list, 'kJ', at('2026-10-02'))
    expect(s.points.map(p => p.y)).toEqual([1674, 2092])
    expect(s.withEnergy).toBe(2)
    expect(s.delta).toBe(418)
  })

  it('keeps a missing snapshot as a gap rather than 0', () => {
    const s = energySeries([w('x', '2026-10-01', null)], 'kcal')
    expect(s.points).toEqual([])
    expect(s.total).toBe(1)
    expect(s.withEnergy).toBe(0)
  })
})
