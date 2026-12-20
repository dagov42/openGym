// Load rules for one exercise's weight column. Most lifts keep the increment's arithmetic;
// dumbbells without an explicit inventory use the standard whole-kg rack (1 to 10 by one, then
// by two), and lb dumbbells stay on whole pounds. A cable stack without a listed stack stays on
// whole pounds in lb and on the half-kilogram grid in kg. Explicit inventory and machine stacks
// keep their finite lists. Callers pass the state already in the exercise's own unit (exView).
//
// The standard rack is computed, never stored or returned as a giant array. Every operation
// returns a number in the same unit as its input; null means there is no next rung in that
// direction (the caller keeps the current value).
import { ownedWeightsFor, ownedKindFor, ownedUp, ownedDown, ownedFloor, ownedDeload, ownedAround, dbLoadFor, bellsIn } from './dumbbells.js'
import { exerciseOf as exOf, isAssisted, isBodyweightEq, defaultIncrement } from './exercises.js'

const EPS = 1e-6
const tidy = v => Math.round(v * 1000) / 1000 + 0
const unitOf = S => (S?.unit === 'lb' ? 'lb' : 'kg')

const kgUpOne = x => {
  if (x < 10 - EPS) return Math.min(10, Math.floor(x + EPS) + 1)
  if (x < 12 - EPS) return 12
  return Math.floor((x + EPS) / 2) * 2 + 2
}
const kgDownOne = x => {
  if (x <= 1 + EPS) return null
  if (x <= 10 + EPS) return Math.max(1, Math.ceil(x - EPS) - 1)
  if (x < 12 - EPS) return 10
  return Math.ceil((x - EPS) / 2) * 2 - 2
}
const kgFloor = x => {
  if (!(x > 0)) return 0
  if (x >= 12 - EPS) return Math.floor((x + EPS) / 2) * 2
  if (x >= 10 - EPS) return 10
  return Math.min(10, Math.floor(x + EPS))
}
const kgCeil = x => {
  if (!(x > 0)) return 1
  const f = kgFloor(x)
  if (f === x) return f
  return f > 0 ? kgUpOne(f) : 1
}
const kgSnap = x => {
  if (!(x > 0)) return 0
  const lo = kgFloor(x)
  if (!lo) return 1
  const hi = Math.abs(lo - x) < EPS ? lo : kgUpOne(lo)
  return x - lo >= hi - x - EPS ? hi : lo
}
const kgAround = (ideal, max = Infinity, strict = false) => {
  if (!(ideal > 0) || !(max > 0)) return []
  const ok = x => x > 0 && x <= max + EPS && (!strict || x < max - EPS)
  const lo = kgFloor(Math.min(ideal, max))
  const hi = kgCeil(ideal)
  return [...new Set([lo, hi].filter(ok))].sort((a, b) => a - b)
}
const kgDeload = (w, factor) => {
  if (!(w > 0)) return w
  const ideal = w * factor
  const snapped = kgSnap(ideal)
  if (snapped < w - EPS) return snapped
  return kgDownOne(w) ?? w
}

// The standard kg rack is one bell; turning it into both-bells-total multiplies every rung.
const kgRules = factor => {
  const from = w => (Number(w) || 0) / factor
  const out = w => (w == null ? null : tidy(w * factor))
  const up = (w, rungs = 1) => {
    let x = from(w)
    for (let i = 0; i < Math.max(1, Math.round(rungs)); i++) x = kgUpOne(x)
    return out(x)
  }
  const down = (w, rungs = 1) => {
    let x = from(w)
    for (let i = 0; i < Math.max(1, Math.round(rungs)); i++) {
      x = kgDownOne(x)
      if (x == null) return null
    }
    return out(x)
  }
  return {
    source: 'standard-dumbbells', capped: false, pairs: factor > 1,
    up, down,
    snap: w => out(kgSnap(from(w))),
    nearest: w => out(kgSnap(from(w))),
    deload: (w, factor0) => out(kgDeload(from(w), factor0)),
    around: (ideal, max = Infinity, strict = false) => kgAround(from(ideal), max === Infinity ? Infinity : from(max), strict).map(out),
    floor: w => out(kgFloor(from(w))),
  }
}

// Whole displayed pounds. The desired step stays the exercise/profile increment; the result is
// rounded to an integer in the direction asked, so a 2.5 lb step can never land on 12.5 lb.
const lbRules = (step, factor = 1, source = 'standard-dumbbells') => {
  const inc = Number(step) > 0 ? Number(step) : 1
  const from = w => (Number(w) || 0) / factor
  const out = w => (w == null ? null : tidy(w * factor))
  const upOne = x => {
    const cur = Number(x) || 0
    let next = Math.ceil(cur + inc - EPS)
    if (!(next > cur + EPS)) next = Math.floor(cur + EPS) + 1
    return Math.max(1, next)
  }
  const downOne = x => {
    const cur = Number(x) || 0
    if (!(cur > 1 + EPS)) return null
    let next = Math.floor(cur - inc + EPS)
    if (!(next < cur - EPS)) next = Math.ceil(cur - EPS) - 1
    next = Math.max(1, next)
    return next < cur - EPS ? next : null
  }
  const snap = x => (Number(x) > 0 ? Math.max(1, Math.round(Number(x))) : 0)
  const up = (w, rungs = 1) => { let x = from(w); for (let i = 0; i < Math.max(1, Math.round(rungs)); i++) x = upOne(x); return out(x) }
  const down = (w, rungs = 1) => {
    let x = from(w)
    for (let i = 0; i < Math.max(1, Math.round(rungs)); i++) { x = downOne(x); if (x == null) return null }
    return out(x)
  }
  const around = (ideal, max = Infinity, strict = false) => {
    const v = Number(ideal) / factor
    const mx = max === Infinity ? Infinity : Number(max) / factor
    if (!(v > 0) || !(mx > 0)) return []
    const lo = Math.floor(v), hi = Math.ceil(v)
    return [...new Set([lo, hi])].filter(x => x > 0 && x <= mx + EPS && (!strict || x < mx - EPS)).sort((a, b) => a - b).map(out)
  }
  return {
    source, capped: false, pairs: factor > 1,
    up, down, snap: w => out(snap(from(w))), nearest: w => out(snap(from(w))),
    deload: (w, factor0) => {
      const cur = from(w)
      if (!(cur > 0)) return w
      const ideal = cur * factor0
      let next = Math.min(Math.round(ideal), Math.ceil(cur - EPS) - 1)
      next = Math.max(1, next)
      return out(next < cur - EPS ? next : down(cur) ?? cur)
    },
    around,
    floor: w => out(Math.floor(from(w) + EPS)),
  }
}

// A typical cable stack is labelled in whole pounds, while metric plates come in half-kilogram
// steps. Without the machine's own finite list, keep cable weights on the unit's real grid:
// integer pounds in lb and x.0 / x.5 kg in kg. The requested increment is rounded up to that grid.
const halfKgRules = step => {
  const inc = Number(step) > 0 ? Number(step) : 0.5
  const grid = 0.5
  const upOne = x => {
    const cur = Number(x) || 0
    let next = Math.ceil((cur + inc) / grid - EPS) * grid
    if (!(next > cur + EPS)) next = (Math.floor(cur / grid + EPS) + 1) * grid
    return Math.max(grid, tidy(next))
  }
  const downOne = x => {
    const cur = Number(x) || 0
    if (!(cur > grid + EPS)) return null
    let next = Math.floor((cur - inc) / grid + EPS) * grid
    if (!(next < cur - EPS)) next = (Math.ceil(cur / grid - EPS) - 1) * grid
    next = Math.max(grid, tidy(next))
    return next < cur - EPS ? next : null
  }
  const snap = x => {
    const n = Number(x) || 0
    return n > 0 ? Math.max(grid, tidy(Math.round(n / grid) * grid)) : 0
  }
  const up = (w, rungs = 1) => {
    let x = w
    for (let i = 0; i < Math.max(1, Math.round(rungs)); i++) x = upOne(x)
    return x == null ? null : tidy(x)
  }
  const down = (w, rungs = 1) => {
    let x = w
    for (let i = 0; i < Math.max(1, Math.round(rungs)); i++) { x = downOne(x); if (x == null) return null }
    return x == null ? null : tidy(x)
  }
  return {
    source: 'standard-cable', capped: false, pairs: false,
    up, down, snap, nearest: snap,
    deload: (w, factor) => {
      const cur = Number(w) || 0
      if (!(cur > 0)) return w
      const snapped = snap(cur * factor)
      if (snapped < cur - EPS) return snapped
      return downOne(cur) ?? cur
    },
    around: (ideal, max = Infinity, strict = false) => {
      const v = Number(ideal), mx = max === Infinity ? Infinity : Number(max)
      if (!(v > 0) || !(mx > 0)) return []
      const lo = Math.floor(v / grid + EPS) * grid
      const hi = Math.ceil(v / grid - EPS) * grid
      return [...new Set([lo, hi])].filter(x => x > 0 && x <= mx + EPS && (!strict || x < mx - EPS)).sort((a, b) => a - b).map(tidy)
    },
    floor: w => {
      const n = Number(w) || 0
      return n > 0 ? Math.max(0, tidy(Math.floor(n / grid + EPS) * grid)) : 0
    },
  }
}

const listRules = (list, source, pairs = false) => ({
  source, capped: true, pairs,
  up: (w, rungs = 1) => { let x = w; for (let i = 0; i < Math.max(1, Math.round(rungs)); i++) { x = ownedUp(list, x); if (x == null) return null } return x },
  down: (w, rungs = 1) => { let x = w; for (let i = 0; i < Math.max(1, Math.round(rungs)); i++) { x = ownedDown(list, x); if (x == null) return null } return x },
  snap: w => {
    const x = Number(w) || 0
    if (!(x > 0)) return 0
    const lo = [...list].reverse().find(v => v <= x + EPS)
    const hi = list.find(v => v >= x - EPS)
    if (lo == null) return hi ?? 0
    if (hi == null) return lo
    return x - lo >= hi - x - EPS ? hi : lo
  },
  nearest: w => {
    const x = Number(w) || 0
    if (!(x > 0)) return 0
    if (list.length === 1) return list[0]
    return list.reduce((best, v) => {
      const d = Math.abs(v - x), bd = Math.abs(best - x)
      return d < bd - EPS || (Math.abs(d - bd) <= EPS && v > best) ? v : best
    }, list[0])
  },
  deload: (w, factor) => ownedDeload(list, w, factor),
  around: (ideal, max = Math.max(...list), strict = false) => ownedAround(ideal, list, max, strict),
  floor: w => ownedFloor(list, w),
})

/**
 * The load rules for one exercise. Null means the caller keeps the existing increment arithmetic.
 * S must be in the exercise's own unit when that unit is pinned (exView does that).
 */
export function loadRulesFor(S, cfg) {
  const owned = ownedWeightsFor(S, cfg)
  if (owned) {
    const stack = ownedKindFor(S, cfg) === 'stack'
    const pairs = !stack && dbLoadFor(S, cfg) === 'total' && bellsIn(cfg) === 2
    return listRules(owned, stack ? 'stack' : 'dumbbell-inventory', pairs)
  }
  const bw = cfg?.bodyweight != null ? !!cfg.bodyweight : isBodyweightEq(cfg?.id)
  if (bw || isAssisted(cfg)) return null
  const unit = unitOf(S)
  const ex = exOf(cfg?.id)
  if (ex?.eq === 'dumbbell') {
    const factor = dbLoadFor(S, cfg) === 'total' && bellsIn(cfg) === 2 ? 2 : 1
    return unit === 'lb' ? lbRules(cfg?.inc > 0 ? cfg.inc : defaultIncrement(cfg?.id, 'lb'), factor) : kgRules(factor)
  }
  if (ex?.eq === 'cable') {
    const step = cfg?.inc > 0 ? cfg.inc : defaultIncrement(cfg?.id, unit)
    return unit === 'lb' ? lbRules(step, 1, 'standard-cable') : halfKgRules(step)
  }
  return null
}

/** Whether a typed weight is already on this exercise's allowed loads (zero means "not set"). */
export function allowedLoad (rules, value) {
  if (!rules || value == null || value === '') return true
  const n = Number(value)
  return !Number.isFinite(n) || n === 0 || Math.abs(rules.snap(n) - n) < 0.000001
}
