import { estimateWorkoutEnergy } from './active-energy.js'
import { highestStamp } from './sync-merge.js'

/**
 * Fill the energy snapshot for old workouts that have none. Pure and idempotent: the same state
 * returns unchanged once every record has a snapshot, and invalid/missing time stays without one.
 * `stampEntry` marks the energy field itself, not only the workout's `_ts`, so a merge with a
 * copy from an older client cannot drop the snapshot.
 */
export function backfillWorkoutEnergy(S, now = Date.now()) {
  const list = Array.isArray(S?.workouts) ? S.workouts : []
  let workouts = null
  let changed = false
  const at = Math.max(Number(now) || 0, Number(highestStamp(S)) + 1)
  for (let i = 0; i < list.length; i++) {
    const w = list[i]
    if (!w || w.energy != null) continue
    const energy = estimateWorkoutEnergy(S, w)
    if (!energy) continue
    // Mark only the derived field. Changing the record's `_ts` would make a backfilled old copy
    // look newer than a real edit from another device, and mergeEntry picks entries from the
    // newer whole record when neither side has a field stamp.
    const next = { ...w, energy, _f: { ...(w._f || {}), energy: at } }
    if (!workouts) workouts = list.slice()
    workouts[i] = next
    changed = true
  }
  return changed ? { changed: true, S: { ...S, workouts } } : { changed: false, S }
}
