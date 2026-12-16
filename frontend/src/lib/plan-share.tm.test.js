import { describe, expect, it } from 'vitest'
import { exLine } from './history.js'
import { buildPlanBundle, parsePlan } from './plan-share.js'

const S = { unit: 'kg', routines: [{ id: 'r1', name: '5/3/1', ex: [{ id: '0025', sets: 3, reps: 5, weight: 60, prog: 'wendler', tm: 100, tmU: 'kg', tmInc: 2.5, accPct: 70, intSets: 4, intReps: 3, intPct: 85, intWins: 5 }] }], week: { 1: ['r1'] }, customEx: [] }

describe('training max in plan text and files', () => {
  it('shows the training max in the plan line instead of the flat load', () => {
    expect(exLine(S.routines[0].ex[0], 'kg')).toContain('TM 100 kg')
  })

  it('carries per-set rests through a plan file', () => {
    const S2 = { ...S, routines: [{ id: 'r1', name: 'Rests', ex: [{ id: '0025', sets: 3, reps: 5, weight: 60, setRests: [90, null, 0] }] }] }
    const bundle = buildPlanBundle(S2, 'R')
    expect(bundle.routines[0].ex[0].setRests).toEqual([90, null, 0])
    expect(parsePlan(JSON.stringify(bundle)).routines[0].ex[0].setRests).toEqual([90, null, 0])
  })

  it('carries the training-max numbers through a plan file and converts the TM unit', () => {
    const bundle = buildPlanBundle(S, 'TM')
    expect(bundle.routines[0].ex[0]).toMatchObject({ tm: 100, tmU: 'kg', tmInc: 2.5, accPct: 70, intSets: 4, intReps: 3, intPct: 85, intWins: 5 })
    const back = parsePlan(bundle, 'kg')
    expect(back.routines[0].ex[0]).toMatchObject({ tm: 100, tmU: 'kg', tmInc: 2.5, accPct: 70, intSets: 4, intReps: 3, intPct: 85, intWins: 5 })
  })
})
