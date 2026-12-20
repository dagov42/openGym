// A superset's own name and its rest between rounds (#292). Carried on every member of the group
// (`sgName`, `sgRest`, optional between-station `sgGap` on a routine exercise,
// so on an entry's `target` once a session starts):
// a reorder, a member taken out or the routine copied into a session keeps them without a second
// structure to keep in step. The first member that has a value speaks for the group.
export const SG_NAME_MAX = 40
export const SUPERSET_LABEL_MAX = 20

// A superset label as the routine and logging tools take it ("A", "b"): control characters out,
// 20 characters at most, one case, so "A" and "a" name the same superset.
export const supersetLabel = v =>
  String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, SUPERSET_LABEL_MAX).toLowerCase()

// One label is one superset: the exercises next to each other that carry it. Return the indexes
// whose label comes back after a run ended, a mistake for the tools to ask about. Missing labels
// are no superset and never misplaced.
export function misplacedLabels(labels) {
  const runEnd = new Map()
  const misplaced = []
  labels.forEach((l, i) => {
    if (!l) return
    const end = runEnd.get(l)
    if (end != null && end !== i - 1) misplaced.push(i)
    else runEnd.set(l, i)
  })
  return misplaced
}

// Match the duration picker's 15-minute limit; malformed imported values mean Off.
export function cleanSupersetGap(v) {
  if (typeof v !== 'number' && typeof v !== 'string') return 0
  const n = Number(v)
  return Number.isFinite(n) ? Math.min(900, Math.max(0, Math.round(n))) : 0
}

const fieldsOf = (item, onTarget) => (onTarget ? item?.target : item) || {}

/** { name, rest, gap? } of the group of `unit` (indices into `list`); `onTarget` for session entries. */
export function supersetMeta(list, unit, { onTarget = false } = {}) {
  let name = '', rest = 0, gap = 0
  for (const idx of unit || []) {
    const f = fieldsOf(list?.[idx], onTarget)
    if (!name && typeof f.sgName === 'string' && f.sgName.trim()) name = f.sgName.trim().slice(0, SG_NAME_MAX)
    if (!rest && Number(f.sgRest) > 0) rest = Math.round(Number(f.sgRest))
    if (!gap) gap = cleanSupersetGap(f.sgGap)
  }
  return { name, rest, ...(gap ? { gap } : {}) }
}

/** Writes name and rest onto every member of group `sg` in a routine's `ex`; empty clears. */
export function setSupersetMeta(ex, sg, { name = '', rest = 0, gap = 0 } = {}) {
  const clean = String(name || '').trim().slice(0, SG_NAME_MAX)
  const sec = Number(rest) > 0 ? Math.round(Number(rest)) : 0
  const pause = cleanSupersetGap(gap)
  for (const e of ex || []) {
    if (!e || !sg || e.sg !== sg) continue
    if (clean) e.sgName = clean; else delete e.sgName
    if (sec) e.sgRest = sec; else delete e.sgRest
    if (pause) e.sgGap = pause; else delete e.sgGap
  }
  return ex
}

/** A member that joined or left a group: it takes the group's meta, or drops what it carried. */
export function syncSupersetMeta(ex) {
  const groups = new Map()
  for (const e of ex || []) {
    if (!e?.sg) { if (e) { delete e.sgName; delete e.sgRest; delete e.sgGap; delete e.sgCircuit }; continue }
    const g = groups.get(e.sg) || { name: '', rest: 0, gap: 0, circuit: null }
    if (!g.name && e.sgName) g.name = e.sgName
    if (!g.rest && Number(e.sgRest) > 0) g.rest = Number(e.sgRest)
    if (!g.gap) g.gap = cleanSupersetGap(e.sgGap)
    // A circuit (lib/circuit.js) follows its members the same way: one that joins takes it.
    if (!g.circuit && e.sgCircuit && typeof e.sgCircuit === 'object') g.circuit = e.sgCircuit
    groups.set(e.sg, g)
  }
  for (const [sg, g] of groups) {
    setSupersetMeta(ex, sg, g)
    for (const e of ex) if (e?.sg === sg) { if (g.circuit) e.sgCircuit = { ...g.circuit }; else delete e.sgCircuit }
  }
  return ex
}
