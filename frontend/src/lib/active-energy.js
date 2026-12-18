// Active energy for a workout logged on the phone (#724, D#917). Apple Health and Health Connect
// show a workout without calories as 0 kcal, and nothing on the phone measures them, so openGym
// writes an estimate: MET of what was done × body weight × time. The Apple Watch app measures its
// own and saves those instead (WorkoutManager.swift); this is only for the phone's copy.
//
// Active energy leaves out what the body burns at rest anyway (Apple Health adds that as resting
// energy on its own), so each MET counts minus the 1 MET of sitting still.
import { exerciseType, sessionType } from './workout-type.js'
import { hasCompletedWork, isWarmupRow, modeForEntry } from './workout-model.js'
import { bodyweightAt } from './relative-strength.js'
import { isPaused } from './workout-pause.js'

const LB_PER_KG = 2.2046226218

// Compendium of Physical Activities, rounded. Strength sits between "general" (3.5) and
// "vigorous" (6.0): a session with its rests in it, not one long set.
export const MET = {
  strength_training: 5, walking: 3.5, running: 9, biking_stationary: 7, biking: 7.5, elliptical: 5,
  stair_climbing_machine: 9, rowing: 7, jump_rope: 11, hiit: 8, mixed_cardio: 6, yoga: 2.5,
  flexibility: 2.3, other_workout: 4.5,
}

// No weigh-in at all: a grown-up of average weight, so the workout still gets something sane.
export const FALLBACK_KG = 75
// Body weights outside this are typos, not people (bodyKgFor).
export const MIN_BODY_KG = 20
export const MAX_BODY_KG = 400
// A workout left running overnight burns no more than a long one.
export const MAX_HOURS = 3

const metOf = type => MET[type] ?? MET.other_workout

// How hard it felt (1 to 10, "How hard it felt" on cardio) nudges the MET: 5 is as listed, 10 a
// good 40% more, 1 about a third less.
const effortFactor = rpe => {
  const r = Number(rpe)
  return r >= 1 && r <= 10 ? 0.6 + 0.08 * r : 1
}

/**
 * The body weight (kg) a workout is worked out with: the one the workout logged, else the weigh-in
 * nearest its day (any distance, an old one beats a guess), else FALLBACK_KG.
 */
export function weightForEnergy(S, w) {
  const toKg = v => (S?.unit === 'lb' ? v / LB_PER_KG : v)
  // A typo (800 instead of 80, a weight in grams) is no body weight: the next best is taken.
  const sane = v => Number.isFinite(v) && v >= MIN_BODY_KG && v <= MAX_BODY_KG
  const own = toKg(Number(w?.bw))
  if (sane(own)) return { kg: own, source: 'workout' }
  const near = toKg(bodyweightAt(S?.bodyweight, Number(w?.start), Infinity))
  return sane(near) ? { kg: near, source: 'weigh-in' } : { kg: FALLBACK_KG, source: 'fallback' }
}

/** The body weight (kg) a workout is worked out with; use weightForEnergy for its source. */
export function bodyKgFor(S, w) {
  return weightForEnergy(S, w).kg
}

/**
 * Estimated active kcal for a finished workout, rounded, or null without a start and end. Cardio
 * with its minutes logged counts those minutes at its own MET (and effort); the rest of the
 * session counts at strength training's MET, or the session's own type when nothing was lifted.
 */
export function activeKcal(w, kg, opts) {
  return activeKcalParts(w, kg, opts).kcal
}

/**
 * activeKcal with the cardio part split out: `byEntry` maps an entry's index in `w.entries` to its
 * own estimated kcal (cardio entries only). Strength time has no split.
 */
export function activeKcalParts(w, kg, { planned = null } = {}) {
  const start = Number(w?.start), end = Number(w?.end)
  if (!(start > 0) || !(end > start) || !(kg > 0)) return { kcal: null, byEntry: {} }
  const hours = Math.min(MAX_HOURS, (end - start) / 3600e3)
  const all = w.entries || []
  const done = all.filter(e => (e.sets || []).some(hasCompletedWork))
  const byEntry = {}
  let cardioHours = 0, kcal = 0
  for (const e of done) {
    if (modeForEntry(e) !== 'cardio') continue
    const met = metOf(exerciseType(e))
    let own = 0
    for (const s of e.sets || []) {
      if (isWarmupRow(s) || !hasCompletedWork(s)) continue
      const h = Math.max(0, Number(s.min) || 0) / 60
      if (!h) continue
      const take = Math.min(h, hours - cardioHours)
      if (take <= 0) break
      cardioHours += take
      own += (met * effortFactor(s.rpe) - 1) * kg * take
    }
    kcal += own
    if (own > 0) byEntry[all.indexOf(e)] = Math.max(0, Math.round(own))
  }
  const type = done.length ? sessionType(w) : (planned || sessionType(w))
  const lifted = done.some(e => exerciseType(e) === 'strength_training')
  const base = metOf(lifted ? 'strength_training' : type)
  kcal += (base - 1) * kg * Math.max(0, hours - cardioHours)
  return { kcal: Math.max(0, Math.round(kcal)), byEntry }
}

/**
 * The complete, saved energy snapshot. `end` comes from a finished workout; the live estimate
 * passes `now` and settles on pausedAt while paused (resumeWorkout has already moved start on,
 * so pausedMs must not be subtracted again). Returns null when no honest estimate can be made.
 */
export function estimateWorkoutEnergy(S, w, { planned = null, now = null } = {}) {
  const weight = weightForEnergy(S, w)
  const end = Number(w?.end) > 0 ? w.end
    : now != null ? (isPaused(w) ? Math.min(Number(now), Number(w.pausedAt)) : Number(now)) : null
  const kcal = activeKcal({ ...w, end }, weight.kg, { planned })
  if (kcal == null) return null
  return { kcal, source: 'estimate', basis: 'active', method: 'met-v1', bodyKg: weight.kg, weightSource: weight.source }
}

/** Recompute an estimate after a workout edit, keeping the saved body-weight snapshot. A
 * measured/manual snapshot is never replaced by this path. */
export function reestimateWorkoutEnergy(w, previous) {
  if (!previous || previous.source !== 'estimate' || previous.basis !== 'active' || previous.method !== 'met-v1') return previous
  const kg = Number(previous.bodyKg)
  if (!(kg > 0)) return previous
  const kcal = activeKcal(w, kg)
  return kcal == null ? previous : { ...previous, kcal }
}

const ENERGY_SOURCES = new Set(['estimate', 'health', 'manual'])
const ENERGY_BASES = new Set(['active', 'total'])
const WEIGHT_SOURCES = new Set(['workout', 'weigh-in', 'fallback'])

/** Read a stored snapshot strictly enough that old or synced junk cannot reach the UI. */
export function cleanEnergySnapshot(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const kcal = Number(raw.kcal)
  if (!Number.isFinite(kcal) || kcal < 0 || kcal > 100000) return null
  if (!ENERGY_SOURCES.has(raw.source) || !ENERGY_BASES.has(raw.basis)) return null
  const method = typeof raw.method === 'string' && raw.method.trim() ? raw.method.trim().slice(0, 40) : ''
  const out = { kcal: Math.round(kcal), source: raw.source, basis: raw.basis, ...(method ? { method } : {}) }
  const kg = Number(raw.bodyKg)
  if (Number.isFinite(kg) && kg >= MIN_BODY_KG && kg <= MAX_BODY_KG) out.bodyKg = kg
  if (WEIGHT_SOURCES.has(raw.weightSource)) out.weightSource = raw.weightSource
  return out
}

/** The stored snapshot, or a temporary estimate for a legacy record that has none yet. */
export function energyOf(S, w, { fallback = true } = {}) {
  const stored = cleanEnergySnapshot(w?.energy)
  if (stored) return stored
  return fallback ? estimateWorkoutEnergy(S, w) : null
}

/** A workout's reportable active calories from its saved snapshot (or a legacy estimate). */
export function burnedKcal(S, w) {
  const energy = energyOf(S, w)
  if (!energy || energy.basis !== 'active') return null
  const kg = Number(energy.bodyKg) > 0 ? energy.bodyKg : bodyKgFor(S, w)
  const weight = Math.round(S?.unit === 'lb' ? kg * LB_PER_KG : kg)
  const own = Number(w?.bw) > 0 ? (S?.unit === 'lb' ? Number(w.bw) / LB_PER_KG : Number(w.bw)) : null
  return {
    kcal: Math.max(0, Math.round(energy.kcal)),
    measured: energy.source !== 'estimate',
    kg, weight,
    fromWorkout: energy.weightSource === 'workout' || (own != null && Math.abs(own - kg) < 1e-6),
  }
}

/** Cardio entries' own estimated kcal, only when the workout's total is an estimate. */
export function exerciseKcal(S, w) {
  const burn = burnedKcal(S, w)
  if (!burn || burn.measured) return {}
  return activeKcalParts(w, burn.kg).byEntry
}
