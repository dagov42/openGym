// Machine calibration: a user-entered pulley ratio and offset per gym and exercise, on the
// existing per-exercise stack entry (`S.stackWeights[exId].cal`), so the gym inventory already
// makes it per gym and backup/sync carry it. Nothing here infers a ratio: no `cal` means the raw
// stack, exactly as before. The logged set stays the pin label; only the display and a workout
// snapshot use the conversion.
import { canHaveStack } from './dumbbells.js'

export const CAL_VERSION = 1
export const CAL_BASES = ['stack', 'effective']
// Ratio presets the editor offers; any positive finite ratio is accepted by the model.
export const CAL_RATIOS = [1, 2, 4]
export const CAL_OFFSET_MAX = 1000
export const CAL_RATIO_MAX = 20
export const CAL_NOTE_MAX = 80

const finite = n => Number.isFinite(Number(n))
const round2 = n => Math.round((Number(n) || 0) * 100) / 100

/** Whether this exercise can carry a calibration: a stack machine, never assisted or cardio. */
export const canCalibrate = exOrId => canHaveStack(exOrId)

/**
 * A stored `cal` as a clean object, or null when absent/invalid. A 1:1, zero-offset stack entry
 * is the raw behaviour, so it reads as no calibration (the UI does not write such noise).
 */
export function cleanCal(cal) {
  if (!cal || typeof cal !== 'object' || Array.isArray(cal)) return null
  const ratio = finite(cal.ratio) ? Number(cal.ratio) : 1
  const offset = finite(cal.offset) ? Number(cal.offset) : 0
  const basis = CAL_BASES.includes(cal.basis) ? cal.basis : 'stack'
  if (!(ratio > 0) || ratio > CAL_RATIO_MAX || Math.abs(offset) > CAL_OFFSET_MAX) return null
  if (ratio === 1 && offset === 0 && basis === 'stack') return null
  const note = String(cal.note || '').trim().slice(0, CAL_NOTE_MAX)
  return { ratio, offset, basis, ...(note ? { note } : {}) }
}

/** The calibration on the active gym's stack for `exId`, or null. */
export function calOf(S, exId) {
  if (!canCalibrate(exId)) return null
  const entry = S?.stackWeights?.[exId]
  return entry && typeof entry === 'object' ? cleanCal(entry.cal) : null
}

/**
 * S.stackWeights with the exercise's calibration set, stamped. The stack's unit and labels stay;
 * a null/Default cal clears the field without dropping the stack. Mutates nothing.
 */
export function withCal(S, exId, cal, now = Date.now()) {
  const entry = S?.stackWeights?.[exId] && typeof S.stackWeights[exId] === 'object' ? S.stackWeights[exId] : {}
  const clean = cleanCal(cal)
  const next = { ...entry, _ts: now }
  if (clean) next.cal = clean
  else delete next.cal
  return { ...(S?.stackWeights && typeof S.stackWeights === 'object' ? S.stackWeights : {}), [exId]: next }
}

/** The effective load of a pin label: `(stack + offset) / ratio`, or the stack itself for basis effective. */
export function effectiveLoad(stack, cal) {
  const c = cleanCal(cal)
  if (!c) return Number(stack) || 0
  if (c.basis === 'effective') return Number(stack) || 0
  return round2((Number(stack) + c.offset) / c.ratio)
}

/** A calibration fingerprint: equal ratios/offsets/bases mean the numbers are comparable. */
export const calFingerprint = cal => {
  const c = cleanCal(cal)
  return c ? `${c.ratio}|${c.offset}|${c.basis}|${CAL_VERSION}` : 'raw|0|raw|' + CAL_VERSION
}

/** A comparable-basis key, training place and brand included only when they are known. */
export const basisKey = ({ gymId = '', exId = '', brand = '', cal = null } = {}) =>
  [gymId, exId, brand, calFingerprint(cal)].join('|')

/** The snapshot written on a workout entry, or null when the exercise is raw. */
export function loadCalSnapshot(cal, unit) {
  const c = cleanCal(cal)
  return c ? { ratio: c.ratio, offset: c.offset, basis: c.basis, unit: unit === 'lb' ? 'lb' : 'kg', version: CAL_VERSION } : null
}

/** The snapshot for `exId` at the active gym (the session-start path). */
export const loadCalFor = (S, exId) => loadCalSnapshot(calOf(S, exId), S?.unit)

/** Whether an entry's historical snapshot differs from the machine's current calibration. */
export function calChangedSince(entry, current) {
  const was = loadCalSnapshot(entry?.loadCal, entry?.loadCal?.unit)
  const now = cleanCal(current)
  if (!was && !now) return false
  return calFingerprint(was) !== calFingerprint(now)
}

/** A compact "2:1 · 30 kg effective" description, or null. `unit` is the stack's unit. */
export function calLine(cal, stack, unit) {
  const c = cleanCal(cal)
  if (!c) return null
  const eff = effectiveLoad(stack, c)
  return `${c.ratio}:1 · ${round2(eff)} ${unit} effective`
}

/** The compact effective line for a saved entry's raw top set, using its own snapshot. */
export function entryCalLine(entry, unit) {
  const cal = loadCalSnapshot(entry?.loadCal, entry?.loadCal?.unit)
  if (!cal) return null
  const stack = Number(entry?.topW) || Math.max(0, ...((entry?.sets || []).map(s => Number(s?.w) || 0)))
  return calLine(cal, stack, cal.unit || unit)
}

/** The label for the ratio, e.g. 2:1. */
export const ratioLabel = ratio => `${round2(ratio)}:1`
