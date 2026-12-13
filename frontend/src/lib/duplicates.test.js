import { describe, expect, it } from 'vitest'
import { duplicateGroups, workoutSignature, mergeDuplicateGroup, deleteDuplicateGroup } from './duplicates.js'

const set = (w, r, extra = {}) => ({ w, r, done: true, ...extra })
const workout = (id, d, start, entries, extra = {}) => ({ id, d, start, end: start + 3600000, name: 'Push', routineIds: ['r1'], entries, ...extra })
const S = () => ({
  workouts: [
    workout('w1', '2026-11-02', 1000, [{ id: '0025', sets: [set(80, 5), set(80, 5)] }]),
    workout('w2', '2026-11-02', 2000, [{ id: '0025', sets: [set(80, 5), set(80, 5)] }]),
    workout('w3', '2026-11-02', 3000, [{ id: '0294', sets: [set(14, 10)] }]),
    workout('w4', '2026-11-03', 4000, [{ id: '0025', sets: [set(80, 5)] }]),
    workout('w5', '2026-11-03', 5000, [{ id: '0025', sets: [set(80, 5)] }], { routineIds: ['r2'] }),
  ],
})

describe('probable duplicate workouts', () => {
  it('groups exact copies and same-routine overlapping sessions, but not another routine', () => {
    const groups = duplicateGroups(S())
    expect(groups).toHaveLength(1)
    expect(groups[0].date).toBe('2026-11-02')
    expect(groups[0].workouts.map(w => w.id)).toEqual(['w1', 'w2'])
    expect(groups[0].exact).toBe(true)
    // W3 is a different exercise set; w4/w5 are different routines on the same day.
    expect(groups[0].workouts.some(w => w.id === 'w3')).toBe(false)
  })

  it('keeps different sessions on the same date apart', () => {
    const s = S()
    s.workouts.push(workout('w6', '2026-11-02', 6000, [{ id: '0025', sets: [set(70, 8)] }], { name: 'Evening', routineIds: ['r3'] }))
    expect(duplicateGroups(s).flatMap(g => g.workouts.map(w => w.id))).not.toContain('w6')
  })

  it('merges unique sets and metadata into the earliest copy', () => {
    const s = S()
    s.workouts[0].note = 'morning'
    s.workouts[1].note = 'later'
    s.workouts[1].entries[0].sets.push(set(85, 3))
    s.workouts[1].prs = ['0025']
    const group = duplicateGroups(s)[0]
    const out = mergeDuplicateGroup(s, group)
    expect(out).toEqual({ merged: 'w1', removed: ['w2'] })
    expect(s.workouts.map(w => w.id)).toEqual(['w1', 'w3', 'w4', 'w5'])
    expect(s.workouts[0].entries[0].sets.map(x => x.w)).toEqual([80, 80, 85])
    expect(s.workouts[0].note).toBe('morning')
    expect(s.workouts[0].prs).toEqual(['0025'])
  })

  it('delete keeps one copy, and a missing keeper changes nothing', () => {
    const s = S()
    const group = duplicateGroups(s)[0]
    expect(deleteDuplicateGroup(s, group, 'w1')).toEqual(['w2'])
    expect(s.workouts.map(w => w.id)).toEqual(['w1', 'w3', 'w4', 'w5'])
    const again = S()
    expect(deleteDuplicateGroup(again, duplicateGroups(again)[0], 'nope')).toEqual([])
    expect(again.workouts).toHaveLength(5)
  })

  it('uses a content signature that changes when sets change', () => {
    const a = S().workouts[0], b = S().workouts[1]
    expect(workoutSignature(a)).toBe(workoutSignature(b))
    b.entries[0].sets.pop()
    expect(workoutSignature(a)).not.toBe(workoutSignature(b))
  })
})
