import { describe, test, expect } from 'vitest'
import { createRoutine, updateRoutine, removeRoutine, weekdaysOf, routineWeekdays } from './routine-write.js'

const base = () => ({
  unit: 'kg',
  routines: [{ id: 'r1', name: 'Push', emoji: 'figureStrength', ex: [
    { id: '0025', sets: 4, reps: 6, weight: 80, mode: 'reps', restSec: 180, prog: 'double', warmups: [{ pct: 50, r: 8 }] },
    { id: '0025', sets: 2, reps: 12, weight: 60, mode: 'reps', note: 'back-off' },
  ] }],
  week: { 1: 'r1', 4: ['r1', 'x2'] },
  dayPlan: { '2026-11-10': 'r1', '2026-11-11': 'x2' },
})

describe('createRoutine', () => {
  test('what the editor would build, plus what was said', () => {
    const S = base()
    const r = createRoutine(S, { name: 'Legs', exercises: [{ exercise: 'squat', sets: 5, reps: 5, weight: 100, rest_sec: 150 }, { exercise: 'plank', seconds: 60 }], weekdays: ['tuesday', 5] }, { id: 'n1' })
    expect(r.problems).toBeUndefined()
    expect(r.routine).toEqual({ id: 'n1', name: 'Legs', emoji: 'figureStrength', ex: [
      { id: '0043', sets: 5, reps: 5, weight: 100, mode: 'reps', restSec: 150 },
      { id: '0463', sets: 3, sec: 60, weight: 0, mode: 'time', bodyweight: true },
    ] })
    expect(S.routines).toHaveLength(2)
    expect(S.week).toEqual({ 1: 'r1', 2: ['n1'], 4: ['r1', 'x2'], 5: ['n1'] })
  })
  test('weights in the other unit are stored in the profile\'s', () => {
    const S = { ...base(), unit: 'kg' }
    const r = createRoutine(S, { name: 'X', unit: 'lb', exercises: [{ exercise: 'squat', weight: 225 }] })
    expect(r.routine.ex[0].weight).toBe(102.1)
  })
  test('every problem at once, and nothing changed', () => {
    const S = base()
    const before = JSON.stringify(S)
    const r = createRoutine(S, { name: 'Push', exercises: [{ exercise: 'lever chest press' }, { exercise: 'squat', reps: 5, seconds: 30 }, { exercise: 'squat', sets: 99 }], weekdays: ['someday'] })
    expect(r.routine).toBeUndefined()
    expect(r.problems.map(p => p.field)).toEqual(['name', 'exercises[0].exercise', 'exercises[1]', 'exercises[2].sets', 'weekdays'])
    expect(r.problems[1].candidates.length).toBeGreaterThan(1)
    expect(JSON.stringify(S)).toBe(before)
  })
  test('plans per-side and alternatives without inventing a self-backup', () => {
    const r = createRoutine(base(), { name: 'Legs', exercises: [{ exercise: 'squat', per_side: true, alternatives: ['0025', '0294'] }] })
    expect(r.problems).toBeUndefined()
    expect(r.routine.ex[0]).toMatchObject({ id: '0043', side: true, subs: ['0025', '0294'] })
    expect(createRoutine(base(), { name: 'C', exercises: [{ exercise: 'treadmill', per_side: true }] }).problems[0].problem).toMatch(/per side/)
    expect(createRoutine(base(), { name: 'S', exercises: [{ exercise: 'squat', alternatives: ['0043'] }] }).problems[0].problem).toMatch(/primary/)
  })

  test('writes and clears a routine note', () => {
  const S = { ...base(), routines: [] }
  const made = createRoutine(S, { name: 'Noted', note: 'Strict rests', exercises: [{ exercise: 'squat' }] })
  expect(made.routine.note).toBe('Strict rests')
  expect(updateRoutine(S, made.routine.id, { note: 'Drop the last set' }).routine.note).toBe('Drop the last set')
  expect(updateRoutine(S, made.routine.id, { note: '   ' }).routine).not.toHaveProperty('note')
})

test('plans training-max policies with TM, step and intensification numbers', () => {
  const r = createRoutine(base(), { name: '531', exercises: [{ exercise: 'squat', policy: 'wendler', training_max: 100, training_max_increment: 2.5 }] })
  expect(r.problems).toBeUndefined()
  expect(r.routine.ex[0]).toMatchObject({ id: '0043', prog: 'wendler', tm: 100, tmU: 'kg', tmInc: 2.5 })
  const a = createRoutine(base(), { name: 'A', exercises: [{ exercise: 'squat', policy: 'accumulation', reps_min: 8, reps: 12, training_max: 100, accumulation_percent: 70, intensification_sets: 4, intensification_reps: 3, intensification_percent: 85, intensification_sessions: 5 }] })
  expect(a.routine.ex[0]).toMatchObject({ prog: 'accumulation', repsMin: 8, tm: 100, accPct: 70, intSets: 4, intReps: 3, intPct: 85, intWins: 5 })
  expect(createRoutine(base(), { name: 'Bad', exercises: [{ exercise: 'squat', training_max: 100 }] }).problems[0].field).toBe('exercises[0].training_max')
  expect(createRoutine(base(), { name: 'Bad', exercises: [{ exercise: 'squat', policy: 'wendler', reps_min: 14 }] }).problems.some(p => p.field === 'exercises[0].reps_min')).toBe(true)
})

test('plans phases and a contiguous superset in one phase', () => {
    const r = createRoutine(base(), { name: 'Phased', phases: ['mobility', 'work'], exercises: [
      { exercise: 'squat', phase: 'work', superset: 'legs', superset_name: 'Leg pair', superset_rest: 90, superset_gap: 15 },
      { exercise: 'bench press', phase: 'work', superset: 'legs', superset_name: 'Leg pair', superset_rest: 90, superset_gap: 15 },
    ] })
    expect(r.problems).toBeUndefined()
    expect(r.routine.phases).toEqual(['mobility', 'work'])
    expect(r.routine.ex.map(e => [e.phase, e.sg, e.sgName, e.sgRest, e.sgGap])).toEqual([
      ['work', 'legs', 'Leg pair', 90, 15], ['work', 'legs', 'Leg pair', 90, 15],
    ])
    expect(createRoutine(base(), { name: 'Bad', exercises: [{ exercise: 'squat', phase: 'work' }] }).problems[0].field).toBe('phases')
    expect(createRoutine(base(), { name: 'Gap', exercises: [
      { exercise: 'squat', superset: 'a' }, { exercise: 'bench press' }, { exercise: 'dumbbell curl', superset: 'a' },
    ] }).problems.some(p => /adjacent/.test(p.problem))).toBe(true)
  })

  test('cardio takes no reps or seconds', () => {
    expect(createRoutine(base(), { name: 'C', exercises: [{ exercise: 'treadmill', reps: 10 }] }).problems[0].problem).toMatch(/minutes/)
    expect(createRoutine(base(), { name: 'C', exercises: [{ exercise: 'treadmill' }] }).routine.ex[0]).toMatchObject({ id: '3666', min: 20 })
  })
})

describe('updateRoutine', () => {
  test('keeps what a slot had that the edit does not mention, slot by slot', () => {
    const S = base()
    const r = updateRoutine(S, 'r1', { exercises: [{ exercise: '0025', sets: 5 }, { exercise: 'bench press', reps: 15 }, { exercise: 'dumbbell curl' }] })
    expect(r.problems).toBeUndefined()
    expect(r.routine.ex[0]).toEqual({ id: '0025', sets: 5, reps: 6, weight: 80, mode: 'reps', restSec: 180, prog: 'double', warmups: [{ pct: 50, r: 8 }] })
    expect(r.routine.ex[1]).toEqual({ id: '0025', sets: 2, reps: 15, weight: 60, mode: 'reps', note: 'back-off' })
    expect(r.routine.ex[2]).toMatchObject({ id: '0294', sets: 3, reps: 10 })
    expect(r.routine.emoji).toBe('figureStrength')
    expect(S.week).toEqual(base().week, 'weekdays untouched without weekdays')
  })
  test('rename, append, and move to other weekdays', () => {
    const S = base()
    const r = updateRoutine(S, 'r1', { name: 'Push heavy', add_exercises: [{ exercise: 'plank' }], weekdays: ['wednesday'] })
    expect(r.routine.name).toBe('Push heavy')
    expect(r.routine.ex.map(e => e.id)).toEqual(['0025', '0025', '0463'])
    expect(S.week).toEqual({ 3: ['r1'], 4: ['x2'] })
    expect(routineWeekdays(S, 'r1')).toEqual(['wednesday'])
  })
  test('an unknown routine, a taken name', () => {
    expect(updateRoutine(base(), 'nope', { name: 'A' }).problems[0].field).toBe('routine_id')
    const S = base(); S.routines.push({ id: 'r2', name: 'Pull', ex: [] })
    expect(updateRoutine(S, 'r1', { name: 'pull' }).problems[0].problem).toMatch(/another routine/)
  })
})

describe('removeRoutine', () => {
  test('off every weekday and date, the other routines stay', () => {
    const S = base()
    const r = removeRoutine(S, 'r1')
    expect(r.routine.name).toBe('Push')
    expect(S.routines).toEqual([])
    expect(S.week).toEqual({ 4: ['x2'] })
    expect(S.dayPlan).toEqual({ '2026-11-11': 'x2' })
    expect(removeRoutine(S, 'r1').problems).toBeTruthy()
  })
})

test('weekdaysOf', () => {
  expect(weekdaysOf(['Monday', 0, 'monday'])).toEqual({ days: [0, 1] })
  expect(weekdaysOf([7]).problem).toBeTruthy()
  expect(weekdaysOf('monday').problem).toBeTruthy()
})

describe('warmup_rest_sec', () => {
  const slot = (S, ex) => updateRoutine(S, 'r1', { exercises: [{ exercise: '0025', ...ex }] }).routine.ex[0]
  test('seconds, 0 for no timer, "default" for the profile rule; omitted keeps what the slot had', () => {
    const S = base()
    expect(slot(S, { warmup_rest_sec: 45 })).toMatchObject({ warmupRestSec: 45 })
    const off = slot(S, { warmup_rest_sec: 0 })
    expect(off.warmupRestOff).toBe(true); expect('warmupRestSec' in off).toBe(false)
    expect(slot(S, {}).warmupRestOff).toBe(true)
    const back = slot(S, { warmup_rest_sec: 'default' })
    expect('warmupRestOff' in back || 'warmupRestSec' in back).toBe(false)
  })
  test('out of range is a problem, nothing saved', () => {
    const r = updateRoutine(base(), 'r1', { exercises: [{ exercise: '0025', warmup_rest_sec: -5 }] })
    expect(r.problems?.[0]?.field).toMatch(/warmup_rest_sec/)
  })
})

test('MCP superset labels are case-insensitive and capped like log_workout labels', () => {
  const r = createRoutine(base(), { name: 'Label case', exercises: [
    { exercise: 'squat', superset: 'A' }, { exercise: 'bench press', superset: 'a' },
  ] })
  expect(r.problems).toBeUndefined()
  expect(r.routine.ex.map(e => e.sg)).toEqual(['a', 'a'])
})
