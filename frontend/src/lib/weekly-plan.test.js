import { describe, expect, it } from 'vitest'
import { plannedWeek, plannedMuscleBalance, weeklyPlanWarnings, weeklyPlanBalance, HEAVY_SESSION_SETS } from './weekly-plan.js'

const ex = (id, sets) => ({ id, sets, reps: 10 })
const routine = (id, name, exercises) => ({ id, name, ex: exercises })
const S = () => ({
  weekStart: 1,
  routines: [
    routine('r1', 'Push', [ex('0025', 4), ex('0294', 4)]),   // 8
    routine('r2', 'Legs', [ex('0043', 8), ex('0463', 6)]),     // 14, heavy
    routine('r3', 'Pull', [ex('0027', 4)]),
    routine('r4', 'Lonely', [ex('0025', 3)]),
    routine('r5', 'Unplanned', [ex('0025', 3)]),
  ],
  week: { 1: ['r1'], 2: ['r2'], 4: ['r3'] },
  dayPlan: {},
})

describe('the planned week balance', () => {
  it('reads the weekday table and day pins', () => {
    const s = S()
    s.dayPlan['2026-11-02'] = 'rest'
    const days = plannedWeek(s, '2026-11-04')
    expect(days.map(d => d.routineIds)).toEqual([[], ['r2'], [], ['r3'], [], [], []])
    expect(days[1].sets).toBe(14)
    expect(days[1].heavy).toBe(true)
  })

  it('compares planned sets with the profile targets', () => {
    const rows = plannedMuscleBalance(S(), '2026-11-04')
    expect(rows.find(r => r.slug === 'chest')).toMatchObject({ lo: 10, hi: 20, status: 'below' })
    expect(rows.find(r => r.slug === 'quadriceps').sets).toBeGreaterThan(0)
  })

  it('warns about two heavy days in a row, no rest and unplanned routines', () => {
    const s = S()
    s.week = { 1: ['r1', 'r2'], 2: ['r2'], 3: ['r1'], 4: ['r3'], 5: ['r1'], 6: ['r4'], 0: ['r4'] }
    const warnings = weeklyPlanWarnings(s, '2026-11-04')
    expect(warnings.some(w => w.kind === 'heavy')).toBe(true)
    expect(warnings.some(w => w.kind === 'no-rest')).toBe(true)
    expect(warnings.some(w => w.kind === 'unplanned')).toBe(true)
    const balanced = weeklyPlanBalance(S(), '2026-11-04')
    expect(balanced.muscles.length).toBeGreaterThan(5)
    expect(HEAVY_SESSION_SETS).toBeGreaterThan(0)
  })

  it('treats loop routines as planned, not unplanned', () => {
    const s = S()
    s.rotation = { sequence: ['r1', 'r2', 'rest'] }
    const warnings = weeklyPlanWarnings(s, '2026-11-04')
    const unplanned = warnings.find(w => w.kind === 'unplanned')
    expect(unplanned.routines.map(r => r.id)).not.toContain('r1')
  })
})
