// Workouts left this week (#753, thanks @unabomberlive): "2 of 4 left this week" on Home and in
// the widget snapshot, so the week's plan reads as a countdown and not only as a tally.
//
//  - Fixed week (and a planner's coach week): the streak card's own fraction (queue.js
//    weekTally), planned minus completed planned days, with a floor for scheduled training
//    still to do.
//  - Rotation: a loop runs by order, not by weekday, so it has no week of its own. With a target
//    set (Settings → Plan & schedule → Workouts per week, S.weekTarget, 1 to 7) it is that target
//    minus this calendar week's workouts; with none, nothing is said (the loop's own progress row
//    already shows where it stands).
//
//  - Extra workouts can reach the planned count before the last scheduled day. Keep at least
//    the number of still-open days in a fixed week from today onwards (#2205), up to the planned
//    weekday count, or one for today's open session in an active coach week (QA2 1.4.5): its
//    floating next session has no fixed weekday. Open = not named by a workout logged that day.
//    Overrides can move a day's training but don't redefine the streak card's planned count.
//
// Nothing is stored here; null means "nothing to say" (no plan, or no target).
import { weekTally, queueOf, pinState } from './queue.js'
import { dayPick, setDayPick } from './day-pick.js'
import { scheduleModeOf } from './rotation.js'
import { isoOf, weekKey, weekStartOf, todayISO } from './format.js'
import { effectiveRoutineIds } from './history.js'
import { pausedWeekKeys } from './plan-pause.js'

export const WEEK_TARGET_MAX = 7

/** The rotation's weekly target, 1 to 7, or null when none is set. */
export function weekTargetOf(S) {
  const n = Math.round(Number(S?.weekTarget))
  return n >= 1 && n <= WEEK_TARGET_MAX ? n : null
}

/** `{ left, of, done }` for the week `today` is in, or null when there is no plan to count down. */
export function workoutsLeft(S, today = todayISO()) {
  if (!S) return null
  const st = { ...S, routines: S.routines || [], workouts: S.workouts || [], week: S.week || {} }
  // A pause touches this week: do not count down a week nobody intended to train. The next week
  // starts normally.
  if (pausedWeekKeys(st, weekStartOf(st), today).has(weekKey(today, weekStartOf(st)))) return null
  const q = queueOf(st)
  const managed = !!q && !!st.rotation && q.rotationId === st.rotation.id
  if (scheduleModeOf(st) === 'rotation' && (managed || !q)) {
    const of = weekTargetOf(st)
    if (!of) return null
    const ws = weekStartOf(st)
    const wk = weekKey(today, ws)
    const done = st.workouts.filter(w => w && weekKey(w.d, ws) === wk).length
    return { left: Math.max(0, of - done), of, done }
  }
  let tally
  // A coach queue that has not started yet is not part of this fixed week (#2241): resolve any
  // fulfilled future pins out of a copy first, so neither the tally nor the open-day count
  // mistakes them for an ordinary day override. The saved plan is never edited.
  const waiting = !!q && today < q.startsOn
  const fixed = waiting ? withoutFulfilledPins(st, today) : st
  try { tally = weekTally(fixed, today) } catch { return null }
  if (!(tally?.planned > 0)) return null
  const open = q && !waiting
    ? Number(dayOpen(st, today, today))
    : openWeekDays(fixed, today)
  const left = Math.max(0, tally.planned - tally.done, Math.min(tally.planned, open))
  return { left, of: tally.planned, done: tally.done }
}

// A copy of the state with the queue's already-fulfilled pins taken out of the dated overrides.
// `pinState` still resolves them against the real queue and the original plan.
function withoutFulfilledPins(S, today) {
  const fixed = { ...S, queue: null, scheduleMode: 'week', dayPlan: { ...S.dayPlan }, dayPlanIds: { ...S.dayPlanIds } }
  for (const iso of Object.keys(S.dayPlan || {})) {
    const picked = dayPick(S, iso)
    const remaining = picked.filter(id => pinState(S, id, today, iso) !== 'done')
    if (remaining.length !== picked.length) setDayPick(fixed, iso, remaining)
  }
  return fixed
}

// Count scheduled days only through this week's end, not the next week's plan.
function openWeekDays(S, today) {
  const ws = weekStartOf(S)
  const week = weekKey(today, ws)
  const date = new Date(today + 'T12:00:00')
  let count = 0
  for (let i = 0; i < 7 && weekKey(isoOf(date), ws) === week; i++, date.setDate(date.getDate() + 1)) {
    const iso = isoOf(date)
    if (dayOpen(S, iso, today)) count++
  }
  return count
}

// Whether a day's planned routines are not all covered by workouts logged that day. A coach week's
// session is never covered by another workout (the queue only names one it does not count as done yet).
function dayOpen(S, date, today) {
  let ids
  try { ids = effectiveRoutineIds({ dayPlan: {}, ...S }, date, today) } catch { return false }
  if (!ids.length) return false
  const queueIds = queueOf(S)?.ids || []
  const logged = S.workouts.filter(w => w && w.d === date)
  const covered = id => !queueIds.includes(id) && logged.some(w => (Array.isArray(w.routineIds) ? w.routineIds : [w.routineId]).includes(id))
  return !ids.every(covered)
}
