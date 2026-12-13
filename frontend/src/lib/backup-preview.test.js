import { describe, expect, it } from 'vitest'
import { backupPreview, previewChanges } from './backup-preview.js'

const set = (w, r) => ({ w, r, done: true })
const w = (id, d, name = 'Push') => ({ id, d, start: 1, name, entries: [{ id: '0025', sets: [set(80, 5)] }] })
const state = (extra = {}) => ({
  _ts: 2000,
  workouts: [w('b1', '2026-11-01'), w('b2', '2026-11-08')],
  routines: [{ id: 'r1', name: 'Push', ex: [] }],
  customEx: [{ id: 'c1', n: 'Mine' }],
  bodyweight: [{ d: '2026-11-01', w: 80 }],
  measurements: [{ d: '2026-11-01' }],
  activities: [],
  programmes: { p1: { name: 'Block' } },
  ...extra,
})

describe('backup preview', () => {
  it('summarises counts, dates, last workout, dropped rows and media', () => {
    const read = { state: state(), files: [{ hash: 'a', entry: { size: 100 } }, { hash: 'b', entry: { size: 250 } }], zip: true, dropped: 2 }
    const p = backupPreview(read, { _ts: 1000, workouts: [], routines: [] })
    expect(p.counts).toMatchObject({ workouts: 2, routines: 1, customEx: 1, bodyweight: 1, measurements: 1, programmes: 1 })
    expect(p.first).toBe('2026-11-01')
    expect(p.last).toBe('2026-11-08')
    expect(p.lastWorkout).toEqual({ d: '2026-11-08', name: 'Push' })
    expect(p.dropped).toBe(2)
    expect(p.media).toEqual({ files: 2, bytes: 350, zip: true })
    expect(p.age).toBe('newer')
    expect(p.replaces).toBe(true)
  })

  it('compares with the current profile and names counts only', () => {
    const read = { state: state(), files: [], zip: false, dropped: 0 }
    const p = backupPreview(read, { _ts: 3000, workouts: [w('c1', '2026-11-09')], routines: [{ id: 'r2' }, { id: 'r3' }], customEx: [{ id: 'c2' }], bodyweight: [{ d: '2026-11-09', w: 81 }], measurements: [{ d: '2026-11-09' }] })
    expect(p.age).toBe('older')
    expect(p.diff.workouts).toEqual({ added: 1, removed: 0 })
    expect(p.diff.routines).toEqual({ added: 0, removed: 1 })
    expect(previewChanges(p)).toEqual([
      { key: 'workouts', kind: 'added', n: 1, label: 'Workouts' },
      { key: 'routines', kind: 'removed', n: 1, label: 'Routines' },
    ])
  })

  it('is unknown without timestamps, and counts recent workouts against the window', () => {
    const now = Date.parse('2026-11-10T12:00:00Z')
    const p = backupPreview({ state: state({ _ts: undefined }), files: [] }, { _ts: 1 }, { now })
    expect(p.age).toBe('unknown')
    expect(p.recent).toBe(2)
  })
})
