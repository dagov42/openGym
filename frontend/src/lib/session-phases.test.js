import { describe, expect, it } from 'vitest'
import {
  PHASE_KINDS, DEFAULT_PHASES, WORK_PHASE,
  phaseKind, normalizePhases, isPhased, phaseOf, isTrainingPhase, isTrainingEntry,
  addPhase, removePhase, movePhase, withEntryPhase, withoutEntryPhases, phasesOf,
  phaseGroups, phaseKindsIn, combinePhaseLists, nextOpenPhaseIndex, phaseProgress,
} from './session-phases.js'
import { workoutVolume } from './history.js'
import { sessionPrs } from './finish-workout.js'

describe('session phases', () => {
  it('accepts only the known kinds and treats a flat routine as null', () => {
    expect(normalizePhases(undefined)).toBeNull()
    expect(normalizePhases([])).toBeNull()
    expect(normalizePhases(['mobility', 'nonsense', 'work', 'mobility'])).toEqual(['mobility', 'work'])
    expect(normalizePhases([{ kind: 'cooldown' }, { id: 'accessory' }])).toEqual(['cooldown', 'accessory', 'work'])
    expect(phaseKind('warmup')).toBeNull()
    expect(phaseKind({ name: 'work' })).toBe('work')
  })

  it('keeps Work mandatory and a flat routine has no phases', () => {
    expect(normalizePhases(['mobility'])).toEqual(['mobility', 'work'])
    expect(isPhased({ phases: ['work'] })).toBe(true)
    expect(isPhased({})).toBe(false)
    expect(phasesOf({ phases: ['accessory', 'work'] })).toEqual(['accessory', 'work'])
  })

  it('reads an entry phase and defaults legacy entries to work', () => {
    expect(phaseOf({ phase: 'mobility' })).toBe('mobility')
    expect(phaseOf({ target: { phase: 'accessory' } })).toBe('accessory')
    expect(phaseOf({})).toBe('work')
    expect(phaseOf({ phase: 'nonsense' })).toBe('work')
  })

  it('counts only work and accessory as training work', () => {
    expect(isTrainingPhase('work')).toBe(true)
    expect(isTrainingPhase('accessory')).toBe(true)
    expect(isTrainingPhase('mobility')).toBe(false)
    expect(isTrainingPhase('cooldown')).toBe(false)
    expect(isTrainingEntry({ phase: 'cooldown' })).toBe(false)
    expect(isTrainingEntry({})).toBe(true)
  })

  it('adds, removes and moves optional phases without losing Work', () => {
    expect(addPhase(['work'], 'mobility')).toEqual(['work', 'mobility'])
    expect(addPhase(['mobility', 'work'], 'mobility')).toEqual(['mobility', 'work'])
    expect(removePhase(['mobility', 'work', 'accessory'], 'work')).toEqual(['mobility', 'work', 'accessory'])
    expect(removePhase(['mobility', 'work', 'accessory'], 'accessory')).toEqual(['mobility', 'work'])
    expect(movePhase(['mobility', 'work', 'accessory'], 'accessory', -1)).toEqual(['mobility', 'accessory', 'work'])
    expect(movePhase(['mobility', 'work'], 'mobility', 1)).toEqual(['work', 'mobility'])
    expect(movePhase(['mobility', 'work'], 'mobility', -1)).toEqual(['mobility', 'work'])
  })

  it('assigns a phase and removes it cleanly when phases are turned off', () => {
    expect(withEntryPhase({ id: 'a' }, 'accessory')).toEqual({ id: 'a', phase: 'accessory' })
    expect(withEntryPhase({ id: 'a' }, 'nonsense').phase).toBe(WORK_PHASE)
    expect(withoutEntryPhases([{ id: 'a', phase: 'work' }, { id: 'b' }])).toEqual([{ id: 'a' }, { id: 'b' }])
  })

  it('groups entries in the routine phase order and puts stale phases in Work', () => {
    const entries = [{ id: 'a', phase: 'accessory' }, { id: 'b', phase: 'mobility' }, { id: 'c' }, { id: 'd', phase: 'gone' }]
    expect(phaseGroups(entries, ['mobility', 'work', 'accessory'])).toEqual([
      { kind: 'mobility', label: 'Mobility', training: false, entries: [entries[1]] },
      { kind: 'work', label: 'Work', training: true, entries: [entries[2], entries[3]] },
      { kind: 'accessory', label: 'Accessory', training: true, entries: [entries[0]] },
    ])
    expect(phaseGroups(entries, null)).toBeNull()
  })

  it('keeps non-training phases out of volume and PRs, and skips their remaining work', () => {
    const rows = [{ w: 100, r: 5, done: true }]
    expect(workoutVolume({ entries: [{ id: '0025', phase: 'work', sets: rows }] })).toBe(500)
    expect(workoutVolume({ entries: [{ id: '0025', phase: 'cooldown', sets: rows }] })).toBe(0)
    expect(workoutVolume({ entries: [{ id: '0025', phase: 'accessory', sets: rows }] })).toBe(500)
    const state = { unit: 'kg', workouts: [], bodyweight: [], exWeights: {} }
    expect(sessionPrs(state, [{ id: '0025', phase: 'cooldown', sets: rows }]).prs).toEqual([])
    const entries = [{ id: 'a', phase: 'mobility', sets: [{ done: false }] }, { id: 'b', phase: 'work', sets: [{ done: false }] }]
    expect(nextOpenPhaseIndex(entries, [[0], [1]], 0, ['mobility'])).toBe(1)
    expect(nextOpenPhaseIndex(entries, [[0], [1]], 0, ['mobility', 'work'])).toBeNull()
    expect(phaseProgress(entries, 'work')).toEqual({ total: 1, done: 0 })
  })

  it('combines phase orders for a session and keeps entry-only kinds', () => {
    expect(combinePhaseLists([{ phases: ['work', 'accessory'] }, { phases: ['mobility', 'work'] }], [])).toEqual(['work', 'accessory', 'mobility'])
    expect(combinePhaseLists([], [{ phase: 'cooldown' }, { phase: 'work' }])).toEqual(['cooldown', 'work'])
    expect(combinePhaseLists([], [])).toBeNull()
    expect(phaseKindsIn([{ phase: 'work' }, { phase: 'mobility' }, { phase: 'work' }])).toEqual(['work', 'mobility'])
    expect(PHASE_KINDS).toEqual(['mobility', 'work', 'accessory', 'cooldown'])
    expect(DEFAULT_PHASES).toEqual(['mobility', 'work', 'accessory', 'cooldown'])
  })
})
