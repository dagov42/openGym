import { describe, expect, it } from 'vitest'
import { dayPick, dayPickList, setDayPick } from './day-pick.js'
import { effectiveRoutineIds, dayOverridden } from './history.js'

const DAY = '2099-01-03'
const state = over => ({ routines: [{ id: 'a', name: 'Push', ex: [] }, { id: 'b', name: 'Pull', ex: [] }, { id: 'c', name: 'Core', ex: [] }], week: {}, dayPlan: {}, workouts: [], queue: null, ...over })

describe('several routines on one date', () => {
  it('reads a combined pick while its first id is still dayPlan', () => {
    const S = state({ dayPlan: { [DAY]: 'a' }, dayPlanIds: { [DAY]: ['a', 'c'] } })
    expect(dayPick(S, DAY)).toEqual(['a', 'c'])
    expect(effectiveRoutineIds(S, DAY)).toEqual(['a', 'c'])
    expect(dayOverridden(S, DAY)).toBe(true)
  })
  it('ignores a stale list after an older app changes dayPlan', () => {
    const S = state({ dayPlan: { [DAY]: 'b' }, dayPlanIds: { [DAY]: ['a', 'c'] } })
    expect(dayPickList(S, DAY)).toBeNull()
    expect(effectiveRoutineIds(S, DAY)).toEqual(['b'])
  })
  it('writes the first id to dayPlan and the list only for two or more', () => {
    const S = state()
    setDayPick(S, DAY, ['a', 'b'])
    expect(S.dayPlan[DAY]).toBe('a')
    expect(S.dayPlanIds[DAY]).toEqual(['a', 'b'])
    setDayPick(S, DAY, 'rest')
    expect(S.dayPlan[DAY]).toBe('rest')
    expect(S.dayPlanIds).toBeUndefined()
    setDayPick(S, DAY, null)
    expect(S.dayPlan).toEqual({})
  })
})
