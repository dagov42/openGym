// Probable duplicate workouts (#881, #784). Imports avoid adding a day the profile already has,
// but earlier imports, a backup merge, a manual "log past workout" and a CSV from another app can
// leave two copies of one session. This groups the likely pairs and offers the three honest
// outcomes: merge them into one, keep both, or delete the duplicate. Nothing is changed here; the
// caller applies the result to its store draft.
import { workoutVolume } from './history.js'

const norm = s => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim()
const startOf = w => Number.isFinite(w?.start) ? w.start : 0

export const workoutRoutineKey = w => {
  const ids = [].concat(w?.routineIds || (w?.routineId ? [w.routineId] : [])).filter(Boolean).sort()
  return ids.length ? 'r:' + ids.join('+') : 'n:' + norm(w?.name)
}

const setKey = s => [s?.w, s?.r, s?.sec, s?.min, s?.speed, s?.done === true ? 1 : 0, s?.warmup === true ? 1 : 0].join('|')
const entryKey = e => String(e?.id || '') + ':' + (e?.sets || []).map(setKey).sort().join(',')

/** A stable content signature: date, routine, exercises and their set values. */
export const workoutSignature = w => [w?.d || '', workoutRoutineKey(w), (w?.entries || []).map(entryKey).sort().join(';')].join('|')

const exerciseIds = w => new Set((w?.entries || []).map(e => e?.id).filter(Boolean))
const overlap = (a, b) => {
  const A = exerciseIds(a)
  const B = exerciseIds(b)
  if (!A.size || !B.size) return 0
  let n = 0
  for (const id of A) if (B.has(id)) n++
  return n / Math.min(A.size, B.size)
}

/**
 * Groups a date's workouts that look like copies of one session. Exact copies always group;
 * a same-routine/name pair groups when at least 60% of its exercises overlap, so an AM/PM split
 * of different sessions on one day is left alone. Returns newest day first:
 * [{ key, date, routine, exact, workouts }].
 */
export function duplicateGroups(S) {
  const byDate = new Map()
  for (const w of S?.workouts || []) {
    if (!w?.id || !w.d) continue
    const list = byDate.get(w.d) || []
    list.push(w)
    byDate.set(w.d, list)
  }
  const out = []
  for (const [date, list] of byDate) {
    if (list.length < 2) continue
    const byRoutine = new Map()
    for (const w of list) {
      const key = workoutRoutineKey(w)
      const bucket = byRoutine.get(key) || []
      bucket.push(w)
      byRoutine.set(key, bucket)
    }
    for (const [routine, bucket] of byRoutine) {
      if (bucket.length < 2) continue
      const seen = new Set()
      for (const w of bucket) {
        if (seen.has(w.id)) continue
        const group = [w]
        for (const other of bucket) {
          if (other.id === w.id || seen.has(other.id)) continue
          if (workoutSignature(other) === workoutSignature(w) || overlap(other, w) >= 0.6) group.push(other)
        }
        if (group.length < 2) continue
        group.forEach(x => seen.add(x.id))
        group.sort((a, b) => startOf(a) - startOf(b) || String(a.id).localeCompare(String(b.id)))
        out.push({
          key: `${date}|${routine}|${group.map(x => x.id).sort().join(',')}`,
          date, routine, workouts: group,
          exact: group.every(x => workoutSignature(x) === workoutSignature(group[0])),
        })
      }
    }
  }
  return out.sort((a, b) => (a.date === b.date ? a.key.localeCompare(b.key) : a.date < b.date ? 1 : -1))
}

const cloneSet = s => {
  const { ...copy } = s || {}
  return copy
}

const mergeEntry = (base, incoming) => {
  const have = new Set((base.sets || []).map(s => (s.sid ? 'sid:' + s.sid : 'v:' + setKey(s))))
  for (const s of incoming.sets || []) {
    const key = s.sid ? 'sid:' + s.sid : 'v:' + setKey(s)
    if (have.has(key)) continue
    have.add(key)
    base.sets = [...(base.sets || []), cloneSet(s)]
  }
  if (base.target == null && incoming.target != null) base.target = structuredClone(incoming.target)
  if (incoming.topW > (base.topW || 0)) base.topW = incoming.topW
}

/**
 * Merge the group into its earliest copy: union entries by exercise id, unique sets, routine ids,
 * PRs and the later end. Returns { merged, removed }. Mutates `S.workouts` like the store draft.
 */
export function mergeDuplicateGroup(S, group) {
  const ids = (group?.workouts || []).map(w => w.id).filter(Boolean)
  if (ids.length < 2) return { merged: null, removed: [] }
  const baseId = ids[0]
  const byId = new Map((S.workouts || []).map(w => [w.id, w]))
  const base = byId.get(baseId)
  if (!base) return { merged: null, removed: [] }
  const removed = []
  for (const id of ids.slice(1)) {
    const other = byId.get(id)
    if (!other || other === base) continue
    for (const e of other.entries || []) {
      const have = (base.entries || []).find(x => x.id === e.id)
      if (have) mergeEntry(have, e)
      else base.entries = [...(base.entries || []), structuredClone(e)]
    }
    base.routineIds = [...new Set([...(base.routineIds || []), ...(other.routineIds || (other.routineId ? [other.routineId] : []))])]
    if (!base.routineId && other.routineId) base.routineId = other.routineId
    base.prs = [...new Set([...(base.prs || []), ...(other.prs || [])])]
    base.end = Math.max(base.end || 0, other.end || 0)
    if (!base.note && other.note) base.note = other.note
    removed.push(id)
  }
  if (removed.length) {
    S.workouts = S.workouts.filter(w => !removed.includes(w.id))
    base.vol = workoutVolume({ entries: base.entries })
  }
  return { merged: baseId, removed }
}

/** Keep `keepId` and remove the rest of the group. Returns the removed ids. */
export function deleteDuplicateGroup(S, group, keepId) {
  const ids = (group?.workouts || []).map(w => w.id).filter(id => id && id !== keepId)
  if (!ids.length || !(S.workouts || []).some(w => w.id === keepId)) return []
  S.workouts = S.workouts.filter(w => !ids.includes(w.id))
  return ids
}
