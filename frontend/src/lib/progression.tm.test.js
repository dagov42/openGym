import { describe, expect, it } from 'vitest'
import { nextPrescription, policyFor, ROUTINE_POLICIES } from './progression.js'
import { buildSessionEntries } from './session-start.js'

const S = { unit: 'kg', workouts: [], routines: [], exWeights: {}, stackWeights: {} }
const cfg = { id: '0025', prog: 'wendler', tm: 100, sets: 3, reps: 5, inc: 2.5 }

describe('training-max rules in progression', () => {
  it('hands 5/3/1 to the training-max engine and starts at week one from the plan TM', () => {
    const p = nextPrescription(S, cfg, null)
    expect(p).toMatchObject({ policy: 'wendler', kind: 'hold', tm: 100, wk: 0, sets: 3, reps: 5, rowReps: [5, 5, 5], rowWeights: [65, 75, 85] })
    expect(p.rowAmrap).toEqual([false, false, true])
  })

  it('acts as an exercise rule only, never a routine or profile default', () => {
    expect(policyFor(cfg, null, 'reps')).toBe('wendler')
    expect(policyFor({ id: '0025' }, { prog: 'wendler' }, 'reps')).toBe('off')
    expect(ROUTINE_POLICIES).not.toContain('wendler')
    expect(ROUTINE_POLICIES).not.toContain('accumulation')
  })

  it('stamps the TM, week and per-row weights on a built session', () => {
    const r = { id: 'r1', name: 'TM', ex: [cfg] }
    const entry = buildSessionEntries(S, r)[0]
    expect(entry.target).toMatchObject({ tm: 100, tmU: 'kg', wk: 0, rowWeights: [65, 75, 85], rowReps: [5, 5, 5] })
    expect(entry.sets.filter(s => !s.warmup).map(s => s.w)).toEqual([65, 75, 85])
  })
})
