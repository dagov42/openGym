// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { nextReps } from './sheets.jsx'

describe('"Next time" reps on the finish summary (#2065)', () => {
  it('a per-side lift says the reps for each side', () => {
    expect(nextReps({ r: 20, sides: { L: 10, R: 10 } })).toBe('10 per side')
    expect(nextReps({ r: 19, sides: { L: 10, R: 9 } })).toBe('L 10 · R 9')
  })
  it('any other lift keeps its reps, and a 5/3/1 top set its plus', () => {
    expect(nextReps({ r: 8 })).toBe('8')
    expect(nextReps({ r: 1, amrap: true })).toBe('1+')
  })
})
