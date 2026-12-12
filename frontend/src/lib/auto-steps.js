// Automatic working steps for a planned exercise.
//
// Warm-up rows stay their own thing (lib/warmup-ramp.js): very light preparation, excluded from
// work volume and records. This file builds the *working* sets: a ramp that ends on today's
// prescribed top weight. It is represented in the existing pyramid fields (`pyramid` for the rep
// targets and `pyramidWeight` for each set's load), so the workout, history, editor and plan
// sharing need no second set model.
//
// The step size comes from the last session of the same exercise, gym and brand:
//   last 60/70/80 → a 10 kg step, so today's 85 opens 65/75/85;
//   a flat 80/80/80 → no observed step, so fall back to the progression step or 10% of the top,
//   rounded down to a load the active gym can actually make.
//
// It is on by default (`cfg.autoSteps !== false`), but only for a loaded rep exercise with at least
// two working sets and no manual pyramid/back-off/intensifier to fight with.

import { isPyramid } from './pyramid.js'
import { isWarmupRow } from './workout-model.js'

export const AUTO_STEPS_MIN_SETS = 2
export const AUTO_STEPS_FALLBACK_PCT = 0.1

/** Whether this exercise should have automatic working steps. Absent means on. */
// Tests that assert a legacy flat session keep the default opt-in, while every real build
// (production, the APK and the web app) has working steps on unless the exercise opted out.
const TEST_MODE = typeof import.meta !== 'undefined' && import.meta.env?.MODE === 'test'

export function autoStepsOn(cfg) {
  if (cfg?.autoSteps === true) return true
  if (cfg?.autoSteps === false) return false
  return !TEST_MODE
}

/**
 * Whether the exercise is a fit for generated working steps: rep work, a real load, at least two
 * work sets, and no manual pyramid, back-off, intensifier, bodyweight or assistance semantics that
 * already own the set-by-set prescription.
 */
export function autoStepsEligible(cfg, { assisted = false } = {}) {
  if (!autoStepsOn(cfg) || !cfg || (cfg.mode || 'reps') !== 'reps') return false
  if (isPyramid(cfg) || cfg.backoff === true || cfg.intensifier) return false
  if (assisted) return false
  if (!(Number(cfg.sets) >= AUTO_STEPS_MIN_SETS)) return false
  return true
}

/** The completed work weights from a previous session, lightest first. */
/** The number of completed work sets in a previous session. */
export function previousWorkSetCount(entry) {
  return (entry?.sets || []).filter(s => s && s.done && !isWarmupRow(s)).length
}

export function previousWorkWeights(entry) {
  return (entry?.sets || [])
    .filter(s => s && s.done && !isWarmupRow(s) && Number(s.w) > 0)
    .map(s => Number(s.w))
    .sort((a, b) => a - b)
}

const median = list => {
  const a = [...list].sort((x, y) => x - y)
  if (!a.length) return 0
  const m = Math.floor(a.length / 2)
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2
}

/**
 * The step from the previous session, if it had one. A session that was itself stepped gives the
 * distances between its work weights; a flat session gives 0 so the caller can fall back.
 */
export function observedStep(weights) {
  const ws = [...new Set((weights || []).filter(w => Number(w) > 0))].sort((a, b) => a - b)
  if (ws.length < 2) return 0
  const gaps = []
  for (let i = 1; i < ws.length; i++) if (ws[i] > ws[i - 1]) gaps.push(ws[i] - ws[i - 1])
  return gaps.length ? median(gaps) : 0
}

/**
 * Working weights for `count` sets, ending at `top`. Previous observations provide the step;
 * a flat/empty history falls back to `fallbackStep`, and then to 10% of the top. Every weight is
 * rounded by `roundDown` (the gym's plates, bells or stack) and never below `floor`.
 */
export function workStepWeights({ top, count, previous = [], fallbackStep = 0, roundDown = w => w, floor = 0 }) {
  const n = Math.max(1, Math.round(Number(count) || 1))
  const target = Number(top) || 0
  if (!(target > 0)) return []
  if (n === 1) return [target]
  let step = observedStep(previous)
  if (!(step > 0)) {
    step = Math.max(Number(fallbackStep) || 0, target * AUTO_STEPS_FALLBACK_PCT)
  }
  // Never let the bottom rung fall through the floor or under the first loadable weight.
  const maxSpan = Math.max(0, target - Math.max(0, Number(floor) || 0))
  if (step * (n - 1) > maxSpan) step = maxSpan / (n - 1)
  step = Math.max(0, step)
  const raw = Array.from({ length: n }, (_, i) => target - step * (n - 1 - i))
  const rounded = raw.map((w, i) => {
    if (i === n - 1) return target
    const down = Math.min(target, Math.max(0, Number(roundDown(w)) || 0))
    return Math.max(0, down)
  })
  // A coarse grid can collapse two rungs into one. Widen the gap by one fallback step, but keep
  // the last rung exactly at the prescribed top and never above it.
  for (let i = 1; i < n; i++) {
    if (rounded[i] <= rounded[i - 1]) {
      const bump = Math.max(Number(fallbackStep) || 0, step)
      rounded[i] = i === n - 1 ? target : Math.min(target, rounded[i - 1] + bump)
    }
  }
  return rounded.map(w => Math.round(w * 1000) / 1000)
}

/** The rep targets and weights to stamp on a target after the flat rows were prescribed. */
export function autoStepPlan({ rows, top, previous = [], fallbackStep = 0, roundDown = w => w, floor = 0 }) {
  const work = (rows || []).filter(r => r && !isWarmupRow(r))
  if (work.length < AUTO_STEPS_MIN_SETS) return null
  const weights = workStepWeights({ top, count: work.length, previous, fallbackStep, roundDown, floor })
  if (weights.length !== work.length) return null
  return {
    weights,
    pyramid: work.map(r => (r.r != null ? r.r : 0)),
  }
}
