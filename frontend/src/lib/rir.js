// Optional RIR-based load selection (#1661). The policy is opt-in per exercise: read the last
// comparable exposure's lowest completed reps and final-set RIR, estimate the load that would
// leave the target RIR at the target reps, and round it onto a loadable step. Everything is
// derived from the log; nothing is stored except the policy and the optional outcome.
//
// RIR is reps in reserve, not RPE. A set logged as RPE is converted by `rirOf` (RPE 10 → 0,
// 9 → 1, …), so the rest of this module never has to know which scale the person used.

export const RIR_DEFAULT = 2
export const RIR_MIN = 0
export const RIR_MAX = 5
export const RIR_DELOAD_FACTOR = 0.8
export const RIR_RAISE_FACTOR = 1.075

const num = v => (v == null || v === '' ? Number.NaN : Number.isFinite(Number(v)) ? Number(v) : Number.NaN)
const roundTo = (v, step) => {
  const s = Number(step)
  if (!Number.isFinite(s) || s <= 0) return v
  const places = (String(s).split('.')[1] || '').length
  return Number((Math.round(v / s) * s).toFixed(Math.min(3, places)))
}

/** RIR from a set: its own RIR, else its RPE converted (10 → 0, 9 → 1, …). */
export function rirOf(set) {
  const rir = set?.rir
  if (rir != null && Number.isFinite(Number(rir))) return Math.max(0, Math.min(10, Number(rir)))
  const rpe = set?.rpe
  if (rpe != null && Number.isFinite(Number(rpe))) return Math.max(0, Math.min(10, 10 - Number(rpe)))
  return null
}

/** The target RIR a plan asks for, defaulting to 2 and bounded to 0..5. */
export const rirTargetOf = cfg => {
  const n = Number(cfg?.rirTarget)
  return Number.isFinite(n) ? Math.min(RIR_MAX, Math.max(RIR_MIN, Math.round(n))) : RIR_DEFAULT
}

/**
 * The next external load for an exercise trained at `weight` for `reps` with `rir` in reserve.
 * Epley is used on the effective reps (reps + RIR); the target load is the one that leaves
 * `targetRir` at `targetReps`, clamped to the last load's -20%..+7.5% window and then rounded
 * to `step`. Null when there is no usable exposure or no load to return.
 */
export function rirNextLoad({ weight, reps, rir, targetReps, targetRir = RIR_DEFAULT, step = 2.5, rules = null }) {
  const w = num(weight), r = num(reps), have = num(rir), target = num(targetReps), reserve = num(targetRir)
  if (!(w > 0) || !(r > 0) || !Number.isFinite(have) || have < 0 || !Number.isFinite(target) || target <= 0 || !Number.isFinite(reserve) || reserve < 0) return null
  const e1rm = w * (1 + (r + have) / 30)
  const raw = e1rm / (1 + (target + reserve) / 30)
  if (!Number.isFinite(raw) || raw <= 0) return null
  const low = w * RIR_DELOAD_FACTOR
  const high = w * RIR_RAISE_FACTOR
  let rounded
  if (rules) {
    const want = Math.min(high, Math.max(low, raw))
    const candidates = rules.around(want, high, false).filter(x => x >= low - 1e-9)
    if (!candidates.length) return null
    rounded = candidates.reduce((best, v) => {
      const d = Math.abs(v - raw), bd = Math.abs(best - raw)
      return d < bd - 1e-9 || (Math.abs(d - bd) <= 1e-9 && v > best) ? v : best
    })
  } else rounded = roundTo(Math.min(high, Math.max(low, raw)), step)
  if (!(rounded > 0) || !Number.isFinite(rounded)) return null
  return {
    weight: rounded,
    raw,
    e1rm: Math.round(e1rm * 100) / 100,
    low: Math.round(low * 100) / 100,
    high: Math.round(high * 100) / 100,
  }
}
