// openNutrition stays on the device: only a bounded day block is built here, after the explicit
// Coach food switch. The URL, token/hint, fasting window and meal notes never enter the block.
import { shareOf } from '../../../api/coach/core/categories.js'
import { cleanNutrition } from '../../../api/coach/core/energy.js'
import { isoOf } from './format.js'

export async function nutritionForCoach(st, { from, to, now = Date.now() } = {}) {
  if (!shareOf(st).nutrition) return null
  try {
    const n = await import('./sister-nutrition.js')
    const link = n.loadLink()
    if (!link) return null
    const end = to || isoOf(new Date(now))
    const endAt = new Date(end + 'T12:00:00').getTime()
    const start = from || isoOf(new Date(endAt - 27 * 86400000))
    try { await n.refresh({ from: start, to: end, now }) } catch { /* keep the cached block and its status */ }
    const l = n.loadLink() || link
    const days = n.daysIn(l, start, end).map(d => ({
      date: d.date, kcal: d.kcal, protein: d.protein, carbs: d.carbs, fat: d.fat, partial: d.partial === true,
      ...(d.target && typeof d.target === 'object' ? { target: d.target } : {}),
    }))
    return cleanNutrition({
      source: 'opennutrition', asOf: l.at || null, stale: !(l.at > now - n.FRESH_MS),
      ...(l.error ? { error: l.error } : {}), days,
    }, { from: start, to: end })
  } catch { return null }
}
