// "All sets" on the share sheet: one long picture with every finished set, for a friend or a
// coach. This file decides what the picture lists; lib/share-card.js lays it out and paints it.
// Sets read through the app's own setLabel (history.js), so they match the workout detail sheet.
import { setLabel, sessionSections } from './history.js'
import { EXIDX } from './exercises.js'
import { hasCompletedWork, isWarmupRow, isSideSet } from './workout-model.js'
import { viewEntry } from './ex-unit.js'
import { capWords } from './format.js'
import { t, exerciseNameClass } from './i18n-core.js'

export const fullExerciseCount = groups => groups.reduce((n, g) => n + g.exercises.length, 0)

const holdSide = s => ((s.side === 'L' || s.side === 'R') && Number(s.sec) > 0 && !(Number(s.r) > 0) && !isSideSet(s) ? s.side : '')

function exerciseOf(w, stored, opts) {
  const { nameOf, state = null, speedUnit, warmups = false, recordsOf = null } = opts
  const entry = state ? viewEntry(state, stored) : stored
  const recs = recordsOf ? recordsOf(stored) : []
  const sets = []
  let work = 0
  ;(entry.sets || []).forEach((s, i) => {
    if (!s || !hasCompletedWork(s)) return
    const warm = isWarmupRow(s)
    if (warm && !warmups) return
    let n = null
    if (!warm) {
      work++
      n = s.side === 'L' || s.side === 'R' ? Math.ceil(work / 2) : work
    }
    const side = holdSide(s)
    const text = (side ? t(side) + ' ' : '') + setLabel(entry.id, s, entry.target, speedUnit)
    sets.push({ n, text, warmup: warm, pr: !warm && (recs[i]?.length ?? 0) > 0 })
  })
  if (!sets.some(s => !s.warmup)) return null
  const name = nameOf(entry)
  return { id: entry.id, name: exerciseNameClass(EXIDX[entry.id]) ? capWords(name) : name, pr: (w.prs || []).includes(entry.id), sets }
}

/** Every exercise of a finished workout with its finished sets, in the order and superset groups
 *  of the detail sheet. */
export function fullWorkoutSets(w, opts) {
  const entries = w?.entries || []
  const groups = []
  for (const section of sessionSections(entries)) {
    for (const unit of section.units) {
      const exercises = unit.map(i => entries[i]).filter(Boolean).map(e => exerciseOf(w, e, opts)).filter(Boolean)
      if (exercises.length) groups.push({ superset: exercises.length > 1, exercises })
    }
  }
  return groups
}
