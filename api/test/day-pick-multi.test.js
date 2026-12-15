import { test } from 'node:test'
import assert from 'node:assert/strict'
import { effectiveRoutineId } from '../queue.js'
import { dayRoutines } from '../integrations/calendar.js'

test('API reads the combined date list first-id rule', () => {
  const routines = [{ id: 'a', name: 'Push', ex: [] }, { id: 'b', name: 'Run', ex: [] }]
  const day = '2099-01-05'
  const S = { routines, week: {}, dayPlan: { [day]: 'a' }, dayPlanIds: { [day]: ['a', 'b'] }, workouts: [], queue: null }
  assert.equal(effectiveRoutineId(S, day, day), 'a')
  assert.deepEqual(dayRoutines(S, day, day), ['a', 'b'])
  assert.equal(effectiveRoutineId({ ...S, dayPlan: { [day]: 'b' } }, day, day), 'b')
  assert.deepEqual(dayRoutines({ ...S, dayPlan: { [day]: 'b' } }, day, day), ['b'])
})
