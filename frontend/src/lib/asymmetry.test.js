import { describe, expect, it } from 'vitest'
import { asymmetryOf, latestAsymmetry, ASYMMETRY_FLAG_PCT } from './asymmetry.js'

const side = (w, r) => ({ w, r, done: true })
const set = (L, R) => ({ done: true, sides: { L: side(...L), R: side(...R) } })

describe('left/right asymmetry', () => {
  it('computes the weaker side and flags a tenth', () => {
    const a = asymmetryOf(set([20, 8], [20, 7]))
    expect(a).toMatchObject({ weaker: 'right' })
    expect(a.pct).toBe(13)
    expect(a.flagged).toBe(true)
    expect(ASYMMETRY_FLAG_PCT).toBe(10)
    expect(asymmetryOf(set([20, 6], [20, 6]))).toMatchObject({ pct: 0, flagged: false })
  })

  it('ignores a side that is not done, and non-per-side sets', () => {
    const half = { done: true, sides: { L: side(20, 8), R: { w: 20, r: 7, done: false } } }
    expect(asymmetryOf(half)).toBeNull()
    expect(asymmetryOf({ w: 20, r: 8, done: true })).toBeNull()
  })

  it('finds the newest comparable set of an exercise', () => {
    const workouts = [
      { d: '2026-01-01', entries: [{ id: 'a', sets: [set([20, 5], [20, 5])] }] },
      { d: '2026-02-01', entries: [{ id: 'a', sets: [set([20, 8], [20, 6])] }, { id: 'b', sets: [set([30, 5], [30, 5])] }] },
    ]
    expect(latestAsymmetry(workouts, 'a')).toMatchObject({ d: '2026-02-01', weaker: 'right' })
    expect(latestAsymmetry(workouts, 'c')).toBeNull()
  })
})
