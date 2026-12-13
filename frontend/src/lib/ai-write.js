// The shared write-action contract for the Coach and MCP: one operation shape, one preview
// envelope, one way to bind a confirmation to exactly what the user saw.
//
// This file is pure and framework-free. The app uses it to validate a proposal and show a diff;
// the MCP server uses the same hashes to refuse a confirmation that belongs to another payload,
// target, revision or profile. It never writes anything itself.
//
// Boundary: a confirmation is not an authorization. It proves "this is the preview the user
// agreed to"; the caller still checks token scope, revision and validation.

export const AI_WRITE_TTL_MS = 5 * 60 * 1000

export const AI_WRITE_OPS = [
  'create_routine', 'update_routine', 'delete_routine', 'log_workout',
  'update_workout', 'set_note', 'update_equipment',
]

// The owning token category, and whether the operation removes or rewrites existing data. A
// create is not destructive; a delete always is; a metadata note is not if it only adds text.
export const AI_WRITE_META = {
  create_routine: { category: 'plans', destructive: false },
  update_routine: { category: 'plans', destructive: true },
  delete_routine: { category: 'plans', destructive: true },
  log_workout: { category: 'workouts', destructive: false },
  update_workout: { category: 'workouts', destructive: false },
  set_note: { category: null, destructive: false },
  update_equipment: { category: 'plans', destructive: true },
}

/** Canonical JSON: sorted object keys, so a payload hashes the same on every device. */
export function canonicalJson(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) return '[' + value.map(canonicalJson).join(',') + ']'
  return '{' + Object.keys(value).sort().map(k => JSON.stringify(k) + ':' + canonicalJson(value[k])).join(',') + '}'
}

/** A stable short hash (two FNV-1a rounds), enough for binding and audit fingerprints. */
export function stableHash(value) {
  const text = typeof value === 'string' ? value : canonicalJson(value)
  let a = 0x811c9dc5
  let b = 0x9e3779b9
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i)
    a ^= c
    a = Math.imul(a, 0x01000193) >>> 0
    b = Math.imul(b ^ c, 0x85ebca6b) >>> 0
  }
  return a.toString(16).padStart(8, '0') + b.toString(16).padStart(8, '0')
}

export const payloadHash = payload => stableHash({ payload: payload ?? null })

/**
 * What a confirmation binds. `target` and `revision` are the user's view; `active` is the
 * session fingerprint when the operation touches a live workout.
 */
export function confirmationBinding({ op, target, payload, revision, profile, source = 'mcp', active = null, now = Date.now() }) {
  return {
    op: String(op || ''),
    target: target == null ? '' : String(target),
    payloadHash: payloadHash(payload),
    revision: Number.isInteger(revision) ? revision : null,
    profile: profile == null ? '' : String(profile),
    source: source === 'coach' ? 'coach' : 'mcp',
    active: active == null ? null : String(active),
    expires: now + AI_WRITE_TTL_MS,
  }
}

export const bindingHash = binding => stableHash(binding)

export function confirmationValid(binding, now = Date.now()) {
  return !!binding && Number.isFinite(binding.expires) && binding.expires > now
}

/**
 * Compare the binding a confirmation was issued for with the one being applied. A mismatch is a
 * refusal, not a retry: the user approved different data.
 */
export function confirmationMatches(issued, wanted) {
  if (!issued || !wanted) return false
  return issued.op === wanted.op
    && issued.target === wanted.target
    && issued.payloadHash === wanted.payloadHash
    && issued.revision === wanted.revision
    && issued.profile === wanted.profile
    && issued.source === wanted.source
    && (issued.active ?? null) === (wanted.active ?? null)
}

/**
 * A session fingerprint for a change to one active-workout occurrence. It names the session, its
 * entry, its exercise and the target, plus the number of rows and how many are logged. A tick, a
 * swap or a row removal moves it; an unrelated exercise or a rest does not.
 */
export function activeFingerprint(active, entryIndex) {
  if (!active || !Number.isInteger(entryIndex)) return null
  const entry = active.entries?.[entryIndex]
  if (!entry) return null
  const sets = Array.isArray(entry.sets) ? entry.sets : []
  return stableHash({
    activeId: active.id ?? null,
    entryIndex,
    entryId: entry.id ?? null,
    rid: entry.rid ?? null,
    slotAt: entry.slotAt ?? null,
    target: entry.target ?? null,
    rows: sets.length,
    logged: sets.filter(s => s?.done === true).length,
  })
}

/** A field-level diff, in the order the caller gave the fields. */
export function diffFields(before, after, fields) {
  const out = { before: {}, after: {} }
  for (const key of fields || []) {
    if (canonicalJson(before?.[key]) === canonicalJson(after?.[key])) continue
    out.before[key] = before?.[key] ?? null
    out.after[key] = after?.[key] ?? null
  }
  return out
}

export function noteText(value, max = 500) {
  if (typeof value !== 'string') return ''
  return value.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max)
}

/** The labels a preview shows. `warnings` are mandatory when data is lost or surprising. */
export function previewEnvelope({ op, target, before, after, warnings = [], revision = null, confirmation = null, active = null }) {
  return {
    preview: true,
    operation: op,
    target: target == null ? null : String(target),
    before,
    after,
    warnings,
    ...(revision == null ? {} : { revision }),
    ...(active == null ? {} : { active }),
    ...(confirmation ? { confirmation } : {}),
  }
}

/** Whether `scopes` grant the operation. A category-less note uses its target's category. */
export function scopeAllows(op, scopes, targetKind = null) {
  const meta = AI_WRITE_META[op]
  if (!meta) return false
  const category = op === 'set_note'
    ? (targetKind === 'workout' ? 'workouts' : targetKind === 'day' ? 'notes' : 'plans')
    : meta.category
  if (!category) return false
  return scopes?.[category] === 'apply'
}
