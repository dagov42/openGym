import { describe, expect, it } from 'vitest'
import { saveGroupToRoutine, clearGroupInRoutine } from './routine-groups.js'

const routine = () => ({ id: 'push', ex: [{ id: 'bench' }, { id: 'row' }, { id: 'curl' }] })
const active = (r = routine()) => ({
  routines: [r],
  entries: [
    { id: 'bench', rid: 'push', slotAt: 0, sg: 'sg-1' },
    { id: 'row', rid: 'push', slotAt: 1, sg: 'sg-1' },
    { id: 'curl', rid: 'push', slotAt: 2 },
  ],
})

describe('saving a live superset to the plan', () => {
  it('writes the tag to the adjacent routine slots', () => {
    const r = routine(), a = active(r)
    expect(saveGroupToRoutine(a.entries, a.routines, 0)).toBe(true)
    expect(r.ex.map(x => x.sg)).toEqual(['sg-1', 'sg-1', undefined])
  })

  it('does not write across routines or non-adjacent slots', () => {
    const r = routine(), a = active(r)
    a.entries[1] = { ...a.entries[1], rid: 'other' }
    expect(saveGroupToRoutine(a.entries, a.routines, 0)).toBe(false)
    expect(r.ex[0].sg).toBeUndefined()

    const r2 = routine()
    r2.ex = [{ id: 'bench' }, { id: 'curl' }, { id: 'row' }]
    const a2 = { routines: [r2], entries: [
      { id: 'bench', rid: 'push', slotAt: 0, sg: 'sg-1' },
      { id: 'row', rid: 'push', slotAt: 2, sg: 'sg-1' },
    ] }
    expect(saveGroupToRoutine(a2.entries, a2.routines, 0)).toBe(false)
  })

  it('clears the tag when the group is removed', () => {
    const r = routine(), a = active(r)
    saveGroupToRoutine(a.entries, a.routines, 0)
    a.entries[0].sg = undefined
    expect(clearGroupInRoutine(a.entries, a.routines, 0)).toBe(true)
    expect(r.ex[0].sg).toBeUndefined()
  })
})
