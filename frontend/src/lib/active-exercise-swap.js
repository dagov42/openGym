import { supersetUnits, unitOf, modeOf } from './history.js'

function hasLoggedSet(entry) {
  return Array.isArray(entry?.sets) && entry.sets.some(set => set?.done === true)
}

/** Whether the two entries log the same kind of row, so logged sets can be relabelled safely. */
export function setsCarryTo(from, to) {
  return !!from?.target && !!to?.target && modeOf(from.target) === modeOf(to.target)
}

/**
 * Relabel one logged occurrence in place: the replacement takes the slot's exercise and plan,
 * while every logged set stays exactly where it was. No entry is inserted, so a superset member
 * needs no group question. The caller checks setsCarryTo first; this helper fails closed.
 */
export function relabelActiveExercise(active, index, replacement) {
  if (!active || !Array.isArray(active.entries) || !replacement || index < 0 || index >= active.entries.length) return null
  const current = active.entries[index]
  if (!hasLoggedSet(current) || !setsCarryTo(current, replacement)) return null
  active.entries[index] = {
    ...replacement,
    ...(current.rid ? { rid: current.rid } : {}),
    ...(current.sg ? { sg: current.sg } : {}),
    ...(Number.isInteger(current.slotAt) ? { slotAt: current.slotAt } : {}),
    ...(current.occurrenceId ? { occurrenceId: current.occurrenceId } : {}),
    ...(current.provenance ? { provenance: current.provenance } : {}),
    ...(current.noProg === true ? { noProg: true } : {}),
    ...(Array.isArray(current.swapFrom) ? { swapFrom: current.swapFrom } : {}),
    sets: current.sets,
  }
  active.cur = index
  return { relabelled: true, inserted: false, index }
}

/**
 * Swap one exact active-workout occurrence.
 *
 * Unlogged occurrences are replaced in place. Logged results are never relabelled: after explicit
 * confirmation, the replacement is inserted beside the original. A logged group member also
 * requires an explicit choice to keep the replacement in the group or detach it after the group.
 */
export function swapActiveExercise(active, index, replacement, {
  loggedConfirmed = false,
  groupDisposition
} = {}) {
  if (!active || !Array.isArray(active.entries) || !replacement || index < 0 || index >= active.entries.length) return null

  const current = active.entries[index]
  if (!hasLoggedSet(current)) {
    const metadata = Object.fromEntries(Object.entries(current).filter(([key]) => (
      // `swapPlan` described the plan of the exercise being replaced (lib/routine-update.js).
      !['id', 'target', 'plan', 'planned', 'carried', 'sets', 'sg', 'swapPlan'].includes(key)
    )))
    active.entries[index] = {
      ...metadata, ...replacement, ...(current.phase ? { phase: current.phase } : {}), ...(current.sg ? { sg: current.sg } : {}),
      // What the slot was before, kept to the end of the session and into the saved workout: the
      // replacement did the slot's job, so lib/leftovers.js must not offer the original next time.
      swapFrom: [...(Array.isArray(current.swapFrom) ? current.swapFrom : []), current.id],
    }
    active.cur = index
    return { inserted: false, index }
  }

  if (!loggedConfirmed) return { needsConfirmation: true, grouped: !!current.sg, index }
  if (current.sg && !['keep', 'detach'].includes(groupDisposition)) {
    return { needsConfirmation: true, grouped: true, index }
  }

  const unit = unitOf(supersetUnits(active.entries), index)
  const keepGroup = current.sg && groupDisposition === 'keep'
  const insertAt = keepGroup ? index + 1 : (unit.length > 1 ? unit.at(-1) + 1 : index + 1)
  active.entries.splice(insertAt, 0, {
    ...replacement,
    // A swap does not change which routine the slot belongs to — carry its `rid` the same
    // way `sg` is carried, so a combined session's WorkoutDetail groups stay contiguous.
    ...(current.rid ? { rid: current.rid } : {}),
    ...(current.phase ? { phase: current.phase } : {}),
    // Nor which slot of it: the replacement is what that slot became (lib/routine-update.js).
    ...(Number.isInteger(current.slotAt) ? { slotAt: current.slotAt } : {}),
    ...(keepGroup ? { sg: current.sg } : {})
  })
  active.cur = insertAt
  return { inserted: true, index: insertAt }
}
