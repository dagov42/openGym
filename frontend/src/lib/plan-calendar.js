// A one-shot calendar file of the plan (#2141): the fixed weekday plan repeats every week, a
// rotation repeats every N days (rest slots included), and a workout's start time and length
// come from the last matching sessions when there are any, otherwise it is an all-day event.
// This is an export only: the calendar app owns the events it creates, and editing them never
// changes the plan. The always-current subscription lives in api/integrations/calendar.js.
import { exLine } from './history.js'
import { sessionLength } from './session-length.js'
import { scheduleModeOf, sequenceOf, REST } from './rotation.js'
import { queueOf } from './queue.js'
import { exOr } from './exercises.js'
import { exerciseNameFor } from './i18n.js'
import { viewTarget, exUnitOf } from './ex-unit.js'
import { speedUnitOf } from './speed.js'
import { routineNoteOf } from './routine-note.js'
import { todayISO } from './format.js'

const pad = n => String(n).padStart(2, '0')
const isoOfDate = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return isoOfDate(d) }
const dayOf = iso => new Date(iso + 'T12:00:00').getDay()
const keyOf = ids => [...new Set((ids || []).map(String))].sort().join('|')
const idsOf = w => [].concat(w?.routineIds ?? (w?.routineId ? [w.routineId] : [])).map(String).filter(Boolean)
const median = list => {
  const a = [...list].sort((x, y) => x - y)
  if (!a.length) return null
  const mid = Math.floor(a.length / 2)
  return a.length % 2 ? a[mid] : (a[mid - 1] + a[mid]) / 2
}

// The last matching sessions: start time, whether a real duration was recorded, and a usable
// length for the event. A start time is only offered when history has one.
function timingFor(S, ids) {
  const want = keyOf(ids)
  const samples = (S.workouts || [])
    .filter(w => keyOf(idsOf(w)) === want)
    .map(w => {
      const start = Number(w.start) || 0, end = Number(w.end) || 0
      const ms = end > start ? end - start : 0
      return { start, ms, day: String(w.d || ''), d: start ? new Date(start) : null }
    })
    .filter(w => w.start > 0 && w.d)
    .sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : b.start - a.start))
    .slice(0, 5)
  const real = samples.map(w => w.ms).filter(ms => ms >= 5 * 60000 && ms <= 4 * 3600000)
  const estimated = sessionLength(S, ids)?.minutes ?? 60
  const durationMin = Math.max(5, Math.round(real.length ? real.reduce((a, b) => a + b, 0) / real.length / 60000 : estimated))
  const starts = samples.map(w => w.d.getHours() * 60 + w.d.getMinutes())
  const startMin = starts.length ? Math.round(median(starts) / 5) * 5 % 1440 : null
  return { durationMin, startMin }
}

/**
 * The plan as calendar events. Each is `{ uid, title, description, date, rrule, startMin,
 * durationMin }`; `startMin == null` means an all-day event. Pure; useful in tests.
 */
export function planCalendarEvents(S, { today = todayISO() } = {}) {
  const routines = new Map((S?.routines || []).map(r => [String(r.id), r]))
  const events = []
  const add = ({ uid, ids, date, rrule }) => {
    const rs = ids.map(id => routines.get(id)).filter(Boolean)
    if (!rs.length) return
    const title = rs.map(r => String(r.name || '').trim() || 'Workout').join(' + ')
    const description = rs.map(r => {
      const lines = [String(r.name || '').trim() || 'Workout']
      const note = routineNoteOf(r)
      if (note) lines.push(note)
      for (const e of r.ex || []) lines.push(`${exerciseNameFor(exOr(e.id))}: ${exLine(viewTarget(S, e.id, e), exUnitOf(S, e.id), speedUnitOf(S))}`)
      return lines.join('\n')
    }).join('\n\n')
    const { durationMin, startMin } = timingFor(S, ids)
    events.push({ uid, title, description, date, rrule, startMin, durationMin })
  }

  if (scheduleModeOf(S) === 'rotation') {
    const q = queueOf(S)
    const saved = S.rotation || {}
    const managed = !!q && !!saved.id && q.rotationId === saved.id
    let seq = managed || !q ? sequenceOf(S) : q.ids.slice()
    if (!seq.length && q) seq = q.ids.slice()
    if (!seq.length) seq = (saved.sequence || []).slice()
    const anchor = (managed || q ? q?.startsOn : null) || today
    const n = seq.length
    let at = managed || !q ? Number(saved.at) : 0
    if (!Number.isInteger(at) || at < 0 || at >= n || seq[at] === REST) at = 0
    if (n) for (let i = 0; i < n; i++) {
      const id = seq[i]
      if (id === REST || !routines.has(String(id))) continue
      const offset = ((i - at) % n + n) % n
      add({ uid: `plan-rotation-${i}-${String(id).slice(0, 60)}@opengym`, ids: [String(id)], date: addDays(anchor, offset), rrule: `FREQ=DAILY;INTERVAL=${n}` })
    }
    return events
  }

  const todayDow = dayOf(today)
  for (let d = 0; d < 7; d++) {
    const ids = [...new Set([].concat(S.week?.[d] || []).map(String))].filter(id => routines.has(id))
    if (!ids.length) continue
    add({
      uid: `plan-week-${d}-${keyOf(ids).slice(0, 90)}@opengym`,
      ids,
      date: addDays(today, ((d - todayDow + 7) % 7)),
      rrule: 'FREQ=WEEKLY',
    })
  }
  return events
}

/** RFC 5545 text: backslashes, punctuation and line breaks escaped; controls dropped. */
export const icsText = v => String(v ?? '')
  .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '')
  .replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')

const bytes = ch => {
  try { return new TextEncoder().encode(ch).length } catch { return ch.length }
}
/** A content line folded at 75 octets, continuation lines starting with one space. */
export function foldIcs(line) {
  const out = []
  let cur = '', n = 0
  for (const ch of line) {
    const b = bytes(ch)
    if (n + b > (out.length ? 74 : 75)) { out.push(cur); cur = ''; n = 0 }
    cur += ch; n += b
  }
  out.push(cur)
  return out.join('\r\n ')
}

const dateValue = iso => iso.replace(/-/g, '')
const stamp = ms => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
const localStamp = ms => { const d = new Date(ms); return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00` }
const localMillis = (iso, minutes) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d, Math.floor(minutes / 60), minutes % 60, 0, 0).getTime() }

/** The whole plan as an iCalendar file. `now` only stamps the event; the dates start at `today`. */
export function planCalendarIcs(S, { today = todayISO(), now = Date.now() } = {}) {
  const events = planCalendarEvents(S, { today })
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//openGym//Plan calendar//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'X-WR-CALNAME:openGym', 'X-PUBLISHED-TTL:PT1H',
  ]
  for (const e of events) {
    lines.push('BEGIN:VEVENT', 'UID:' + icsText(e.uid), 'DTSTAMP:' + stamp(now))
    if (e.startMin == null) {
      lines.push('DTSTART;VALUE=DATE:' + dateValue(e.date), 'DTEND;VALUE=DATE:' + dateValue(addDays(e.date, 1)))
    } else {
      const start = localMillis(e.date, e.startMin)
      lines.push('DTSTART:' + localStamp(start), 'DTEND:' + localStamp(start + e.durationMin * 60000))
    }
    lines.push('RRULE:' + e.rrule, 'SUMMARY:' + icsText(e.title), 'DESCRIPTION:' + icsText(e.description),
      'CATEGORIES:openGym,Plan', 'TRANSP:TRANSPARENT', 'END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  return lines.map(foldIcs).join('\r\n') + '\r\n'
}
