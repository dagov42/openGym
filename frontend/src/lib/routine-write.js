// A routine described rather than built in the editor ("squat 3 × 8 at 60 kg, plank 3 × 45 s,
// Mondays and Thursdays"), for the MCP server's create_routine, update_routine and delete_routine
// tools. Pure and beside its test, like log-workout.js, because it decides what lands in the plan.
//
// It builds what the routine editor would have built: an exercise starts the way picking it in the
// editor starts it (pickedExerciseConfig: the profile's own defaults, a hold as a hold, per side
// for a one-arm lift), and only what the description says is set on top. An edit keeps everything
// a slot already had that the description does not mention (rest, warm-ups, progression, notes),
// slot by slot, and a routine's place on the weekdays is changed only when weekdays are given.
// Names resolve like log_workout's (resolveExercise): a name the library spells twice, or one it
// does not have, comes back as a problem with candidates instead of a guess.
import { resolveExercise } from './log-workout.js'
import { pickedExerciseConfig, cleanupSg, modeOf } from './history.js'
import { POLICIES_FOR, policyFor, profileRule } from './progression.js'
import { isTmPolicy } from './training-max.js'
import { cleanRepHold, REP_HOLD_MAX } from './rep-hold.js'
import { cleanRoutineNote, ROUTINE_NOTE_MAX } from './routine-note.js'
import { deleteRoutine } from './routines.js'
import { isCardio, EXIDX } from './exercises.js'
import { normalizePhases, phaseKind, phasesOf, withoutEntryPhases } from './session-phases.js'
import { supersetLabel } from './superset-meta.js'

const LB_TO_KG = 0.45359237
export const ROUTINE_LIMITS = { maxExercises: 40, maxSets: 20, maxReps: 100, maxSec: 3600, maxRestSec: 900, maxKg: 2000, maxName: 80, maxNote: 280 }
// JS getDay() order, the state's own (S.week is keyed 0 Sunday … 6 Saturday).
export const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']

const num = v => (typeof v === 'number' && Number.isFinite(v) ? v : null)
const clean = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n) : '')

/** The weekday indexes a description names ('monday' or 1), or a problem. */
export function weekdaysOf(list) {
  if (!Array.isArray(list)) return { problem: 'weekdays must be a list' }
  const out = new Set()
  for (const d of list) {
    const i = typeof d === 'number' ? d : WEEKDAYS.indexOf(String(d).toLowerCase().trim())
    if (!Number.isInteger(i) || i < 0 || i > 6) return { problem: `not a weekday: ${JSON.stringify(d)}` }
    out.add(i)
  }
  return { days: [...out].sort() }
}

// One described exercise as a slot. `base` is the slot it edits (its settings stay), else a fresh
// pick. Weight is in `unit` and stored in the profile's.
function slotOf(S, ex, base, unit, at, problems) {
  const want = ex?.exercise
  let hit
  if (base && (want == null || want === base.id)) hit = { id: base.id }
  else {
    hit = resolveExercise(S, want)
    if (hit.problem) { problems.push({ field: at + '.exercise', input: want ?? null, problem: hit.problem, ...(hit.candidates ? { candidates: hit.candidates } : {}) }); return null }
  }
  const timed = ex?.seconds != null
  if (timed && ex?.reps != null) { problems.push({ field: at, problem: 'give reps or seconds, not both' }); return null }
  if (isCardio(hit.id) && (ex?.reps != null || timed)) { problems.push({ field: at, problem: 'a cardio exercise is planned in minutes in the app; leave reps and seconds out' }); return null }
  if (ex?.per_side === true && isCardio(hit.id)) { problems.push({ field: at + '.per_side', problem: 'cardio cannot be per side' }); return null }
  const slot = base && base.id === hit.id ? { ...base } : { id: hit.id, ...pickedExerciseConfig(hit.id, timed ? 'time' : undefined, S) }
  if (timed && slot.mode !== 'time') { slot.mode = 'time'; delete slot.reps; delete slot.repsMin }
  if (ex?.reps != null && slot.mode === 'time') { slot.mode = 'reps'; delete slot.sec }
  const mode = modeOf(slot)
  const check = (k, v, lo, hi) => {
    if (v == null) return undefined
    const n = num(v)
    if (n == null || n < lo || n > hi) { problems.push({ field: `${at}.${k}`, problem: `must be ${lo} to ${hi}` }); return undefined }
    return n
  }
  const sets = check('sets', ex?.sets, 1, ROUTINE_LIMITS.maxSets)
  if (sets != null) slot.sets = Math.round(sets)
  const reps = check('reps', ex?.reps, 1, ROUTINE_LIMITS.maxReps)
  if (reps != null) { slot.reps = Math.round(reps); if (slot.repsMin >= slot.reps) delete slot.repsMin }
  const sec = check('seconds', ex?.seconds, 1, ROUTINE_LIMITS.maxSec)
  if (sec != null) slot.sec = Math.round(sec)
  const rest = check('rest_sec', ex?.rest_sec, 0, ROUTINE_LIMITS.maxRestSec)
  if (rest != null) { if (rest > 0) slot.restSec = Math.round(rest); else delete slot.restSec }
  // The rest between this exercise's warm-up sets: seconds, 0 for no timer, "default" for the
  // profile's rule. The last warm-up still rests the work rest.
  if (ex?.warmup_rest_sec === 'default') { delete slot.warmupRestSec; delete slot.warmupRestOff }
  else {
    const warmRest = check('warmup_rest_sec', ex?.warmup_rest_sec, 0, ROUTINE_LIMITS.maxRestSec)
    if (warmRest != null) {
      if (warmRest > 0) { slot.warmupRestSec = Math.round(warmRest); delete slot.warmupRestOff }
      else { slot.warmupRestOff = true; delete slot.warmupRestSec }
    }
  }
  // Hold each rep (lib/rep-hold.js), the exercise sheet's stepper: seconds, 0 takes it away.
  const hold = check('hold_sec', ex?.hold_sec, 0, REP_HOLD_MAX)
  if (hold != null) {
    if (hold > 0 && mode !== 'reps') problems.push({ field: `${at}.hold_sec`, problem: 'a hold on every rep is for an exercise done in reps' })
    else if (cleanRepHold(hold)) slot.repHold = cleanRepHold(hold)
    else delete slot.repHold
  }
  if (ex?.weight != null) {
    const w = num(ex.weight)
    const kg = w == null ? null : unit === 'lb' ? w * LB_TO_KG : w
    if (w == null || w < 0 || kg > ROUTINE_LIMITS.maxKg) problems.push({ field: `${at}.weight`, problem: `must be 0 to ${ROUTINE_LIMITS.maxKg} kg` })
    else {
      const profileUnit = S.unit === 'lb' ? 'lb' : 'kg'
      slot.weight = unit === profileUnit ? w : Math.round((unit === 'lb' ? w * LB_TO_KG : w / LB_TO_KG) * 10) / 10
    }
  }
  if (ex?.per_side != null) { if (ex.per_side) slot.side = true; else delete slot.side }
  if (ex?.policy != null) {
    const policy = String(ex.policy)
    if (policy === 'default' || policy === '') delete slot.prog
    else if (!POLICIES_FOR[mode]?.includes(policy)) problems.push({ field: at + '.policy', problem: `policy ${JSON.stringify(policy)} does not fit this exercise's mode` })
    else if (isTmPolicy(policy) && mode !== 'reps') problems.push({ field: at + '.policy', problem: 'wendler and accumulation are for rep exercises' })
    else slot.prog = policy
  }
  if (ex?.reps_min != null) {
    const low = check('reps_min', ex.reps_min, 1, ROUTINE_LIMITS.maxReps)
    if (low != null) {
      if (slot.mode === 'time' || slot.mode === 'cardio' || slot.mode === 'distance') problems.push({ field: at + '.reps_min', problem: 'a rep range is for an exercise done in reps' })
      else if (!(Number(slot.reps) > low)) problems.push({ field: at + '.reps_min', problem: 'must be below reps' })
      else slot.repsMin = Math.round(low)
    }
  }
  const tmPolicy = isTmPolicy(slot.prog)
  const profileUnit = S.unit === 'lb' ? 'lb' : 'kg'
  if (ex?.training_max != null) {
    const v = num(ex.training_max)
    if (!tmPolicy) problems.push({ field: at + '.training_max', problem: 'pass policy wendler or accumulation on this exercise first' })
    else if (v == null || v <= 0 || (unit === 'lb' ? v * LB_TO_KG : v) > ROUTINE_LIMITS.maxKg) problems.push({ field: at + '.training_max', problem: `more than 0 and at most ${ROUTINE_LIMITS.maxKg} kg` })
    else {
      const own = unit === profileUnit ? v : Math.round((unit === 'lb' ? v * LB_TO_KG : v / LB_TO_KG) * 10) / 10
      slot.tm = own
      slot.tmU = profileUnit
    }
  }
  if (ex?.training_max_increment != null) {
    const v = num(ex.training_max_increment)
    if (!tmPolicy) problems.push({ field: at + '.training_max_increment', problem: 'pass policy wendler or accumulation on this exercise first' })
    else if (v == null || v <= 0 || (unit === 'lb' ? v * LB_TO_KG : v) > ROUTINE_LIMITS.maxKg) problems.push({ field: at + '.training_max_increment', problem: `more than 0 and at most ${ROUTINE_LIMITS.maxKg} kg` })
    else {
      const own = unit === profileUnit ? v : Math.round((unit === 'lb' ? v * LB_TO_KG : v / LB_TO_KG) * 100) / 100
      slot.tmInc = own
      slot.tmU = profileUnit
    }
  }
  for (const [key, field, lo, hi, whole] of [
    ['accumulation_percent', 'accPct', 30, 100, false],
    ['intensification_sets', 'intSets', 1, 10, true],
    ['intensification_reps', 'intReps', 1, 30, true],
    ['intensification_percent', 'intPct', 30, 100, false],
    ['intensification_sessions', 'intWins', 1, 20, true],
  ]) {
    if (ex?.[key] == null) continue
    const v = num(ex[key])
    if (slot.prog !== 'accumulation') problems.push({ field: at + '.' + key, problem: 'only for accumulation / intensification' })
    else if (v == null || v < lo || v > hi || (whole && !Number.isInteger(v))) problems.push({ field: at + '.' + key, problem: `${whole ? 'whole numbers, ' : ''}${lo} to ${hi}` })
    else slot[field] = v
  }
  if (ex?.phase != null) {
    const phase = phaseKind(ex.phase)
    if (!phase) { problems.push({ field: at + '.phase', problem: `phase must be one of mobility, work, accessory, cooldown` }); return null }
    slot.phase = phase
  }
  if (ex?.superset != null) {
    const sg = supersetLabel(ex.superset)
    if (!sg) { delete slot.sg; delete slot.sgName; delete slot.sgRest; delete slot.sgGap }
    else {
      slot.sg = sg
      if (ex.superset_name != null) slot.sgName = clean(ex.superset_name, 40) || undefined
      if (ex.superset_rest != null) { const n = Number(ex.superset_rest); if (!Number.isFinite(n) || n < 0 || n > ROUTINE_LIMITS.maxRestSec) { problems.push({ field: at + '.superset_rest', problem: 'rest must be 0-900 seconds' }); return null } if (n > 0) slot.sgRest = Math.round(n); else delete slot.sgRest }
      if (ex.superset_gap != null) { const n = Number(ex.superset_gap); if (!Number.isFinite(n) || n < 0 || n > 300) { problems.push({ field: at + '.superset_gap', problem: 'gap must be 0-300 seconds' }); return null } if (n > 0) slot.sgGap = Math.round(n); else delete slot.sgGap }
    }
  }
  if (ex?.alternatives != null) {
    if (!Array.isArray(ex.alternatives) || ex.alternatives.length > 5) { problems.push({ field: at + '.alternatives', problem: 'alternatives must be 0-5 exercise ids' }); return null }
    const ids = []
    for (const raw of ex.alternatives) {
      const id = String(raw || '')
      if (!EXIDX[id]) { problems.push({ field: at + '.alternatives', problem: `unknown exercise id ${JSON.stringify(raw)}` }); return null }
      if (id === hit.id) { problems.push({ field: at + '.alternatives', problem: 'an alternative cannot be the primary exercise' }); return null }
      if (!ids.includes(id)) ids.push(id)
    }
    if (ids.length) slot.subs = ids; else delete slot.subs
  }
  if (ex?.note != null) { const n = clean(ex.note, ROUTINE_LIMITS.maxNote); if (n) slot.note = n; else delete slot.note }
  return slot
}

// The slots a list of described exercises stands for. With `old` (an edit), each exercise named
// again takes the next unused slot of that exercise, so repeated slots keep their own settings.
function slotsOf(S, list, old, unit, field, problems) {
  if (!Array.isArray(list) || !list.length) { problems.push({ field, problem: 'at least one exercise' }); return [] }
  if (list.length > ROUTINE_LIMITS.maxExercises) { problems.push({ field, problem: `at most ${ROUTINE_LIMITS.maxExercises}` }); return [] }
  const used = new Set()
  return list.map((ex, i) => {
    let base = null
    if (old) {
      const ref = ex?.exercise
      const id = ref == null ? null : (old.find((s, j) => !used.has(j) && s.id === ref) ? ref : resolveExercise(S, ref).id)
      const j = old.findIndex((s, k) => !used.has(k) && s.id === id)
      if (j >= 0) { used.add(j); base = old[j] }
    }
    return slotOf(S, ex, base, unit, `${field}[${i}]`, problems)
  }).filter(Boolean)
}

// Supersets are contiguous members of one phase, with at least two members. The app's cleanupSg
// only drops a singleton; a non-contiguous or cross-phase group is refused here instead of
// silently splitting into two sessions.
function checkSupersets(slots, at, problems) {
  const groups = new Map()
  slots.forEach((slot, i) => { if (slot?.sg) { const list = groups.get(slot.sg) || []; list.push(i); groups.set(slot.sg, list) } })
  for (const [sg, list] of groups) {
    if (list.length < 2) { problems.push({ field: `${at}.superset`, problem: `superset ${JSON.stringify(sg)} needs at least two exercises` }); continue }
    const contiguous = list.every((i, k) => k === 0 || i === list[k - 1] + 1)
    if (!contiguous) { problems.push({ field: `${at}.superset`, problem: `superset ${JSON.stringify(sg)} members must be adjacent` }); continue }
    if (new Set(list.map(i => slots[i].phase || 'work')).size > 1) problems.push({ field: `${at}.superset`, problem: `superset ${JSON.stringify(sg)} members must be in one phase` })
  }
}

function placeOnWeekdays(S, id, days) {
  S.week = S.week && typeof S.week === 'object' ? S.week : {}
  for (let d = 0; d < 7; d++) {
    const ids = [].concat(S.week[d] ?? []).filter(x => x != null && x !== '')
    const has = ids.includes(id)
    const want = days.includes(d)
    if (has === want) continue
    const next = want ? [...ids, id] : ids.filter(x => x !== id)
    if (next.length) S.week[d] = next; else delete S.week[d]
  }
}

/**
 * A new routine into `S` (mutated). `input`: { name, exercises: [{ exercise, sets?, reps? | seconds?,
 * weight?, rest_sec?, warmup_rest_sec?, note? }], weekdays?, unit? }. → { routine } or { problems } (S untouched).
 */
export function createRoutine(S, input, { id } = {}) {
  const problems = []
  const name = clean(input?.name, ROUTINE_LIMITS.maxName)
  if (!name) problems.push({ field: 'name', problem: 'a routine needs a name' })
  if ((S.routines || []).some(r => r && String(r.name || '').toLowerCase() === name.toLowerCase())) {
    problems.push({ field: 'name', problem: 'a routine with this name exists already; update it, or pick another name' })
  }
  const unit = input?.unit === 'lb' || input?.unit === 'kg' ? input.unit : S.unit === 'lb' ? 'lb' : 'kg'
  const ex = slotsOf(S, input?.exercises, null, unit, 'exercises', problems)
  const phases = input?.phases == null ? null : normalizePhases(input.phases)
  if (input?.phases != null && !phases) problems.push({ field: 'phases', problem: 'phases must list mobility/work/accessory/cooldown' })
  if (ex.some(e => e.phase) && !phases) problems.push({ field: 'phases', problem: 'an exercise phase needs the routine phases list' })
  if (phases) for (const e of ex) if (!e.phase) e.phase = 'work'
  checkSupersets(ex, 'exercises', problems)
  const days = input?.weekdays == null ? { days: null } : weekdaysOf(input.weekdays)
  if (days.problem) problems.push({ field: 'weekdays', problem: days.problem })
  if (problems.length) return { problems }
  const note = cleanRoutineNote(input?.note)
  const routine = { id: id || 'mr' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name, emoji: 'figureStrength', ...(phases ? { phases } : {}), ...(note ? { note } : {}), ex }
  cleanupSg(routine.ex)
  S.routines = [...(S.routines || []), routine]
  if (days.days) placeOnWeekdays(S, routine.id, days.days)
  return { routine }
}

/**
 * An existing routine changed in `S` (mutated). `patch`: { name?, exercises? (the whole new list),
 * add_exercises? (appended), weekdays? (the days it is on, all of them), unit? }.
 */
export function updateRoutine(S, routineId, patch) {
  const i = (S.routines || []).findIndex(r => r && r.id === routineId)
  if (i < 0) return { problems: [{ field: 'routine_id', problem: 'no routine with this id; list_routines has them' }] }
  const old = S.routines[i]
  const problems = []
  const next = { ...old }
  if (patch?.name != null) {
    const name = clean(patch.name, ROUTINE_LIMITS.maxName)
    if (!name) problems.push({ field: 'name', problem: 'a routine needs a name' })
    else if (S.routines.some((r, j) => j !== i && r && String(r.name || '').toLowerCase() === name.toLowerCase())) problems.push({ field: 'name', problem: 'another routine has this name' })
    else next.name = name
  }
  const unit = patch?.unit === 'lb' || patch?.unit === 'kg' ? patch.unit : S.unit === 'lb' ? 'lb' : 'kg'
  const oldEx = Array.isArray(old.ex) ? old.ex : []
  if (patch?.exercises != null) next.ex = slotsOf(S, patch.exercises, oldEx, unit, 'exercises', problems)
  if (patch?.add_exercises != null) next.ex = [...(next.ex || oldEx), ...slotsOf(S, patch.add_exercises, null, unit, 'add_exercises', problems)]
  if (patch?.note !== undefined) {
    const note = cleanRoutineNote(patch.note)
    if (note) next.note = note
    else delete next.note
  }
  if (patch?.phases !== undefined) {
    const phases = patch.phases == null ? null : normalizePhases(patch.phases)
    if (patch.phases != null && !phases) problems.push({ field: 'phases', problem: 'phases must list mobility/work/accessory/cooldown' })
    if (phases) { next.phases = phases; for (const e of next.ex || oldEx) if (!e.phase) e.phase = 'work' }
    else { delete next.phases; next.ex = withoutEntryPhases((next.ex || oldEx)) }
  }
  if ((next.ex || []).length > ROUTINE_LIMITS.maxExercises) problems.push({ field: 'exercises', problem: `at most ${ROUTINE_LIMITS.maxExercises}` })
  if ((next.ex || []).some(e => e.phase) && !next.phases) problems.push({ field: 'phases', problem: 'an exercise phase needs the routine phases list' })
  checkSupersets(next.ex || [], 'exercises', problems)
  const days = patch?.weekdays == null ? { days: null } : weekdaysOf(patch.weekdays)
  if (days.problem) problems.push({ field: 'weekdays', problem: days.problem })
  if (problems.length) return { problems }
  if (next.ex !== old.ex) { next.ex = next.ex.map(s => ({ ...s })); cleanupSg(next.ex) }
  const routines = [...S.routines]
  routines[i] = next
  S.routines = routines
  if (days.days) placeOnWeekdays(S, routineId, days.days)
  return { routine: next }
}

/** A routine gone from `S` (mutated), off every weekday and date it was planned on. */
export function removeRoutine(S, routineId) {
  const r = (S.routines || []).find(x => x && x.id === routineId)
  if (!r) return { problems: [{ field: 'routine_id', problem: 'no routine with this id; list_routines has them' }] }
  S.routines = [...S.routines]
  S.week = { ...(S.week || {}) }
  S.dayPlan = { ...(S.dayPlan || {}) }
  const dropped = deleteRoutine(S, routineId)
  return { routine: r, dropped }
}

/** The weekdays a routine is planned on, as names. */
export const routineWeekdays = (S, id) => WEEKDAYS.filter((_, d) => [].concat(S?.week?.[d] ?? []).includes(id))
