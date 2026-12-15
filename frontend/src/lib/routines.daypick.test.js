import { describe, expect, it } from 'vitest'
import { deleteRoutine, restoreRoutine, routineSnapshot } from './routines.js'

describe('routine delete keeps a combined date', () => {
  it('removes one routine from the list and Undo puts the whole pick back', () => {
    const S = { routines: [{ id: 'a', name: 'A', ex: [] }, { id: 'b', name: 'B', ex: [] }, { id: 'c', name: 'C', ex: [] }], week: {}, dayPlan: { '2099-01-01': 'a' }, dayPlanIds: { '2099-01-01': ['a', 'b', 'c'] } }
    const snap = routineSnapshot(S, 'a')
    deleteRoutine(S, 'a')
    expect(S.dayPlan['2099-01-01']).toBe('b')
    expect(S.dayPlanIds['2099-01-01']).toEqual(['b', 'c'])
    restoreRoutine(S, snap)
    expect(S.dayPlan['2099-01-01']).toBe('a')
    expect(S.dayPlanIds['2099-01-01']).toEqual(['a', 'b', 'c'])
  })
})
