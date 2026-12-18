// Energy chart data: one point per workout, never a weekly aggregate. Only stored snapshots count;
// a missing value is a gap, not a zero. Values in kJ are display-only conversions of energy.kcal.
import { cleanEnergySnapshot } from './active-energy.js'
import { energyValue } from './energy.js'
import { fmtNum } from './format.js'
import { t } from './i18n-core.js'
import { workoutAt } from './history.js'

/** { points, total, withEnergy, delta, last, previous } for the selected range. */
export function energySeries(workouts, unit = 'kcal', rangeStart = null) {
  const all = (workouts || [])
    .filter(w => w && Number.isFinite(workoutAt(w)))
    .filter(w => rangeStart == null || workoutAt(w) >= rangeStart)
  const points = all.map(w => {
    const energy = cleanEnergySnapshot(w.energy)
    if (!energy) return null
    const t0 = workoutAt(w)
    if (!Number.isFinite(t0)) return null
    const source = energy.source === 'estimate' ? t('Estimate') : energy.source
    return {
      t: t0, y: energyValue(energy.kcal, null, unit), d: w.d,
      note: [w.name, source, energy.bodyKg != null ? fmtNum(energy.bodyKg) + ' kg' : null].filter(Boolean).join(' · '),
      workoutId: w.id, kcal: energy.kcal, source: energy.source, bodyKg: energy.bodyKg ?? null,
      weightSource: energy.weightSource || null,
    }
  }).filter(Boolean).sort((a, b) => a.t - b.t)
  const last = points.at(-1) || null
  const previous = points.length > 1 ? points.at(-2) : null
  return {
    points, total: all.length, withEnergy: points.length,
    last, previous, delta: last && previous ? last.y - previous.y : null,
  }
}
