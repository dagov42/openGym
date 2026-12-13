import { describe, expect, it } from 'vitest'
import {
  AI_WRITE_TTL_MS, canonicalJson, stableHash, payloadHash, confirmationBinding, bindingHash,
  confirmationValid, confirmationMatches, activeFingerprint, diffFields, noteText, previewEnvelope,
  scopeAllows,
} from './ai-write.js'

const binding = (over = {}) => confirmationBinding({
  op: 'update_routine', target: 'r1', payload: { name: 'Push' }, revision: 7, profile: 'u1', ...over,
})

describe('the shared AI write contract', () => {
  it('canonicalises object keys and arrays deterministically', () => {
    expect(canonicalJson({ b: 1, a: { d: 2, c: 3 } })).toBe('{"a":{"c":3,"d":2},"b":1}')
    expect(canonicalJson([{ b: 1, a: 2 }])).toBe('[{"a":2,"b":1}]')
    expect(stableHash({ b: 1, a: 2 })).toBe(stableHash({ a: 2, b: 1 }))
  })

  it('binds a confirmation to operation, target, payload, revision, profile and expiry', () => {
    const b = binding()
    expect(b.payloadHash).toBe(payloadHash({ name: 'Push' }))
    expect(b.expires).toBeGreaterThan(Date.now() + AI_WRITE_TTL_MS - 1000)
    expect(confirmationValid(b)).toBe(true)
    expect(confirmationValid({ ...b, expires: Date.now() - 1 })).toBe(false)
    expect(confirmationMatches(b, binding())).toBe(true)
    expect(confirmationMatches(b, binding({ payload: { name: 'Pull' } }))).toBe(false)
    expect(confirmationMatches(b, binding({ revision: 8 }))).toBe(false)
    expect(confirmationMatches(b, binding({ profile: 'u2' }))).toBe(false)
    expect(confirmationMatches(b, binding({ active: 'a1' }))).toBe(false)
    expect(bindingHash(b)).toBe(bindingHash(b))
    expect(confirmationValid({ ...b, expires: undefined })).toBe(false)
  })

  it('fingerprints one active occurrence and moves when its rows or target move', () => {
    const active = { id: 'act', entries: [
      { id: 'bench', rid: 'push', target: { weight: 80 }, sets: [{ done: true }, { done: false }] },
    ] }
    const a = activeFingerprint(active, 0)
    expect(a).toBe(activeFingerprint(active, 0))
    expect(activeFingerprint({ ...active, entries: [{ ...active.entries[0], sets: [{ done: true }] }] }, 0)).not.toBe(a)
    expect(activeFingerprint({ ...active, entries: [{ ...active.entries[0], target: { weight: 82.5 } }] }, 0)).not.toBe(a)
    expect(activeFingerprint(active, 1)).toBe(null)
    expect(activeFingerprint(null, 0)).toBe(null)
  })

  it('diffs only changed fields and bounds note text', () => {
    expect(diffFields({ a: 1, b: 2 }, { a: 1, b: 3 }, ['a', 'b'])).toEqual({ before: { b: 2 }, after: { b: 3 } })
    expect(diffFields({ a: 1 }, { a: 1 }, ['a'])).toEqual({ before: {}, after: {} })
    expect(noteText('  hi\u0000 there  ', 8)).toBe('hi there')
    expect(noteText(42)).toBe('')
  })

  it('puts a preview in one envelope and maps operations to scopes', () => {
    expect(previewEnvelope({ op: 'update_routine', target: 'r1', before: { a: 1 }, after: { a: 2 }, warnings: ['removes a set'], revision: 4, confirmation: 'wct_1' }))
      .toEqual({ preview: true, operation: 'update_routine', target: 'r1', before: { a: 1 }, after: { a: 2 }, warnings: ['removes a set'], revision: 4, confirmation: 'wct_1' })
    expect(scopeAllows('update_routine', { plans: 'apply' })).toBe(true)
    expect(scopeAllows('update_routine', { plans: 'view' })).toBe(false)
    expect(scopeAllows('set_note', { plans: 'apply' }, 'exercise')).toBe(true)
    expect(scopeAllows('set_note', { workouts: 'apply' }, 'workout')).toBe(true)
    expect(scopeAllows('set_note', { workouts: 'apply' }, 'exercise')).toBe(false)
    expect(scopeAllows('set_note', { notes: 'apply' }, 'day')).toBe(true)
    expect(scopeAllows('nope', { plans: 'apply' })).toBe(false)
  })
})
