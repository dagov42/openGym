// Active energy is stored in kcal. kJ exists only at the edge of the UI, so formatting a value
// never changes the canonical number and the Health protocol keeps receiving kcal.
import { fmtNum, unitText } from './format.js'

export const KJ_PER_KCAL = 4.184

/** The energy unit shown for this profile; older profiles default to kcal. */
export const energyUnitOf = S => (S?.energyUnit === 'kJ' ? 'kJ' : 'kcal')

/** A kcal snapshot in the unit the profile shows, rounded only at the point of display. */
export function energyValue(kcal, S, unit = energyUnitOf(S)) {
  const n = Number(kcal)
  if (kcal == null || !Number.isFinite(n) || n < 0) return null
  return unit === 'kJ' ? Math.round(n * KJ_PER_KCAL) : Math.round(n)
}

/** An energy line with a unit that follows the profile and an optional estimate marker. */
export function formatEnergy(kcal, S, { approx = true, unit = energyUnitOf(S) } = {}) {
  const v = energyValue(kcal, S, unit)
  if (v == null) return ''
  return (approx ? '≈\u00a0' : '') + fmtNum(v) + '\u00a0' + unitText(unit)
}
