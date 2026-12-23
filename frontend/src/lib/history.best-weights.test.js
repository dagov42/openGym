import { describe, expect, it } from 'vitest'
import { bestWeightFor, bestWeightsByExercise } from './history.js'

describe('bestWeightsByExercise', () => {
  it('matches bestWeightFor across ragged workouts and multiple exercises', () => {
    const S = {
      workouts: [
        { d: '2026-01-01' },
        { d: '2026-01-02', entries: [null, { id: '0025', sets: [{ w: 60, r: 5, done: true }, { w: 80, r: 3, done: true }] }, { id: '0036', sets: [{ w: 40, r: 8, done: true }] }] },
        { d: '2026-01-03', entries: [{ id: '0025', sets: [{ w: 75, r: 5, done: true }] }, { id: '0036', sets: [{ w: 50, r: 6, done: true }] }, { id: '0043', sets: [{ w: 0, r: 10, done: true }] }] },
      ],
    }
    const map = bestWeightsByExercise(S)
    for (const id of ['0025', '0036', '0043', '9999']) {
      expect(map[id] || 0).toBe(bestWeightFor(S, id))
    }
  })

  it('keeps the assist-machine direction and legacy topW fallback', () => {
    const id = '0025'
    // A missing/empty state and a bodyweight zero must not invent a best load.
    expect(bestWeightsByExercise(null)).toEqual({})
    const bodyweight = { workouts: [{ entries: [{ id, sets: [{ w: 0, r: 10, done: true }] }] }] }
    expect(bestWeightsByExercise(bodyweight)[id] || 0).toBe(bestWeightFor(bodyweight, id))
    const legacy = { workouts: [{ entries: [{ id, topW: 70, sets: [{ w: 60, r: 5, done: true }] }] }] }
    expect(bestWeightsByExercise(legacy)[id]).toBe(bestWeightFor(legacy, id))
  })
})
