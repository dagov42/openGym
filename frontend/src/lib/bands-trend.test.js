import { describe, expect, it } from 'vitest'
import { setTrend, trendLabel } from './set-trend.js'
import { trendOf } from './finish-compare.js'

const bands = [{ id: 'r', name: 'Red', color: '#eb5757', kg: 10 }, { id: 'g', name: 'Green', color: '#27ae60', kg: 15 }]
const red = { w: 0, r: 15, done: true, bands: ['r'] }
const green = { w: 0, r: 10, done: true, bands: ['g'] }

describe('band sets in the set trend (#1852)', () => {
  it('a heavier band for fewer reps is up, and the other way is down', () => {
    expect(setTrend(green, red, { bands })).toEqual({ dir: 1, by: 'band', delta: 1 })
    expect(setTrend(red, green, { bands })).toEqual({ dir: -1, by: 'band', delta: -1 })
    expect(trendLabel(setTrend(green, red, { bands }))).toBe('Heavier band than last time')
  })

  it('where the band assists, a heavier band is down', () => {
    expect(setTrend(green, red, { bands, helps: true }).dir).toBe(-1)
  })

  it('the same band goes by reps, and a deleted band does too', () => {
    expect(setTrend({ ...green, r: 11 }, green, { bands })).toMatchObject({ dir: 1, by: 'r' })
    expect(setTrend({ ...red, bands: ['gone'] }, red, { bands })).toMatchObject({ dir: 0, by: 'w' })
  })
})

describe('bands in the finish trend (#1852)', () => {
  const s = (w, r, id) => ({ w, r, bands: id ? [id] : [] })
  it('the hardest band at the top weight decides', () => {
    expect(trendOf([s(20, 8, 'r'), s(10, 8, 'g')], [s(20, 8, 'g'), s(10, 8, 'g')], { bands })).toBe(-1)
    expect(trendOf([s(20, 8, 'g')], [s(20, 8, 'r')], { bands })).toBe(1)
  })
})
