import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { activeKcal, activeKcalParts, burnedKcal, exerciseKcal, bodyKgFor, FALLBACK_KG, MAX_HOURS, MET, cleanEnergySnapshot, energyOf, estimateWorkoutEnergy, reestimateWorkoutEnergy, weightForEnergy } from './active-energy.js'
import { healthRecords } from './health-connect.js'

// #724, D#917: a workout logged on the phone reached Apple Health and Health Connect with no
// active energy at all. It now carries an estimate: (MET - 1) × kg × hours.
const at = (h, m = 0) => new Date(2026, 8, 17, h, m).getTime()
const strength = { id: '0025', target: { mode: 'reps' }, sets: [{ w: 60, r: 8, done: true }] }
const treadmill = (min, extra = {}) => ({ id: '3666', target: { mode: 'cardio' }, sets: [{ min, speed: 5, done: true, ...extra }] })
const workout = (entries, extra = {}) => ({ id: 'w1', d: '2026-09-17', start: at(18), end: at(19), name: 'Push', entries, ...extra })

describe('activeKcal', () => {
  it('counts an hour of lifting at the strength MET, minus resting', () => {
    expect(activeKcal(workout([strength]), 80)).toBe(Math.round((MET.strength_training - 1) * 80))
  })
  it('counts logged cardio minutes at their own MET and the rest at strength', () => {
    const kcal = activeKcal(workout([treadmill(20), strength]), 80)
    const want = (MET.walking - 1) * 80 * (20 / 60) + (MET.strength_training - 1) * 80 * (40 / 60)
    expect(kcal).toBe(Math.round(want))
  })
  it('takes the session type for an all-cardio workout', () => {
    expect(activeKcal(workout([treadmill(60)]), 70)).toBe(Math.round((MET.walking - 1) * 70))
  })
  it('uses the planned type before the first set is ticked', () => {
    const planned = { id: '3666', target: { mode: 'cardio' }, sets: [{ min: 60, done: false }] }
    expect(activeKcal(workout([planned]), 70, { planned: 'walking' })).toBe(Math.round((MET.walking - 1) * 70))
  })
  it('lets how hard it felt nudge the cardio MET', () => {
    const easy = activeKcal(workout([treadmill(60, { rpe: 2 })]), 70)
    const hard = activeKcal(workout([treadmill(60, { rpe: 9 })]), 70)
    expect(hard).toBeGreaterThan(activeKcal(workout([treadmill(60)]), 70))
    expect(easy).toBeLessThan(hard)
  })
  it('caps a workout left running overnight', () => {
    const long = activeKcal(workout([strength], { end: at(18) + 10 * 3600e3 }), 80)
    expect(long).toBe(Math.round((MET.strength_training - 1) * 80 * MAX_HOURS))
  })
  it('is null without a real start and end', () => {
    expect(activeKcal(workout([strength], { end: at(17) }), 80)).toBeNull()
    expect(activeKcal(workout([strength], { start: undefined }), 80)).toBeNull()
  })
})

describe('report calories from saved energy', () => {
  const S = { unit: 'kg', workouts: [], bodyweight: [] }
  it('splits cardio entries and keeps the same total as activeKcal', () => {
    const w = workout([strength, treadmill(20, { rpe: 8 })])
    const parts = activeKcalParts(w, 80)
    expect(parts.kcal).toBe(activeKcal(w, 80))
    expect(Object.keys(parts.byEntry)).toEqual(['1'])
    expect(parts.byEntry[1]).toBe(Math.round((MET.walking * (0.6 + 0.08 * 8) - 1) * 80 * (20 / 60)))
    expect(activeKcalParts(workout([strength], { start: undefined }), 80)).toEqual({ kcal: null, byEntry: {} })
  })
  it('reads a saved estimate, and marks only non-estimates as measured', () => {
    const w = workout([strength], { bw: 80, energy: { kcal: 123, source: 'estimate', basis: 'active', method: 'met-v1', bodyKg: 80, weightSource: 'workout' } })
    expect(burnedKcal(S, w)).toMatchObject({ kcal: 123, measured: false, kg: 80, weight: 80, fromWorkout: true })
    expect(burnedKcal(S, { ...w, energy: { ...w.energy, kcal: 500, source: 'health' } })).toMatchObject({ kcal: 500, measured: true })
    expect(burnedKcal(S, { ...w, energy: { ...w.energy, kcal: 500, basis: 'total' } })).toBeNull()
  })
  it('falls back to the live estimate for an old workout without a snapshot', () => {
    const w = workout([strength], { bw: 80 })
    expect(burnedKcal(S, w)).toMatchObject({ kcal: activeKcal(w, 80), measured: false, kg: 80 })
    expect(burnedKcal(S, workout([strength], { start: undefined }))).toBeNull()
  })
  it('gives cardio entries their own estimated kcal, but not for a measured total', () => {
    const w = workout([strength, treadmill(20)], { bw: 80 })
    expect(exerciseKcal(S, w)[1]).toBeGreaterThan(0)
    expect(exerciseKcal(S, { ...w, energy: { kcal: 500, source: 'health', basis: 'active', bodyKg: 80 } })).toEqual({})
  })
})

describe('bodyKgFor', () => {
  it('takes the workout\'s own body weight, in kg', () => {
    expect(bodyKgFor({ unit: 'kg' }, { bw: 82 })).toBe(82)
    expect(bodyKgFor({ unit: 'lb' }, { bw: 220.46226218 })).toBeCloseTo(100, 5)
  })
  it('else the nearest weigh-in, however old', () => {
    const S = { unit: 'kg', bodyweight: [{ d: '2025-01-01', w: 90, t: new Date(2025, 0, 1).getTime() }] }
    expect(bodyKgFor(S, { start: at(18) })).toBe(90)
  })
  it('else a sane grown-up', () => {
    expect(bodyKgFor({}, { start: at(18) })).toBe(FALLBACK_KG)
  })
})

describe('in the health records', () => {
  const S = { unit: 'kg', workouts: [workout([strength], { bw: 80 })], bodyweight: [] }
  it('rides on each session when the hub allows it', () => {
    expect(healthRecords(S, { nameOf: e => e.id, kcal: true }).sessions[0].kcal).toBe(320)
  })
  it('stays off otherwise, so the record is what it was', () => {
    expect(healthRecords(S, { nameOf: e => e.id }).sessions[0]).not.toHaveProperty('kcal')
  })
})

describe('the native sides', () => {
  const swift = readFileSync(new URL('../../ios/App/App/AppleHealthPlugin.swift', import.meta.url), 'utf8')
  const java = readFileSync(new URL('../../android/app/src/main/java/ch/duartesantos/opengym/HealthWrite.java', import.meta.url), 'utf8')
  const manifest = readFileSync(new URL('../../android/app/src/main/AndroidManifest.xml', import.meta.url), 'utf8')
  it('Apple Health adds the estimate to the workout under its own sync id', () => {
    expect(swift).toMatch(/activeEnergyBurned/)
    expect(swift).toMatch(/builder\.add\(\[sample\]\)/)
    expect(swift).toMatch(/syncMetadata\(id \+ "-kcal"\)/)
  })
  it('Apple Health takes what a watch measured over the estimate (idea from #434)', () => {
    expect(swift).toMatch(/let measured = await measuredEnergy\(type, from: start, to: end\)[\s\S]*?HealthWriteCore\.kcal\(measured \?\? estimate\)/)
    // Not its own earlier estimates.
    expect(swift).toMatch(/func measuredEnergy[\s\S]*?bundleIdentifier != me/)
  })
  it('Health Connect writes an ActiveCaloriesBurnedRecord beside the session', () => {
    expect(java).toMatch(/new ActiveCaloriesBurnedRecord\(/)
    expect(java).toMatch(/"-kcal"/)
    expect(manifest).toMatch(/android\.permission\.health\.WRITE_ACTIVE_CALORIES_BURNED/)
    expect(manifest).toMatch(/android\.permission\.health\.WRITE_HEART_RATE/)
  })
})

describe('saved energy snapshots', () => {
  it('records the resolved weight and its source, and never calls 75 kg a workout weight', () => {
    const S = { unit: 'kg', bodyweight: [{ d: '2026-09-17', w: 80 }] }
    expect(weightForEnergy(S, { start: at(18), bw: 82 })).toEqual({ kg: 82, source: 'workout' })
    expect(weightForEnergy(S, { start: at(18) })).toEqual({ kg: 80, source: 'weigh-in' })
    expect(weightForEnergy({}, { start: at(18) })).toEqual({ kg: FALLBACK_KG, source: 'fallback' })
    const e = estimateWorkoutEnergy(S, workout([strength], { bw: 82 }))
    expect(e).toMatchObject({ source: 'estimate', basis: 'active', method: 'met-v1', bodyKg: 82, weightSource: 'workout' })
    expect(e.kcal).toBe(activeKcal(workout([strength], { bw: 82 }), 82))
  })
  it('keeps a saved snapshot over a later weigh-in; an invalid one falls back safely', () => {
    const w = workout([strength], { bw: 82, energy: { kcal: 123, source: 'estimate', basis: 'active', method: 'met-v1', bodyKg: 82, weightSource: 'workout' } })
    const S = { unit: 'kg', workouts: [w], bodyweight: [{ d: '2026-10-01', w: 100 }] }
    expect(energyOf(S, w)).toEqual(w.energy)
    expect(energyOf(S, { ...w, energy: { kcal: 'bad', source: 'estimate', basis: 'active' } })).toMatchObject({ kcal: activeKcal(w, 82) })
    expect(cleanEnergySnapshot({ kcal: -1, source: 'estimate', basis: 'active' })).toBeNull()
    expect(cleanEnergySnapshot({ kcal: 100, source: 'nope', basis: 'active' })).toBeNull()
  })
  it('recomputes after an edit with the old bodyKg, not a new weigh-in', () => {
    const old = { kcal: 320, source: 'estimate', basis: 'active', method: 'met-v1', bodyKg: 80, weightSource: 'weigh-in' }
    const w = workout([strength], { bw: 80 })
    expect(reestimateWorkoutEnergy(w, old)).toMatchObject({ kcal: 320, bodyKg: 80, weightSource: 'weigh-in' })
    expect(reestimateWorkoutEnergy(workout([strength], { bw: 80, end: at(18) + 2 * 3600e3 }), old).kcal).toBe(Math.round((MET.strength_training - 1) * 80 * 2))
    expect(reestimateWorkoutEnergy(w, { ...old, source: 'manual' })).toEqual({ ...old, source: 'manual' })
  })
})

describe('saved energy in health records', () => {
  it('writes the stored kcal instead of recalculating from today\'s weight', () => {
    const w = workout([strength], { bw: 80, energy: { kcal: 123, source: 'manual', basis: 'active', bodyKg: 80 } })
    const S = { unit: 'kg', workouts: [w], bodyweight: [{ d: '2026-10-01', w: 100 }] }
    expect(healthRecords(S, { nameOf: e => e.id, kcal: true }).sessions[0].kcal).toBe(123)
  })
  it('does not write total energy into the active field or re-estimate it', () => {
    const w = workout([strength], { bw: 80, energy: { kcal: 500, source: 'health', basis: 'total', bodyKg: 80 } })
    const S = { unit: 'kg', workouts: [w], bodyweight: [] }
    expect(healthRecords(S, { nameOf: e => e.id, kcal: true }).sessions[0]).not.toHaveProperty('kcal')
  })
})
