import { describe, expect, it } from 'vitest'
import { dataHealth } from './data-health.js'

const S = (over = {}) => ({
  workouts: [{ id: 'w1', d: '2026-11-01', routineIds: ['r1'], entries: [{ id: '0025', sets: [] }] }],
  routines: [{ id: 'r1', name: 'Push', ex: [{ id: '0025', sets: 3 }] }],
  customEx: [], bodyweight: [], measurements: [],
  ...over,
})

describe('data health', () => {
  it('passes a clean profile', () => {
    const r = dataHealth(S())
    expect(r.ok).toBe(true)
    expect(r.problems).toEqual([])
    expect(r.counts).toMatchObject({ workouts: 1, routines: 1 })
  })

  it('finds duplicate workout/routine ids and broken rows', () => {
    const r = dataHealth(S({
      workouts: [{ id: 'w1', entries: [] }, { id: 'w1', entries: [] }, { id: 'w2' }],
      routines: [{ id: 'r1', ex: [] }, { id: 'r1', ex: [] }],
    }))
    expect(r.ok).toBe(false)
    expect(r.problems.map(p => p.id)).toEqual(expect.arrayContaining(['duplicate-workouts', 'duplicate-routines', 'broken-workouts']))
    expect(r.problems.find(p => p.id === 'duplicate-workouts').samples).toEqual(['w1'])
  })

  it('flags orphan routine references in plans and workouts', () => {
    const r = dataHealth(S({
      workouts: [{ id: 'w1', entries: [], routineIds: ['gone'] }],
      week: { 1: ['r1', 'ghost'] }, dayPlan: { '2026-11-02': 'missing' },
    }))
    const p = r.problems.find(x => x.id === 'orphan-routines')
    expect(p.severity).toBe('warn')
    expect(p.samples).toEqual(expect.arrayContaining(['gone', 'ghost', 'missing']))
  })

  it('warns for unknown exercise ids but keeps catalogue/custom ones', () => {
    const r = dataHealth(S({
      workouts: [{ id: 'w1', entries: [{ id: '0025' }, { id: 'unknown' }] }],
      routines: [{ id: 'r1', ex: [{ id: 'c1' }, { id: '0799' }] }],
      customEx: [{ id: 'c1', n: 'Mine' }],
    }))
    expect(r.problems.find(p => p.id === 'unknown-exercises').samples).toEqual(['unknown'])
  })

  it('writes a copyable report', () => {
    const r = dataHealth(S({ week: { 1: ['ghost'] } }))
    expect(r.report).toContain('workouts: 1')
    expect(r.report).toContain('WARN orphan-routines: 1')
  })
})
