import { describe, expect, it } from 'vitest'
import { cascadeWeight } from './history.js'

// #2156: with the pre-edit weight, only rows that still held that weight follow the edit.
// Rows with their own load (a ladder through weights, or a pyramid) stay where they were.
describe('weight cascade with the old weight', () => {
  it('leaves a pyramid or ladder with its own loads alone', () => {
    const rows = [70, 95, 100, 110].map(w => ({ w, r: 8, done: false }))
    expect(cascadeWeight(rows, 1, 95, undefined, 0, { prev: 85 }).map(r => r.w)).toEqual([70, 95, 100, 110])
  })

  it('carries a flat edit into identical later rows and skips rows with another load', () => {
    const flat = [62.5, 60, 60].map(w => ({ w, r: 5, done: false }))
    expect(cascadeWeight(flat, 0, 62.5, undefined, 0, { prev: 60 }).map(r => r.w)).toEqual([62.5, 62.5, 62.5])
    const mixed = [65, 60, 70, 60].map(w => ({ w, r: 5, done: false }))
    expect(cascadeWeight(mixed, 0, 65, undefined, 0, { prev: 60 }).map(r => r.w)).toEqual([65, 65, 70, 65])
  })

  it('still handles a weight typed one key at a time, clearing and then entering a number', () => {
    const cleared = cascadeWeight([{ r: 5 }, { w: 60, r: 5 }], 0, null, undefined, 0, { prev: 60 })
    expect('w' in cleared[1]).toBe(false)
    expect(cascadeWeight([{ w: 7, r: 5 }, { r: 5 }], 0, 7, undefined, 0, { prev: undefined }).map(r => r.w)).toEqual([7, 7])
  })

  it('keeps the old wide behaviour for callers that do not pass the previous weight', () => {
    // The caller writes the edited row itself; cascadeWeight only rewrites the later rows.
    expect(cascadeWeight([60, 70, 60].map(w => ({ w, r: 8, done: false })), 0, 65).map(r => r.w)).toEqual([60, 65, 65])
  })

  it('matches every tap of one gesture against the rows from before its first tap', () => {
    const original = [100, 95, 85]
    const afterFirst = [{ w: 95, r: 5, done: false }, { w: 95, r: 5, done: false }, { w: 85, r: 5, done: false }]
    const afterSecond = cascadeWeight(afterFirst, 0, 90, undefined, 0, { prev: 100, original })
    expect(afterSecond.map(r => r.w)).toEqual([95, 95, 85])
    expect([90, ...afterSecond.slice(1).map(r => r.w)]).toEqual([90, 95, 85])
    const flat = [100, 100, 100]
    const firstStep = [{ w: 95 }, { w: 95 }, { w: 95 }]
    expect(cascadeWeight(firstStep, 0, 90, undefined, 0, { prev: 100, original: flat }).map(r => r.w)).toEqual([95, 90, 90])
  })
})
