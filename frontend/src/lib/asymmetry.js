// Left/right asymmetry from per-side sets already in the log (#60): no new data, no new field.
// The comparison is the side's work — weight × reps for a loaded set, reps for bodyweight, seconds
// for a hold, metres for a carry — and the flag starts at a tenth, the point where a difference is
// worth noticing rather than measurement noise.
import { isSideSet } from './workout-model.js'

export const ASYMMETRY_FLAG_PCT = 10

const workOf = side => {
  if (!side || side.done !== true) return null
  const w = Number(side.w) || 0, r = Number(side.r) || 0
  if (r > 0) return Math.max(w, 1) * r
  const sec = Number(side.sec) || 0
  if (sec > 0) return sec
  const m = Number(side.m) || 0
  return m > 0 ? m : null
}

/** The sides of one completed per-side set, or null when it cannot be compared. */
export function asymmetryOf(set) {
  if (!isSideSet(set)) return null
  const left = workOf(set.sides?.L), right = workOf(set.sides?.R)
  if (!(left > 0) || !(right > 0)) return null
  const high = Math.max(left, right), low = Math.min(left, right)
  const pct = Math.round((high - low) / high * 100)
  return { left, right, pct, weaker: left < right ? 'left' : 'right', flagged: pct >= ASYMMETRY_FLAG_PCT }
}

/** The newest comparable per-side set of an exercise, with its day, or null. */
export function latestAsymmetry(workouts, exId) {
  const list = (Array.isArray(workouts) ? workouts : [])
    .filter(w => w && w.d)
    .sort((a, b) => (String(a.d) < String(b.d) ? 1 : String(a.d) > String(b.d) ? -1 : 0))
  for (const w of list) {
    for (const e of w.entries || []) {
      if (e?.id !== exId) continue
      const sets = (e.sets || []).filter(isSideSet).slice().reverse()
      for (const s of sets) {
        const a = asymmetryOf(s)
        if (a) return { ...a, d: w.d }
      }
    }
  }
  return null
}
