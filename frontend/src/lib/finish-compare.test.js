import { describe, it, expect } from 'vitest'
import { finishCompare, trendOf, holdTrendOf } from './finish-compare.js'

const set = (w, r, extra = {}) => ({ w, r, done: true, ...extra })
const routine = { id: 'r1', name: 'A', prog: 'linear', ex: [{ id: 'bench', sets: 3, reps: 5, weight: 60, mode: 'reps' }] }
const workout = (id, d, sets, more = {}) => ({ id, d, start: Date.parse(d + 'T10:00:00'), end: Date.parse(d + 'T11:00:00'),
  entries: [{ id: 'bench', rid: 'r1', target: { ...routine.ex[0] }, sets }], ...more })

describe('last time and next time on the finish summary (#324)', () => {
  it('compares by the heaviest set, then by reps', () => {
    expect(trendOf([set(62.5, 5)], [set(60, 6)])).toBe(1)
    expect(trendOf([set(60, 5), set(60, 5)], [set(60, 5), set(60, 6)])).toBe(-1)
    expect(trendOf([set(60, 5)], [set(60, 5)])).toBe(0)
    expect(trendOf([set(60, 5)], null)).toBeNull()
  })
  it('finds the previous session of the exercise and leaves warm-ups out', () => {
    const prev = workout('w1', '2026-10-01', [set(20, 5, { phase: 'warmup' }), set(60, 5), set(60, 5), set(60, 4)])
    const now = workout('w2', '2026-10-03', [set(60, 5), set(60, 5), set(60, 5)])
    const st = { unit: 'kg', routines: [routine], workouts: [prev, now], exWeights: {} }
    const [row] = finishCompare(st, now)
    expect(row.last).toEqual([{ w: 60, r: 5 }, { w: 60, r: 5 }, { w: 60, r: 4 }])
    expect(row.trend).toBe(1)
    expect(row.next).toBeTruthy()
    expect(row.next.w).toBeGreaterThanOrEqual(60)
  })
  it('a first time has no last, and a workout out of progression has no next', () => {
    const now = workout('w1', '2026-10-03', [set(60, 5)], { noProg: true })
    const [row] = finishCompare({ unit: 'kg', routines: [routine], workouts: [now] }, now)
    expect(row.last).toBeNull()
    expect(row.trend).toBeNull()
    expect(row.next).toBeNull()
  })
  // TestFlight 11-04: "Next time: 0 kg · a bit lighter" under every lift with pyramid sets and
  // auto-progression off. The target's weight (0 on a pyramid) was read as the next weight.
  it('pyramid sets: the heaviest set Start will build, never 0 kg lighter', () => {
    const cfg = { id: 'bench', sets: 4, reps: 10, weight: 0, mode: 'reps', pyramid: [12, 10, 8, 6] }
    const pyr = { id: 'r1', name: 'A', ex: [cfg] }
    const now = workout('w2', '2026-10-03', [set(40, 12), set(45, 10), set(50, 8), set(55, 6)])
    now.entries[0].target = { ...cfg }
    const [row] = finishCompare({ unit: 'kg', routines: [pyr], workouts: [now], exWeights: {} }, now)
    expect(row.next).toMatchObject({ w: 55, r: 6, kind: 'hold' })
  })
  it('progression off: the same again, not lighter', () => {
    const off = { id: 'r1', name: 'A', prog: 'off', ex: [{ id: 'bench', sets: 3, reps: 5, weight: 0, mode: 'reps' }] }
    const now = workout('w2', '2026-10-03', [set(60, 5), set(60, 5)])
    now.entries[0].target = { ...off.ex[0] }
    const [row] = finishCompare({ unit: 'kg', routines: [off], workouts: [now], exWeights: {} }, now)
    expect(row.next?.kind).not.toBe('down')
    expect(row.next?.w).not.toBe(0)
    if (row.next) expect(row.next).toMatchObject({ w: 60, kind: 'hold' })
  })
})

describe('last time means this routine or any workout', () => {
  const r2 = { ...routine, id: 'r2', name: 'B' }
  const at = (id, d, rid, w) => workout(id, d, [set(w, 8)], { entries: [{
    id: 'bench', rid, target: { id: 'bench', sets: 3, reps: 8, mode: 'reps', weight: w }, sets: [set(w, 8)],
  }] })
  const prevA = at('w1', '2026-10-01', 'r1', 80)
  const prevB = at('w2', '2026-10-02', 'r2', 60)
  const now = at('w3', '2026-10-03', 'r1', 75)
  const st = { unit: 'kg', routines: [routine, r2], workouts: [prevA, prevB, now], exWeights: {} }

  it('uses the same routine by default', () => {
    expect(finishCompare(st, now)[0].last).toEqual([{ w: 80, r: 8 }])
  })
  it('uses any workout when the setting asks for it', () => {
    expect(finishCompare({ ...st, lastFrom: 'any' }, now)[0].last).toEqual([{ w: 60, r: 8 }])
  })
})

describe('bodyweight linear progression adding a set', () => {
  it('is a step up, not lighter when the reps per set reset', () => {
    const cfg = { id: '0652', sets: 2, reps: 8, repsMin: 8, repsMax: 9, weight: 0, mode: 'reps', prog: 'linear', bodyweight: true }
    const r = { id: 'r1', name: 'A', prog: 'linear', ex: [cfg] }
    const mk = (id, d, target, reps) => ({ id, d, start: Date.parse(d + 'T10:00:00'), end: Date.parse(d + 'T11:00:00'),
      entries: [{ id: '0652', rid: 'r1', target, sets: reps }] })
    const prev = mk('w1', '2026-10-01', { ...cfg, sets: 2, reps: 9 }, [{ r: 8, done: true }, { r: 8, done: true }])
    const now = mk('w2', '2026-10-03', { ...cfg, sets: 2, reps: 9 }, [{ r: 9, done: true }, { r: 9, done: true }])
    const row = finishCompare({ unit: 'kg', routines: [r], workouts: [prev, now], exWeights: {} }, now)[0]
    expect(row.next).toMatchObject({ sets: 3, r: 8 })
    expect(row.next.kind).toBe('up')
  })
})

// Night QA 146: "Next time: 0 kg × 13 · same again" under a band curl and a dip.
// #1964: a mixed top-set/back-off session can keep the same next weight while the rep target is
// higher; "same again" would describe the wrong prescription.
describe('next time after a mixed-weight session', () => {
  it('does not say same again when the next weight is equal but the reps climb', () => {
    const cfg = { id: 'bench', sets: 3, reps: 10, weight: 150, mode: 'reps' }
    const r = { id: 'r1', name: 'A', prog: 'off', ex: [cfg] }
    const now = workout('w1', '2026-10-03', [set(150, 4), set(150, 3), set(150, 4)])
    now.entries[0].target = { ...cfg }
    expect(finishCompare({ unit: 'kg', routines: [r], workouts: [now], exWeights: {} }, now)[0].next).toMatchObject({ w: 150, r: 10, kind: 'up' })
  })
})

describe('next time for lifts with no weight', () => {
  const BANDS = [{ id: 'r', name: 'Red', color: '#eb5757' }, { id: 'g', name: 'Green', color: '#27ae60' }]
  it('a dip that gets one rep more: no 0 kg, and it is a step up', () => {
    const cfg = { id: '0251', sets: 2, reps: 6, weight: 0, mode: 'reps' }
    const r = { id: 'r1', name: 'A', ex: [cfg] }
    const now = { id: 'w1', d: '2026-10-03', start: 1, end: 2, entries: [{ id: '0251', rid: 'r1', target: { ...cfg }, sets: [set(0, 6), set(0, 6)] }] }
    const [row] = finishCompare({ unit: 'kg', routines: [r], workouts: [now], exWeights: {} }, now)
    expect(row.next.w).toBeNull()
    if (row.next.r > 6) expect(row.next.kind).toBe('up')
  })
  it('a band curl that climbs a band names the band and calls it a step up', () => {
    const cfg = { id: '0005', sets: 2, reps: 12, weight: 0, mode: 'reps', bands: ['r'] }
    const r = { id: 'r1', name: 'A', ex: [cfg] }
    const now = { id: 'w1', d: '2026-10-03', start: 1, end: 2, entries: [{ id: '0005', rid: 'r1', target: { ...cfg }, sets: [set(0, 12, { bands: ['r'] }), set(0, 12, { bands: ['r'] })] }] }
    const [row] = finishCompare({ unit: 'kg', bands: BANDS, routines: [r], workouts: [now], exWeights: {} }, now)
    expect(row.next).toMatchObject({ w: null, r: 12, bands: ['g'], kind: 'up' })
  })
})

// P2 (1.4.5 UX round): a plank appeared nowhere in the summary. Holds are rows like lifts.
describe('timed holds on the finish summary', () => {
  const hold = (sec, extra = {}) => ({ sec, w: 0, done: true, ...extra })
  const plankCfg = { id: 'plank-x', sets: 3, sec: 45, weight: 0, mode: 'time', bodyweight: true }
  const core = { id: 'r2', name: 'Core', prog: 'time', ex: [plankCfg] }
  const session = (id, d, sets, more = {}) => ({ id, d, start: Date.parse(d + 'T10:00:00'), end: Date.parse(d + 'T10:20:00'),
    entries: [{ id: 'plank-x', rid: 'r2', target: { ...plankCfg }, sets }], ...more })

  it('a hold gets a row: today, last time, the arrow by time held, and what Start opens at next', () => {
    const prev = session('h1', '2026-10-01', [hold(45), hold(45), hold(40)])
    const now = session('h2', '2026-10-03', [hold(20, { phase: 'warmup' }), hold(45), hold(45), hold(45), { sec: 45, w: 0 }])
    const st = { unit: 'kg', routines: [core], workouts: [prev, now], exWeights: {} }
    const [row] = finishCompare(st, now)
    expect(row.id).toBe('plank-x')
    expect(row.today).toEqual([])
    expect(row.holds).toEqual([{ sec: 45, w: 0 }, { sec: 45, w: 0 }, { sec: 45, w: 0 }])
    expect(row.lastHolds).toEqual([{ sec: 45, w: 0 }, { sec: 45, w: 0 }, { sec: 40, w: 0 }])
    expect(row.trend).toBe(1)
    // every set held in full, "Add time" on: the target goes up, and the summary says so
    expect(row.nextHold.sec).toBeGreaterThan(45)
    expect(row.nextHold.kind).toBe('up')
    expect(row.nextHold.w).toBeNull()
    expect(row.next).toBeNull()
  })
  it('came up short: the same hold again; no routine or no progression: no promise', () => {
    const now = session('h2', '2026-10-03', [hold(45), hold(30), hold(25)])
    const [row] = finishCompare({ unit: 'kg', routines: [core], workouts: [now], exWeights: {} }, now)
    expect(row.trend).toBeNull()
    expect(row.lastHolds).toBeNull()
    expect(row.nextHold).toMatchObject({ sec: 45, kind: 'hold' })
    const free = { ...now, entries: [{ ...now.entries[0], rid: undefined }] }
    expect(finishCompare({ unit: 'kg', routines: [core], workouts: [free] }, free)[0].nextHold).toBeNull()
    const off = { ...now, noProg: true }
    expect(finishCompare({ unit: 'kg', routines: [core], workouts: [off] }, off)[0].nextHold).toBeNull()
  })
  it('a per-side hold keeps its sides, and added weight decides the arrow first', () => {
    const cfg = { ...plankCfg, side: true, sets: 1 }
    const r = { ...core, ex: [cfg] }
    const mk = (id, d, sets) => ({ ...session(id, d, sets), entries: [{ id: 'plank-x', rid: 'r2', target: cfg, sets }] })
    const prev = mk('s1', '2026-10-01', [hold(30, { side: 'L', w: 5 }), hold(30, { side: 'R', w: 5 })])
    const now = mk('s2', '2026-10-03', [hold(30, { side: 'L', w: 10 }), hold(20, { side: 'R', w: 10 })])
    const [row] = finishCompare({ unit: 'kg', routines: [r], workouts: [prev, now], exWeights: {} }, now)
    expect(row.holds).toEqual([{ sec: 30, w: 10, side: 'L' }, { sec: 20, w: 10, side: 'R' }])
    expect(row.trend).toBe(1)
    expect(holdTrendOf([{ sec: 30, w: 0 }], [{ sec: 45, w: 0 }])).toBe(-1)
    expect(holdTrendOf([{ sec: 30, w: 0 }], [{ sec: 30, w: 0 }])).toBe(0)
    expect(row.nextHold?.side).toBe(true)
  })
  it('reps and holds in one exercise share one row, and cardio still stays out', () => {
    const sets = [{ w: 0, r: 10, done: true }, { w: 0, r: 8, done: true }, hold(45), hold(40)]
    const now = { ...session('m1', '2026-10-03', sets), entries: [
      { id: 'plank-x', target: { id: 'plank-x', sets: 4, reps: 10, weight: 0, mode: 'reps' }, sets },
      { id: 'run-x', target: { mode: 'cardio', min: 20, speed: 8 }, sets: [{ min: 20, speed: 8, done: true }] },
    ] }
    const rows = finishCompare({ unit: 'kg', routines: [], workouts: [now] }, now)
    expect(rows).toHaveLength(1)
    expect(rows[0].today).toEqual([{ w: 0, r: 10 }, { w: 0, r: 8 }])
    expect(rows[0].holds).toEqual([{ sec: 45, w: 0 }, { sec: 40, w: 0 }])
  })
  it('a lift row is exactly what it was: no hold fields on it', () => {
    const now = workout('w1', '2026-10-03', [set(60, 5)])
    const [row] = finishCompare({ unit: 'kg', routines: [routine], workouts: [now], exWeights: {} }, now)
    expect(Object.keys(row).sort()).toEqual(['id', 'last', 'next', 'today', 'trend'])
  })
})


// #2066: assistance is the load, so less assistance is progress; #2065: per-side reps are per side.
describe('assisted lifts and per-side next time', () => {
  const set = (w, r) => ({ w, r, done: true })
  const sided = (L, R) => ({ w: 12, r: L + R, done: true, sides: { L: { w: 12, r: L, done: true }, R: { w: 12, r: R, done: true } } })
  it('assisted: a lower assistance is the step up, both in the trend and in Next time', () => {
    expect(trendOf([set(25, 10)], [set(30, 10)], { helps: true })).toBe(1)
    const cfg = { id: '0017', sets: 1, reps: 10, weight: 25, inc: 5 }
    const r = { id: 'r1', name: 'A', prog: 'linear', ex: [cfg] }
    const prev = { id: 'w1', d: '2026-10-01', entries: [{ id: '0017', rid: 'r1', target: cfg, sets: [set(30, 10)] }] }
    const now = { id: 'w2', d: '2026-10-03', entries: [{ id: '0017', rid: 'r1', target: cfg, sets: [set(25, 10)] }] }
    const row = finishCompare({ unit: 'kg', routines: [r], workouts: [prev, now], exWeights: {} }, now)[0]
    expect(row.trend).toBe(1)
    expect(row.next.kind).toBe('up')
  })
  it('per-side gives each side its reps while keeping the total in r', () => {
    const cfg = { id: '0025', sets: 2, reps: 20, weight: 12, mode: 'reps', side: true }
    const r = { id: 'r1', name: 'A', prog: 'off', ex: [cfg] }
    const now = { id: 'w1', d: '2026-10-03', entries: [{ id: '0025', rid: 'r1', target: cfg, sets: [sided(10, 10), sided(10, 10)] }] }
    expect(finishCompare({ unit: 'kg', routines: [r], workouts: [now], exWeights: {} }, now)[0].next).toMatchObject({ w: 12, r: 20, sides: { L: 10, R: 10 }, kind: 'hold' })
  })
})

describe('bands with a resistance (#2062)', () => {
  const bands = [{ id: 'r', name: 'Red', kg: 10 }, { id: 'g', name: 'Green', kg: 15 }, { id: 'n', name: 'Plain' }]
  const s = (r, id, w = 0) => ({ w, r, bands: [id] })
  it('counts band load in the trend, and assistance inverts it', () => {
    expect(trendOf([s(10, 'g')], [s(15, 'r')], { bands })).toBe(1)
    expect(trendOf([s(15, 'r')], [s(10, 'g')], { bands })).toBe(-1)
    expect(trendOf([s(8, 'g')], [s(8, 'r')], { bands, helps: true })).toBe(-1)
  })
  it('leaves an unknown band resistance to the reps', () => {
    expect(trendOf([s(10, 'n')], [s(15, 'r')], { bands })).toBe(-1)
  })
})
