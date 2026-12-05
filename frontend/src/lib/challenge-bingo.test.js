import { describe, expect, it } from 'vitest'
import { bingoOn, bingoProgress, BINGO_CELLS } from './challenge-bingo.js'

const S = {
  unit: 'kg', weekStart: 1, workouts: [], bodyweight: [],
  challenges: { '2026-11': { picked: [{ id: 'workouts', n: 3 }, { id: 'newex', n: 1 }, { id: 'weeks', n: 1 }], done: ['workouts', 'newex'], at: 1 } },
}
const wo = (d, entries = []) => ({ id: d, d, start: new Date(d + 'T18:00:00').getTime(), entries })

describe('monthly bingo', () => {
  it('unlocks only after two quests are done', () => {
    expect(bingoOn({ workouts: [], challenges: undefined }, '2026-11')).toBe(false)
    expect(bingoOn(S, '2026-11')).toBe(true)
    expect(bingoOn({ ...S, challenges: { '2026-11': { picked: [{ id: 'workouts', n: 1 }], done: ['workouts'], at: 1 } } }, '2026-11')).toBe(false)
  })

  it('scores lines and a full card from the facts', () => {
    const empty = bingoProgress(S, '2026-11')
    expect(empty.lines).toBe(0)
    expect(empty.sparks).toBe(0)
    const ids = ['0043', '0025', '0031', '0861', '0274', '0685']
    const full = { ...S, bodyweight: [{ d: '2026-11-01', w: 80 }], workouts: Array.from({ length: 9 }, (_, i) => {
      const w = wo(`2026-11-0${i + 1}`, [{ id: ids[i % ids.length], sets: [{ w: 50, r: 5, done: true }, { w: 50, r: 5, done: true }] }])
      w.prs = i === 0 ? ['0043'] : []
      if (i === 1) w.entries.push({ id: '0685', sets: [{ min: 20, speed: 8, done: true }] })
      return w
    }) }
    full.workouts[0].start = new Date('2026-11-01T08:00:00').getTime()
    const b = bingoProgress(full, '2026-11')
    expect(b.cells.filter(c => c.done).length).toBeGreaterThanOrEqual(8)
    expect(b.full).toBe(true)
    expect(b.sparks).toBe(3)
  })

  it('has nine fixed cells', () => {
    expect(BINGO_CELLS).toHaveLength(9)
    expect(new Set(BINGO_CELLS.map(c => c.id)).size).toBe(9)
  })
})
