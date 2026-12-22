import test from 'node:test'
import assert from 'node:assert/strict'
import { countedPrs } from '../counted-prs.js'

test('drops saved records of exercises kept out of progression (#2138)', () => {
  const w = { prs: ['a', 'b'], entries: [{ id: 'a', noProg: true, sets: [] }, { id: 'b', sets: [] }] }
  assert.deepEqual(countedPrs(w), ['b'])
  assert.deepEqual(countedPrs({ ...w, excludeFromProgression: true }), [])
})

test('keeps a record when the same exercise also counted in that workout', () => {
  const w = { prs: ['a'], entries: [{ id: 'a', noProg: true, sets: [] }, { id: 'a', sets: [] }] }
  assert.equal(countedPrs(w), w.prs)
  assert.deepEqual(countedPrs({}), [])
})
