// What is inside a backup, before it replaces anything. Pure: readBackupFile has already validated
// the file and dropped rows no screen can use, so this only counts and compares. The UI shows the
// result, and the existing conflict/confirm flow stays the one that writes.
import { workoutDay } from './history.js'

const list = v => (Array.isArray(v) ? v : [])
const counts = S => ({
  workouts: list(S?.workouts).length,
  routines: list(S?.routines).length,
  customEx: list(S?.customEx).length,
  bodyweight: list(S?.bodyweight).length,
  measurements: list(S?.measurements).length,
  activities: list(S?.activities).length,
  extraLogs: Object.keys(S?.extraLogs && typeof S.extraLogs === 'object' ? S.extraLogs : {}).length,
  programmes: Object.keys(S?.programmes && typeof S.programmes === 'object' ? S.programmes : {}).length,
  gymCards: list(S?.gymCards).length,
})
const dayOf = w => (typeof workoutDay === 'function' ? workoutDay(w) : w?.d) || ''
const lastOf = S => {
  const rows = list(S?.workouts).filter(w => w && dayOf(w))
  if (!rows.length) return null
  return rows.reduce((best, w) => (!best || dayOf(w) > dayOf(best) || (dayOf(w) === dayOf(best) && (w.start || 0) > (best.start || 0)) ? w : best), null)
}
const recent = (S, from) => list(S?.workouts).filter(w => w && dayOf(w) >= from).length
const isoAgo = (now, days) => {
  const d = new Date(now - days * 86400000)
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}
const delta = (a, b) => ({ added: Math.max(0, b - a), removed: Math.max(0, a - b) })

/**
 * `read`: readBackupFile's { state, files, zip, dropped }. `current`: the live profile.
 * Returns counts, date range, last workout, media and a comparison; `age` is 'newer', 'older',
 * 'same' or 'unknown' from S._ts.
 */
export function backupPreview(read, current, { now = Date.now(), recentDays = 30 } = {}) {
  const state = read?.state || {}
  const here = current || {}
  const b = counts(state)
  const c = counts(here)
  const rows = list(state.workouts).filter(w => w && dayOf(w))
  const dates = rows.map(dayOf).sort()
  const last = lastOf(state)
  const backupTs = Number.isFinite(Number(state._ts)) ? Number(state._ts) : null
  const currentTs = Number.isFinite(Number(here._ts)) ? Number(here._ts) : null
  const age = backupTs == null || currentTs == null ? 'unknown' : backupTs > currentTs ? 'newer' : backupTs < currentTs ? 'older' : 'same'
  const media = list(read?.files)
  return {
    counts: b,
    current: c,
    diff: {
      workouts: delta(c.workouts, b.workouts),
      routines: delta(c.routines, b.routines),
      bodyweight: delta(c.bodyweight, b.bodyweight),
      measurements: delta(c.measurements, b.measurements),
      customEx: delta(c.customEx, b.customEx),
    },
    first: dates[0] || null,
    last: dates.at(-1) || null,
    lastWorkout: last ? { d: dayOf(last), name: last.name || '' } : null,
    recent: recent(state, isoAgo(now, recentDays)),
    dropped: Math.max(0, Number(read?.dropped) || 0),
    media: { files: media.length, bytes: media.reduce((n, f) => n + (Number(f?.entry?.size) || 0), 0), zip: !!read?.zip },
    age,
    backupTs,
    currentTs,
    replaces: true,
  }
}

/** A short list of changes worth naming, for the preview sheet. */
export function previewChanges(p) {
  const out = []
  if (!p) return out
  for (const [key, label] of [['workouts', 'Workouts'], ['routines', 'Routines'], ['bodyweight', 'Weigh-ins'], ['measurements', 'Measurement check-ins']]) {
    const d = p.diff?.[key]
    if (d?.added) out.push({ key, kind: 'added', n: d.added, label })
    if (d?.removed) out.push({ key, kind: 'removed', n: d.removed, label })
  }
  return out
}
