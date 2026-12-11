// Session phases: ordered blocks of whole exercises (mobility, work, accessory, cooldown).
//
// This is deliberately separate from a set row's `phase` (warmup | work, lib/workout-model.js):
// that field describes one row inside an exercise; a session phase describes a whole exercise.
// A routine without `phases` stays flat, and an exercise without a phase reads as work, so old
// routines, workouts and plans keep their meaning.

export const PHASE_KINDS = ['mobility', 'work', 'accessory', 'cooldown']

// Work and accessory count as training work. Mobility and cooldown stay in history and on the
// screen but are outside volume, PR, progression and fatigue (decided 2026-12-11).
export const PHASE_TRAINING = {
  mobility: false,
  work: true,
  accessory: true,
  cooldown: false,
}

export const PHASE_LABELS = {
  mobility: 'Mobility',
  work: 'Work',
  accessory: 'Accessory',
  cooldown: 'Cooldown',
}

export const DEFAULT_PHASES = ['mobility', 'work', 'accessory', 'cooldown']
export const WORK_PHASE = 'work'

const KNOWN = new Set(PHASE_KINDS)

/** A stored phase value as one of the known kinds, or null. Objects are accepted for forward
 *  compatibility (`{ kind }`, `{ id }` or `{ name }`); unknown strings are not. */
export function phaseKind(value) {
  if (typeof value === 'string' && KNOWN.has(value)) return value
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  for (const key of ['kind', 'id', 'name']) {
    if (typeof value[key] === 'string' && KNOWN.has(value[key])) return value[key]
  }
  return null
}

/**
 * A routine's phase order as storable kinds, or null for a flat routine. Invalid/duplicate
 * entries are dropped; Work is always present and is appended when the stored list omitted it.
 * An empty or non-array value means flat.
 */
export function normalizePhases(value) {
  if (!Array.isArray(value) || !value.length) return null
  const out = []
  for (const item of value) {
    const kind = phaseKind(item)
    if (kind && !out.includes(kind)) out.push(kind)
  }
  if (!out.includes(WORK_PHASE)) out.push(WORK_PHASE)
  return out.length ? out : null
}

export const isPhased = routine => normalizePhases(routine?.phases) !== null

/** The entry's phase, defaulting to work; a flat routine has no meaningful phase. */
export function phaseOf(entry) {
  return phaseKind(entry?.phase) || phaseKind(entry?.target?.phase) || WORK_PHASE
}

/** Whether a phase belongs to training work for volume, PR, progression and fatigue. */
export const isTrainingPhase = phase => PHASE_TRAINING[phaseKind(phase) || WORK_PHASE] === true

/** Whether a whole exercise entry counts as training work. */
export const isTrainingEntry = entry => isTrainingPhase(phaseOf(entry))

/** The localized source string for a phase. Callers pass it through t(). */
export const phaseLabel = phase => PHASE_LABELS[phaseKind(phase) || WORK_PHASE]

/** Add an optional phase to the end of a phase list, preserving Work and order. */
export function addPhase(phases, kind) {
  const normalized = normalizePhases(phases) || [WORK_PHASE]
  const add = phaseKind(kind)
  if (!add || normalized.includes(add)) return normalized
  return [...normalized, add]
}

/** Remove an optional phase. Work cannot be removed; removing the last optional leaves Work. */
export function removePhase(phases, kind) {
  const normalized = normalizePhases(phases) || [WORK_PHASE]
  const drop = phaseKind(kind)
  if (!drop || drop === WORK_PHASE) return normalized
  return normalized.filter(p => p !== drop)
}

/** Move a phase one place towards the start (-1) or end (1), clamped. */
export function movePhase(phases, kind, direction) {
  const list = [...(normalizePhases(phases) || [WORK_PHASE])]
  const from = list.indexOf(phaseKind(kind))
  if (from < 0) return list
  const to = Math.max(0, Math.min(list.length - 1, from + (direction < 0 ? -1 : 1)))
  if (to === from) return list
  const [item] = list.splice(from, 1)
  list.splice(to, 0, item)
  return list
}

/** Assign a phase to one entry; callers may use this for every member of a superset. */
export function withEntryPhase(entry, kind) {
  const phase = phaseKind(kind) || WORK_PHASE
  return { ...entry, phase }
}

/** Remove phase fields from a routine's entries when phases are turned off. */
export function withoutEntryPhases(exercises) {
  return (exercises || []).map(({ phase: _phase, ...rest }) => rest)
}

/** The ordered phase list actually used by a routine, or null when it is flat. */
export const phasesOf = routine => normalizePhases(routine?.phases)

/**
 * Group entries by phase kind, in the routine's phase order. Entries whose stored phase is not
 * in the list (a stale or hand-edited value) fall into Work. Returns null for a flat routine.
 */
export function phaseGroups(entries, phases) {
  const order = normalizePhases(phases)
  if (!order) return null
  const buckets = new Map(order.map(kind => [kind, []]))
  for (const entry of entries || []) {
    const kind = phaseKind(entry?.phase || entry?.target?.phase) || WORK_PHASE
    ;(buckets.get(kind) || buckets.get(WORK_PHASE)).push(entry)
  }
  return order.map(kind => ({
    kind,
    label: PHASE_LABELS[kind],
    training: PHASE_TRAINING[kind] === true,
    entries: buckets.get(kind) || [],
  }))
}

/**
 * The first entry of the next unit that is neither finished nor in a skipped phase, searching
 * from `from` through `units` (arrays of entry indexes, as lib/history.js supersetUnits returns).
 * A phase skip only changes the session pointer; it never marks a set done.
 */
export function nextOpenPhaseIndex(entries, units, from = 0, skipped = []) {
  const skip = new Set(skipped || [])
  const list = Array.isArray(units) && units.length ? units : (entries || []).map((_, i) => [i])
  const start = Math.max(0, Math.min(list.length - 1, Number.isInteger(from) ? from : 0))
  const ordered = [...list.slice(start), ...list.slice(0, start)]
  for (const unit of ordered) {
    if (!unit?.length) continue
    const phase = phaseOf(entries?.[unit[0]])
    if (skip.has(phase)) continue
    const open = unit.some(i => (entries?.[i]?.sets || []).some(s => !s?.done))
    if (open) return unit.find(i => (entries?.[i]?.sets || []).some(s => !s?.done)) ?? unit[0]
  }
  return null
}

/** How many entry indexes of a phase have every set done, for a phase header. */
export function phaseProgress(entries, phase) {
  const indexes = (entries || []).map((e, i) => (phaseOf(e) === phase ? i : -1)).filter(i => i >= 0)
  const done = indexes.filter(i => {
    const sets = entries[i]?.sets || []
    return sets.length > 0 && sets.every(s => s?.done)
  }).length
  return { total: indexes.length, done }
}

/** The phase kinds present in entries, in first-seen order, for a combined/flat session. */
export function phaseKindsIn(entries) {
  const out = []
  for (const entry of entries || []) {
    const kind = phaseOf(entry)
    if (!out.includes(kind)) out.push(kind)
  }
  return out
}

/** A session-level phase order: the routines' own order, then any extra kinds in the entries. */
export function combinePhaseLists(routines, entries) {
  const out = []
  for (const routine of routines || []) {
    for (const kind of normalizePhases(routine?.phases) || []) if (!out.includes(kind)) out.push(kind)
  }
  const explicit = (entries || []).some(e => e?.phase != null)
  if (explicit) for (const kind of phaseKindsIn(entries)) if (!out.includes(kind)) out.push(kind)
  if (!out.length) return null
  if (!out.includes(WORK_PHASE)) out.push(WORK_PHASE)
  return out
}
