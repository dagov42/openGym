import { EXGROUPS, EXGROUP } from './exercise-groups-data.js'

// Movement families are presentation only. An exercise keeps its id, its history and its
// progression; the group is just the row the picker puts around variants of one movement.
export const GROUPS = EXGROUPS
export const GROUPS_BY_ID = new Map(EXGROUPS.map(g => [g.id, g]))

export const groupOf = id => {
  const groupId = EXGROUP[id]
  return groupId ? GROUPS_BY_ID.get(groupId) || null : null
}

export const groupMembers = (group, exercises) => exercises.filter(e => groupOf(e.id)?.id === group.id)

/**
 * Turn an already filtered and ranked list into picker rows.
 *
 * - A grouped exercise opens one group row, placed where its first visible variant was.
 * - Ungrouped exercises and custom exercises stay exact rows.
 * - `pinned` exercises are exact rows shown by the caller above the result; they are removed from
 *   the group rows but still count for a group's marker.
 * - A group with only one visible, unpinned variant is rendered as that exact exercise row.
 */
export function groupPickerList(exercises, { pinned = [] } = {}) {
  const pinnedIds = new Set(pinned.map(e => e.id))
  const groups = []
  const singles = []
  const seen = new Set()
  for (const exercise of exercises) {
    const group = groupOf(exercise.id)
    if (!group) {
      if (!pinnedIds.has(exercise.id)) singles.push({ type: 'exercise', exercise })
      continue
    }
    if (seen.has(group.id)) continue
    seen.add(group.id)
    const visible = groupMembers(group, exercises)
    const unpinned = visible.filter(e => !pinnedIds.has(e.id))
    if (!unpinned.length) continue
    if (unpinned.length === 1 && visible.length === 1) {
      singles.push({ type: 'exercise', exercise: unpinned[0] })
      continue
    }
    groups.push({
      type: 'group',
      group,
      variants: unpinned,
      pinned: visible.filter(e => pinnedIds.has(e.id)),
      total: visible.length,
    })
  }
  // Families lead the grouped browser. A variant named late in the alphabet must not hide the
  // whole family behind 50 unrelated exact rows, especially while searching.
  return [...groups, ...singles]
}

/**
 * The ids that belong to a group and are present in the current list, in list order.
 * Used by the picker to decide whether a search expanded a group.
 */
export function variantsOf(group, exercises) {
  return groupMembers(group, exercises)
}
