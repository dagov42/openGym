// What the current session could still burn under the same met-v1 estimate. Only future cardio
// minutes add time here; strength sets/reps/weight are training changes without an invented kcal
// effect. The function clones the session and uses the real adapt handlers, so it never changes
// the workout the lifter is looking at.
import { applyAdapt } from './coach-adapt.js'
import { MAX_HOURS, estimateWorkoutEnergy, weightForEnergy } from './active-energy.js'
import { isPaused } from './workout-pause.js'
import { hasCompletedWork, isWarmupRow, modeForEntry } from './workout-model.js'

const MAX_MINUTES = MAX_HOURS * 60

function endNowOf(a, now) {
  return isPaused(a) ? Math.min(now, Number(a.pausedAt)) : now
}

function projectOne(S, active, now) {
  if (!active || !(Number(active.start) > 0)) return { kcal: null, minutes: null, rawMinutes: null, futureMinutes: 0 }
  const a = structuredClone(active)
  const effective = endNowOf(a, now)
  let futureMinutes = 0
  for (const e of a.entries || []) {
    if (modeForEntry(e) !== 'cardio') continue
    for (const s of e.sets || []) {
      if (isWarmupRow(s) || hasCompletedWork(s)) continue
      const min = Number(s.min)
      if (min > 0) { futureMinutes += min; s.done = true }
    }
  }
  const end = effective + futureMinutes * 60000
  const energy = estimateWorkoutEnergy(S, { ...a, end })
  const minutes = Math.min(MAX_MINUTES, Math.max(0, (end - Number(a.start)) / 60000))
  return { kcal: energy?.kcal ?? null, minutes: Math.round(minutes), rawMinutes: Math.round((end - Number(a.start)) / 60000), futureMinutes }
}

/**
 * projectWorkoutEnergy(S, active, changes, constraints) -> { beforeKcal, projectedKcal,
 * deltaKcal, beforeMinutes, projectedMinutes, maxMinutes, bodyKg, weightSource, estimated,
 * constraint... }. `changes` are the same validated adapt changes the app would apply.
 */
export function projectWorkoutEnergy(S, active, changes = [], constraints = {}) {
  const now = Number.isFinite(constraints.now) ? constraints.now : Date.now()
  const before = projectOne(S, active, now)
  const weight = weightForEnergy(S, active || {})
  let after = before
  if (Array.isArray(changes) && changes.length && active) {
    const s = { ...S, active: structuredClone(active), coach: {} }
    const p = {
      kind: 'adapt', activeId: active.id || null,
      changes: changes.map((c, i) => ({ ...c, id: c.id || `projection-${i}` })),
    }
    applyAdapt(s, p, p.changes.map(c => c.id))
    after = projectOne(S, s.active, now)
  }
  const targetKcal = Number.isFinite(constraints.targetKcal) && constraints.targetKcal > 0 ? constraints.targetKcal : null
  const maxMinutes = Number.isFinite(constraints.maxMinutes) && constraints.maxMinutes > 0
    ? Math.min(MAX_MINUTES, constraints.maxMinutes) : MAX_MINUTES
  const withinLimit = after.rawMinutes == null ? null : after.rawMinutes <= maxMinutes
  const feasible = targetKcal == null || after.kcal == null ? null
    : after.kcal >= targetKcal && withinLimit !== false
  const deltaKcal = before.kcal != null && after.kcal != null ? after.kcal - before.kcal : null
  return {
    basis: 'active', method: 'met-v1', estimated: true,
    beforeKcal: before.kcal, projectedKcal: after.kcal,
    deltaKcal,
    beforeMinutes: before.minutes, projectedMinutes: after.minutes, rawProjectedMinutes: after.rawMinutes,
    maxMinutes, targetKcal, withinLimit, feasible,
    overMaxMinutes: after.rawMinutes == null ? null : Math.max(0, after.rawMinutes - maxMinutes),
    gapKcal: targetKcal != null && after.kcal != null ? targetKcal - after.kcal : null,
    ...(weight.kg > 0 ? { bodyKg: weight.kg, weightSource: weight.source } : {}),
  }
}
