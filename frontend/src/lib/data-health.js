// Data health: a read-only look at the profile's own state. It reports what would make a screen
// or a sync unhappy (orphan routine ids, duplicate ids, rows that are not rows) and never repairs,
// deletes or uploads anything. Missing catalogue ids are a warning by design: a deleted custom
// exercise is allowed, a workout that names nothing is not.
import { EXIDX } from './exercises.js'

const list = v => (Array.isArray(v) ? v : [])
const obj = v => !!v && typeof v === 'object' && !Array.isArray(v)
const ids = (items, key = 'id') => list(items).map(x => x && x[key]).filter(x => x != null).map(String)
const dupes = values => {
  const seen = new Set(), out = new Set()
  for (const v of values) { if (seen.has(v)) out.add(v); else seen.add(v) }
  return [...out]
}
const refs = w => [...new Set([].concat(w?.routineId || [], w?.routineIds || []).filter(Boolean).map(String))]
const customIds = S => new Set(ids(S?.customEx))

const problem = (id, severity, count, samples = []) => ({ id, severity, count, samples: samples.slice(0, 5) })

/** `{ ok, problems, counts, report }`; problems are advisory findings, never applied. */
export function dataHealth(S) {
  const s = S || {}
  const workouts = list(s.workouts)
  const routines = list(s.routines)
  const custom = customIds(s)
  const knownEx = id => !!EXIDX[id] || custom.has(String(id))
  const routineIds = new Set([...ids(routines), ...(Array.isArray(s.deleted?.routines) ? [] : [])])
  const problems = []

  const badWorkouts = workouts.filter(w => !obj(w) || !Array.isArray(w.entries)).length
  if (badWorkouts) problems.push(problem('broken-workouts', 'fail', badWorkouts))
  const badRoutines = routines.filter(r => !obj(r) || !Array.isArray(r.ex)).length
  if (badRoutines) problems.push(problem('broken-routines', 'fail', badRoutines))

  const dupWorkouts = dupes(ids(workouts))
  if (dupWorkouts.length) problems.push(problem('duplicate-workouts', 'fail', dupWorkouts.length, dupWorkouts))
  const dupRoutines = dupes(ids(routines))
  if (dupRoutines.length) problems.push(problem('duplicate-routines', 'fail', dupRoutines.length, dupRoutines))
  const dupCustom = dupes(ids(s.customEx))
  if (dupCustom.length) problems.push(problem('duplicate-exercises', 'fail', dupCustom.length, dupCustom))

  const orphanRoutine = new Set()
  for (const w of workouts) for (const id of refs(w)) if (!routineIds.has(id)) orphanRoutine.add(id)
  for (const mapName of ['week', 'dayPlan']) {
    const map = obj(s[mapName]) ? s[mapName] : {}
    for (const v of Object.values(map)) for (const id of [].concat(v == null ? [] : v)) if (typeof id === 'string' && id !== 'rest' && !routineIds.has(id)) orphanRoutine.add(id)
  }
  for (const id of [...(s.rotation?.sequence || []), ...(s.queue?.ids || [])]) if (typeof id === 'string' && id !== 'rest' && !routineIds.has(id)) orphanRoutine.add(id)
  if (orphanRoutine.size) problems.push(problem('orphan-routines', 'warn', orphanRoutine.size, [...orphanRoutine]))

  const unknownEx = new Set()
  const scan = (entries) => { for (const e of list(entries)) if (e?.id != null && !knownEx(String(e.id))) unknownEx.add(String(e.id)) }
  for (const w of workouts) scan(w?.entries)
  for (const r of routines) scan(r?.ex)
  if (unknownEx.size) problems.push(problem('unknown-exercises', 'warn', unknownEx.size, [...unknownEx]))

  const counts = {
    workouts: workouts.length, routines: routines.length, customEx: list(s.customEx).length,
    bodyweight: list(s.bodyweight).length, measurements: list(s.measurements).length,
  }
  return {
    ok: !problems.some(p => p.severity === 'fail'),
    problems, counts,
    report: ['openGym data health', ...Object.entries(counts).map(([k, v]) => `${k}: ${v}`), ...problems.map(p => `${p.severity.toUpperCase()} ${p.id}: ${p.count}${p.samples.length ? ' (' + p.samples.join(', ') + ')' : ''}`)].join('\n'),
  }
}
