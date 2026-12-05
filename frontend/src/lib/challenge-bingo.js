// The bonus 3×3 bingo under the monthly challenges (stage 2). Every cell is derived from the same
// month facts as the quests, so it adds no stored field and never changes the bronze/silver/gold
// medal. It is only offered once two quests of the month are already done.
import { challengesOn, factsFor, storedMonth } from './challenges.js'

export const BINGO_CELLS = [
  { id: 'week3', title: 'Three in a week', done: F => F.maxWeekWorkouts >= 3 },
  { id: 'cardio', title: 'One cardio', done: F => F.cardioSessions >= 1 },
  { id: 'new', title: 'New move', done: F => F.newEx >= 1 },
  { id: 'weigh', title: 'Log weight', done: F => F.weighDays >= 1 },
  { id: 'pr', title: 'New PR', done: F => F.prs >= 1 },
  { id: 'morning', title: 'Morning start', done: F => F.morningWorkouts >= 1 },
  { id: 'weekend', title: 'Weekend set', done: F => F.weekendWorkouts >= 1 },
  { id: 'sets10', title: 'Ten sets', done: F => F.workSets >= 10 },
  { id: 'variety5', title: 'Five moves', done: F => F.variety >= 5 },
]
const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
]

/** Whether the bonus is unlocked: challenges on and two distinct quests done this month. */
export const bingoOn = (S, key) => challengesOn(S) && (storedMonth(S, key)?.done.length || 0) >= 2

/** The nine cells, how many lines are full, and the spark level (0 none, 1 one, 2 two+, 3 full). */
export function bingoProgress(S, key) {
  const F = factsFor(S, [key])[key] || {}
  const cells = BINGO_CELLS.map(c => ({ id: c.id, title: c.title, done: !!c.done(F) }))
  const lines = LINES.filter(line => line.every(i => cells[i].done)).length
  const full = cells.every(c => c.done)
  return { cells, lines, full, sparks: full ? 3 : lines >= 2 ? 2 : lines ? 1 : 0 }
}
