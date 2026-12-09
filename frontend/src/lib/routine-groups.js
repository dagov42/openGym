// Keeping a superset made during a workout in the routine it came from. The session's `sg` tag
// is only for today; a routine's slots carry their own tags, and pairing two exercises in a live
// session should mean the same for the next session. Only a group whose members all map to
// adjacent slots of one routine is written: a group across two routines, or around a slot the
// routine no longer has, cannot be represented honestly in the plan.
import { routineSlotIndex } from './routines.js'
import { cleanupSg } from './history.js'

const membersOfGroup = (entries, idx) => {
  const sg = entries[idx]?.sg
  if (!sg) return []
  let first = idx, last = idx
  while (first > 0 && entries[first - 1]?.sg === sg) first--
  while (last + 1 < entries.length && entries[last + 1]?.sg === sg) last++
  return Array.from({ length: last - first + 1 }, (_, i) => first + i)
}

/** The routine and adjacent slot indexes for a run of session entries, or null. */
function planSlots(entries, routines, idxs) {
  if (!idxs.length) return null
  const rid = entries[idxs[0]]?.rid
  if (!rid || idxs.some(i => entries[i]?.rid !== rid)) return null
  const routine = (Array.isArray(routines) ? routines : []).find(r => r?.id === rid)
  if (!routine || !Array.isArray(routine.ex)) return null
  const slots = idxs.map(i => routineSlotIndex(routine, entries, i))
  if (slots.some(j => j < 0) || new Set(slots).size !== slots.length) return null
  const sorted = [...slots].sort((a, b) => a - b)
  for (let i = 1; i < sorted.length; i++) if (sorted[i] !== sorted[i - 1] + 1) return null
  for (let i = 0; i < idxs.length; i++) if (routine.ex[slots[i]]?.id !== entries[idxs[i]]?.id) return null
  return { routine, slots }
}

/**
 * Write the group around `entries[idx]` to its routine. Returns true when the routine changed.
 * Call after the session entries have their final `sg` tags.
 */
export function saveGroupToRoutine(entries, routines, idx) {
  const idxs = membersOfGroup(entries, idx)
  if (idxs.length < 2) return false
  const found = planSlots(entries, routines, idxs)
  if (!found) return false
  const { routine, slots } = found
  const sg = entries[idx].sg
  let changed = false
  for (const j of slots) {
    if (routine.ex[j].sg !== sg) { routine.ex[j].sg = sg; changed = true }
  }
  if (changed) cleanupSg(routine.ex)
  return changed
}

/** Remove the routine's group tag for the session entry at `idx`. Returns true when changed. */
export function clearGroupInRoutine(entries, routines, idx) {
  const entry = entries[idx]
  if (!entry?.rid) return false
  const routine = (Array.isArray(routines) ? routines : []).find(r => r?.id === entry.rid)
  if (!routine || !Array.isArray(routine.ex)) return false
  const slot = routineSlotIndex(routine, entries, idx)
  if (slot < 0 || !routine.ex[slot]?.sg) return false
  delete routine.ex[slot].sg
  cleanupSg(routine.ex)
  return true
}
