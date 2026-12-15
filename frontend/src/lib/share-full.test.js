// "All sets" on the share sheet: every finished set grouped and labelled like the detail sheet,
// and the long layout that grows with the workout and stops at a cap.
import { describe, expect, it } from 'vitest'
import { fullWorkoutSets, fullExerciseCount } from './share-full.js'
import { layoutShareCard, shownElements, shareCardModel, FULL_MAX_HEIGHT, FULL_MIN_HEIGHT } from './share-card.js'

const S = (w, r, extra = {}) => ({ w, r, done: true, ...extra })
const names = { a: 'Bench press', b: 'Cable row', c: 'Pull-up', d: 'Plank', e: 'Treadmill', f: 'Lunge' }
const nameOf = e => names[e.id] || e.id
const plain = s => String(s).replace(/[⁦-⁩‎‏]/g, '')
const workout = (over = {}) => ({
  id: 'w', d: '2026-12-03', start: 0, end: 65 * 60000, name: 'Push Day', prs: ['a'],
  entries: [
    { id: 'a', target: { mode: 'reps' }, sets: [S(40, 10, { phase: 'warmup' }), S(60, 10), S(80, 8), S(90, 8, { done: false })] },
    { id: 'b', sg: 'g1', target: { mode: 'reps' }, sets: [S(70, 10)] },
    { id: 'c', sg: 'g1', target: { mode: 'reps', bodyweight: true }, sets: [S(0, 12), S(10, 6)] },
    { id: 'd', target: { mode: 'time' }, sets: [{ sec: 45, done: true }, { sec: 75, done: true }] },
    { id: 'e', target: { mode: 'cardio' }, sets: [{ min: 20, speed: 8, done: true }] },
  ],
  ...over,
})
const texts = sets => sets.map(s => plain(s.text))

describe('fullWorkoutSets', () => {
  it('lists every finished work set, numbered', () => {
    const g = fullWorkoutSets(workout(), { unit: 'kg', nameOf })
    const bench = g[0].exercises[0]
    expect(bench).toMatchObject({ id: 'a', name: 'Bench Press', pr: true })
    expect(bench.sets.map(s => s.n)).toEqual([1, 2])
    expect(texts(bench.sets)).toEqual(['60×10', '80×8'])
  })

  it('writes holds and cardio and keeps a superset together', () => {
    const g = fullWorkoutSets(workout(), { unit: 'kg', nameOf, speedUnit: 'kmh' })
    expect(texts(g.find(x => x.exercises[0].id === 'd').exercises[0].sets)).toEqual(['0:45', '1:15'])
    expect(texts(g.find(x => x.exercises[0].id === 'e').exercises[0].sets)[0]).toMatch(/^20 min @ 8/)
    expect(g.map(x => [x.superset, x.exercises.map(e => e.id)])).toEqual([[false, ['a']], [true, ['b', 'c']], [false, ['d']], [false, ['e']]])
    expect(texts(g[1].exercises[1].sets)).toEqual(['12', '+10 × 6'])
    expect(fullExerciseCount(g)).toBe(5)
  })

  it('leaves warm-ups out, or marks them without a number when asked', () => {
    expect(fullWorkoutSets(workout(), { unit: 'kg', nameOf })[0].exercises[0].sets.some(s => s.warmup)).toBe(false)
    const sets = fullWorkoutSets(workout(), { unit: 'kg', nameOf, warmups: true })[0].exercises[0].sets
    expect(sets.map(s => [s.n, s.warmup])).toEqual([[null, true], [1, false], [2, false]])
  })

  it('marks the sets that set a record', () => {
    const recordsOf = e => (e.id === 'a' ? [[], [], ['weight'], []] : [])
    const sets = fullWorkoutSets(workout(), { unit: 'kg', nameOf, recordsOf })[0].exercises[0].sets
    expect(sets.map(s => s.pr)).toEqual([false, true])
  })
})

const measure = (text, weight, size) => String(text).length * size * 0.5
const layoutOf = (w, over = {}) => {
  const model = shareCardModel(w, { unit: 'kg', nameOf })
  return layoutShareCard(model, { template: 'full', show: shownElements(), measure, full: fullWorkoutSets(w, { unit: 'kg', nameOf }), ...over })
}
const itemTexts = l => l.items.filter(i => i.kind === 'text').map(i => plain(i.text))

describe('full layout', () => {
  it('has the title, every set and the superset, and a trophy for the record', () => {
    const l = layoutOf(workout())
    const all = itemTexts(l)
    expect(all).toContain('Push Day')
    expect(all).toContain('60×10')
    expect(all).toContain('Superset')
    expect(all).toContain('1:15')
    expect(l.items.some(i => i.kind === 'trophy')).toBe(true)
    expect(l.items.some(i => i.kind === 'brand')).toBe(true)
    expect(l.more).toBe(0)
    expect(l.width).toBe(1080)
    expect(l.height).toBeGreaterThanOrEqual(FULL_MIN_HEIGHT)
  })

  it('grows with the workout', () => {
    const many = n => workout({ entries: Array.from({ length: n }, (_, i) => ({ id: 'x' + i, target: { mode: 'reps' }, sets: [S(50, 10), S(55, 8), S(60, 6)] })) })
    expect(layoutOf(many(8)).height).toBeGreaterThan(layoutOf(many(4)).height)
  })

  it('stops at the cap and says how many more', () => {
    const w = workout({ entries: Array.from({ length: 60 }, (_, i) => ({ id: 'x' + i, target: { mode: 'reps' }, sets: [S(50, 10), S(55, 8), S(60, 6), S(60, 6)] })) })
    const l = layoutOf(w)
    expect(l.height).toBeLessThanOrEqual(FULL_MAX_HEIGHT)
    expect(l.more).toBeGreaterThan(0)
    expect(itemTexts(l)).toContain(`and ${l.more} more`)
    expect(l.items.filter(i => i.kind === 'text').every(i => i.y <= l.height)).toBe(true)
  })

  it('mirrors for right-to-left languages', () => {
    const l = layoutOf(workout(), { rtl: true })
    expect(l.rtl).toBe(true)
    const title = l.items.find(i => i.kind === 'text' && i.text === 'Push Day')
    expect(title.x).toBe(1080 - 96)
    const at = l.items.findIndex(i => i.kind === 'text' && plain(i.text) === '60×10')
    const set = l.items[at], num = l.items[at - 1]
    expect(num.text).toBe('1')
    expect(set.x).toBeLessThan(num.x)
  })
})
