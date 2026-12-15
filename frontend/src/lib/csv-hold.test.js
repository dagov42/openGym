import { describe, expect, it } from 'vitest'
import { workoutsCSV } from './export-csv.js'
import { parseWorkoutCSV } from './import-csv.js'

describe('hold each rep in CSV', () => {
  it('exports and re-imports rep_hold_sec', () => {
    const S = { unit: 'kg', workouts: [{ id: 'w1', d: '2026-12-01', start: 1, entries: [{ id: '0025', target: { mode: 'reps', repHold: 5 }, sets: [{ w: 20, r: 10, done: true }, { w: 20, r: 10, done: true, repHold: 8 }] }] }] }
    const text = workoutsCSV(S)
    expect(text.split('\n')[0]).toContain('rep_hold_sec')
    const back = parseWorkoutCSV(text, { unit: 'kg' }).workouts[0].entries[0].sets
    expect(back.map(s => s.repHold)).toEqual([5, 8])
  })
})
