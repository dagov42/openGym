/* The focused content writes: set_note, update_workout, update_equipment.
 *
 * They use the same revision and save path as the plan tools (routine-tools.js writePlan), so a
 * stale edit is refused rather than retried. A note never creates a routine or a workout; a
 * completed workout's sets and PRs are never touched; equipment changes cannot touch identity,
 * body or health data. Media is deliberately absent.
 */
import { z } from 'zod'
import { writePlan } from './routine-tools.js'
import { ALL_EQUIPMENT } from '../../frontend/src/lib/equipment.js'
import { noteText } from '../../frontend/src/lib/ai-write.js'

const fail = (code, message) => Object.assign(new Error(message), { code })
const NOTE_MAX = 500
const NAME_MAX = 80
const EQUIP_MAX = 100
const DATE = /^\d{4}-\d{2}-\d{2}$/
const localISO = () => {
  const d = new Date()
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}
const clean = (v, max) => noteText(v, max)

const targetSchema = z.object({
  kind: z.enum(['routine', 'exercise', 'workout', 'day']).describe('What the note belongs to. Day notes are not writable in v1.'),
  id: z.string().min(1).max(120).optional().describe('Routine/workout id, or the exercise id for an exercise target.'),
  routine_id: z.string().min(1).max(120).optional().describe('For an exercise target: its routine.'),
  entry_index: z.number().int().min(0).optional().describe('For an exercise target with repeated exercises: the slot in that routine.'),
  date: z.string().regex(DATE).optional().describe('For a workout target when the id is not known: that day.'),
})

function targetOf(S, t) {
  if (t.kind === 'routine') {
    const r = (S.routines || []).find(x => x?.id === t.id)
    if (!r) throw fail('ENOTARGET', 'no routine with that id; list_routines has them')
    return { kind: 'routine', routine: r }
  }
  if (t.kind === 'exercise') {
    const r = (S.routines || []).find(x => x?.id === t.routine_id)
    if (!r) throw fail('ENOTARGET', 'no routine with that routine_id')
    const list = Array.isArray(r.ex) ? r.ex : []
    let at = Number.isInteger(t.entry_index) ? t.entry_index : -1
    if (at < 0 && t.id) at = list.findIndex(e => e?.id === t.id)
    if (at < 0 || at >= list.length) throw fail('ENOTARGET', 'no exercise slot at that entry_index (or id) in that routine')
    if (t.id && list[at].id !== t.id) throw fail('ENOTARGET', 'that entry_index holds a different exercise')
    return { kind: 'exercise', routine: r, at, entry: list[at] }
  }
  if (t.kind === 'workout') {
    const list = Array.isArray(S.workouts) ? S.workouts : []
    const w = list.find(x => x?.id === t.id) || (t.date ? list.find(x => x?.d === t.date) : null)
    if (!w) throw fail('ENOTARGET', 'no workout with that id or date')
    return { kind: 'workout', workout: w }
  }
  throw fail('ENOTARGET', 'day notes are not writable in v1; use a workout or routine note')
}

const currentNote = hit => hit.kind === 'routine' ? hit.routine.note || '' : hit.kind === 'exercise' ? hit.entry.note || '' : hit.workout.note || ''
const setNote = (hit, text) => {
  const value = text || undefined
  if (hit.kind === 'routine') { if (value) hit.routine.note = value; else delete hit.routine.note }
  else if (hit.kind === 'exercise') { if (value) hit.entry.note = value; else delete hit.entry.note }
  else { if (value) hit.workout.note = value; else delete hit.workout.note }
}

export const setNoteTool = {
  name: 'set_note',
  description: 'Write or clear one bounded note on a routine, an exercise slot or a workout. The target must already exist; a note never creates anything. Preview first, show the diff, then apply with the confirmation id. Day notes are not available in v1.',
  schema: {
    target: targetSchema,
    text: z.string().max(NOTE_MAX).describe('The note. An empty string clears it. No media, and no secrets.'),
    expected_revision: z.number().int().min(0).optional(),
    preview: z.boolean().optional(),
    confirmation: z.string().optional(),
  },
  handler: async (p, { env = process.env, fetchImpl } = {}) => {
    if (!p?.target) return { saved: false, problems: [{ field: 'target', problem: 'target is required' }] }
    return writePlan({
      env, fetchImpl, exact: p.expected_revision ?? null,
      change: S => {
        const hit = targetOf(S, p.target)
        const before = currentNote(hit)
        const after = clean(p.text, NOTE_MAX)
        if (before === after) return { problems: [{ field: 'text', problem: 'the note already says that; nothing to write' }] }
        setNote(hit, after)
        return { what: `note on ${p.target.kind} ${p.target.id || p.target.routine_id || ''}`, before, after, warnings: [] }
      },
      view: (S, out) => ({ target: p.target, before: out.before, after: out.after, warnings: out.warnings || [] }),
    })
  },
}

export const updateWorkoutTool = {
  name: 'update_workout',
  description: 'Change only the name, date or note of an existing workout. Sets, PRs and records are immutable here; there is no delete in v1. Preview first and apply with the confirmation id.',
  schema: {
    workout_id: z.string().min(1),
    name: z.string().min(1).max(NAME_MAX).optional(),
    date: z.string().regex(DATE).optional().describe('YYYY-MM-DD. Not in the future.'),
    note: z.string().max(NOTE_MAX).optional(),
    expected_revision: z.number().int().min(0).optional(),
    preview: z.boolean().optional(),
    confirmation: z.string().optional(),
  },
  handler: async (p, { env = process.env, fetchImpl } = {}) => {
    if (p.name == null && p.date == null && p.note == null) {
      return { problems: [{ field: 'workout', problem: 'nothing to change: pass name, date or note' }] }
    }
    if (p.date && p.date > localISO()) return { problems: [{ field: 'date', problem: 'a workout cannot be dated in the future' }] }
    return writePlan({
      env, fetchImpl, exact: p.expected_revision ?? null,
      change: S => {
        const w = (S.workouts || []).find(x => x?.id === p.workout_id)
        if (!w) return { problems: [{ field: 'workout_id', problem: 'no workout with this id; get_workout has them' }] }
        const before = { name: w.name || '', date: w.d || '', note: w.note || '' }
        if (p.name != null) w.name = clean(p.name, NAME_MAX)
        if (p.date != null) w.d = p.date
        if (p.note != null) { const n = clean(p.note, NOTE_MAX); if (n) w.note = n; else delete w.note }
        const after = { name: w.name || '', date: w.d || '', note: w.note || '' }
        return { what: `workout ${w.id} metadata`, before, after, warnings: before.date !== after.date ? ['The date change can move this workout to another week.'] : [] }
      },
      view: (S, out) => ({ workout_id: p.workout_id, before: out.before, after: out.after, warnings: out.warnings || [] }),
    })
  },
}

export const updateEquipmentTool = {
  name: 'update_equipment',
  description: 'Change the active equipment profile\'s name or available equipment. The preview lists how many planned slots may become unavailable; a shrinking list needs an exact expected_revision and a confirmation. Identity, body and health data are outside this tool.',
  schema: {
    profile_id: z.string().min(1).max(120).optional().describe('Equipment profile id; defaults to the active profile.'),
    name: z.string().min(1).max(NAME_MAX).optional(),
    equipment: z.array(z.string().min(1).max(60)).min(1).max(EQUIP_MAX).optional().describe('The complete available-equipment list.'),
    expected_revision: z.number().int().min(0).optional(),
    preview: z.boolean().optional(),
    confirmation: z.string().optional(),
  },
  handler: async (p, { env = process.env, fetchImpl } = {}) => {
    if (p.name == null && p.equipment == null) return { problems: [{ field: 'equipment', problem: 'nothing to change: pass name or equipment' }] }
    const known = new Set(ALL_EQUIPMENT)
    if (p.equipment && p.equipment.some(x => !known.has(x))) {
      return { problems: [{ field: 'equipment', problem: 'an unknown equipment name; use a value the app lists' }] }
    }
    return writePlan({
      env, fetchImpl, exact: p.expected_revision ?? null,
      change: S => {
        const list = S.equipProfiles || []
        const profile = list.find(x => x?.id === (p.profile_id || S.activeEquipId))
        if (!profile) return { problems: [{ field: 'profile_id', problem: 'no such equipment profile; add one in Settings first' }] }
        const before = { name: profile.name || '', equipment: [...(profile.equipment || [])].sort() }
        const after = {
          name: p.name != null ? clean(p.name, NAME_MAX) : before.name,
          equipment: p.equipment != null ? [...new Set(p.equipment)].sort() : before.equipment,
        }
        const removed = before.equipment.filter(x => !after.equipment.includes(x))
        if (removed.length && !Number.isInteger(p.expected_revision)) {
          return { problems: [{ field: 'expected_revision', problem: 'shrinking equipment needs the exact expected_revision the user saw' }] }
        }
        const planned = (S.routines || []).flatMap(r => Array.isArray(r.ex) ? r.ex : []).length
        profile.name = after.name
        profile.equipment = after.equipment
        return { what: `equipment profile ${profile.id}`, before, after, warnings: removed.length ? [`${removed.length} equipment value(s) removed; ${planned} planned exercise slots may need a different setup.`] : [] }
      },
      view: (S, out) => ({ profile_id: p.profile_id || S.activeEquipId, before: out.before, after: out.after, warnings: out.warnings || [] }),
    })
  },
}

export const CONTENT_TOOLS = [setNoteTool, updateWorkoutTool, updateEquipmentTool]
