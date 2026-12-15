import { describe, expect, it } from 'vitest'
import { finishCompare } from './finish-compare.js'
import { buildSessionEntries } from './session-start.js'
import { buildCompletedWorkout } from './finish-workout.js'

const run = async (prog, n) => {
  const cfg = { id: '0025', sets: 3, reps: 10, repsMin: 8, inc: 2.5, prog, tm: 100 }
  const st = { unit: 'kg', exWeights: {}, routines: [{ id: 'A', name: 'Day A', ex: [cfg] }], workouts: [], week: {}, dayPlan: {} }
  let w = null
  for (let i = 0; i < n; i++) {
    const entries = buildSessionEntries(st, st.routines[0]).map(e => ({ ...e, rid: 'A', sets: e.sets.map(s => ({ ...s, done: true })) }))
    w = buildCompletedWorkout({ id: 'w' + i, d: `2026-08-0${i + 1}`, start: 1000 + i * 100000, routineIds: ['A'], name: 'x', entries }, { end: 1001 + i * 100000 })
    st.workouts.push(w)
  }
  return finishCompare(st, w)[0]
}

describe('next time under a training-max rule', () => {
  it('shows the heapy week top set and calls the deload a deload', async () => {
    const wk2 = await run('wendler', 2)
    expect(wk2.next).toMatchObject({ w: 95, r: 1, kind: 'up', amrap: true })
    expect((await run('wendler', 1)).next).toMatchObject({ w: 90, kind: 'up' })
    expect((await run('wendler', 3)).next.kind).toBe('deload')
  })
  it('accumulation never reads as lighter while it progresses', async () => {
    const seen = []
    for (let n = 1; n <= 8; n++) seen.push((await run('accumulation', n)).next.kind)
    expect(seen).not.toContain('down')
  })
})
