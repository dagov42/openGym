// The plan's own week, before it is trained: how many sets each main muscle is planned for, which
// days are heavy back to back, whether any rest day is left, and which routines are not in the
// week at all. The completed side already lives in lib/muscle-targets.js; this looks at the plan.
import { loadOfRoutine } from './muscles.js'
import { TARGET_MUSCLES, targetOf, roundSets, statusOf } from './muscle-targets.js'
import { weekStartOf, weekKey, weekOrder, todayISO } from './format.js'

export const HEAVY_SESSION_SETS = 12

const addDays = (iso, n) => {
  const d = new Date(iso + 'T12:00:00')
  d.setDate(d.getDate() + n)
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}
const dayOf = iso => new Date(iso + 'T12:00:00').getDay()
const asIds = v => [].concat(v == null || v === 'rest' ? [] : v).filter(x => typeof x === 'string' && x !== 'rest')

/** The routines planned on a date: a dayPlan pin wins over the weekday table. */
function plannedIds(S, date) {
  const pin = S?.dayPlan?.[date]
  if (pin !== undefined) return asIds(pin)
  return asIds(S?.week?.[dayOf(date)])
}

/**
 * The week beginning at the profile's week start, as seven days:
 * [{ date, dow, routines, sets, heavy, muscles }].
 */
export function plannedWeek(S, today = todayISO()) {
  const ws = weekStartOf(S)
  const start = weekKey(today, ws)
  const byId = new Map((S?.routines || []).map(r => [r.id, r]))
  return weekOrder(ws).map((dow, i) => {
    const date = addDays(start, i)
    const ids = plannedIds(S, date)
    const routines = ids.map(id => byId.get(id)).filter(Boolean)
    const sets = routines.reduce((n, r) => n + (r.ex || []).reduce((m, e) => m + (Number(e.sets) || 0), 0), 0)
    return {
      date, dow, routineIds: routines.map(r => r.id), routines,
      sets, heavy: sets >= HEAVY_SESSION_SETS,
      load: loadOfRoutine({ ex: routines.flatMap(r => r.ex || []) }),
    }
  })
}

/** The week's planned sets per main muscle against the profile's ranges. */
export function plannedMuscleBalance(S, today = todayISO()) {
  const days = plannedWeek(S, today)
  const total = {}
  for (const day of days) for (const [m, v] of Object.entries(day.load || {})) total[m] = (total[m] || 0) + v
  return TARGET_MUSCLES.map(slug => {
    const [lo, hi] = targetOf(S, slug)
    const sets = roundSets(total[slug] || 0)
    return { slug, sets, lo, hi, status: statusOf(sets, [lo, hi]) }
  })
}

/**
 * The plan's warnings: `heavy` when two consecutive planned days are >= HEAVY_SESSION_SETS,
 * `no-rest` when all seven days have a session, `unplanned` routine ids absent from the week and
 * `empty` when there is no routine at all.
 */
export function weeklyPlanWarnings(S, today = todayISO()) {
  const days = plannedWeek(S, today)
  const warnings = []
  for (let i = 1; i < days.length; i++) {
    if (days[i - 1].heavy && days[i].heavy) warnings.push({ kind: 'heavy', days: [days[i - 1].date, days[i].date] })
  }
  if (days.every(d => d.routineIds.length)) warnings.push({ kind: 'no-rest' })
  const loopIds = [ ...(S?.rotation?.sequence || []), ...(S?.queue?.ids || []) ].filter(id => typeof id === 'string' && id !== 'rest')
  const weekIds = new Set([...days.flatMap(d => d.routineIds), ...loopIds])
  const unplanned = (S?.routines || []).filter(r => r?.id && !weekIds.has(r.id)).map(r => ({ id: r.id, name: r.name || r.id }))
  if (unplanned.length) warnings.push({ kind: 'unplanned', routines: unplanned })
  if (!(S?.routines || []).length) warnings.push({ kind: 'empty' })
  return warnings
}

export function weeklyPlanBalance(S, today = todayISO()) {
  return {
    days: plannedWeek(S, today),
    muscles: plannedMuscleBalance(S, today),
    warnings: weeklyPlanWarnings(S, today),
  }
}
