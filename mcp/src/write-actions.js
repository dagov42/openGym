/* Preview → confirmation → apply for MCP writes, and the local AI audit.
 *
 * A preview is not an authorization: the user sees the diff, then the tool is called again with
 * the short-lived id it returned. The id is bound to the operation, target, payload hash,
 * revision, profile and live-session fingerprint by frontend/src/lib/ai-write.js. A stale,
 * reused or mismatched id refuses before a handler runs.
 *
 * The audit is append-only JSONL, keyed by profile, and stores hashes and a short summary only:
 * never a note's text, a prompt, a token, or a secret.
 */
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import {
  confirmationBinding, bindingHash, confirmationValid, confirmationMatches, previewEnvelope,
} from '../../frontend/src/lib/ai-write.js'
import { currentProfile, localUid } from './state.js'

const CONFIRMATIONS = new Map()
const TTL_MS = 5 * 60 * 1000
const AUDIT_MAX_BYTES = 1024 * 1024

export const _resetConfirmations = () => CONFIRMATIONS.clear()

const profileOf = () => {
  try { return currentProfile()?.user?.id || localUid() || '' } catch { return '' }
}

const cleanParams = params => {
  const p = { ...(params || {}) }
  delete p.preview
  delete p.confirmation
  delete p.dry_run
  delete p.confirm
  delete p.expected_revision
  delete p.expected_write_id
  return p
}

const targetOf = (op, params) => {
  if (op === 'log_workout') return params?.name || 'workout'
  if (op === 'set_note') return params?.target?.id || params?.target?.date || ''
  if (op === 'update_equipment') return params?.profile_id || 'equipment'
  if (op === 'log_measurements') return (params?.days || []).map(d => d?.date).filter(Boolean).join(',') || 'measurements'
  return params?.routine_id || params?.workout_id || ''
}

/**
 * One write tool's preview/apply wrapper. `run(params)` is the existing handler; it must accept
 * dry_run and return `revision` when it previews. A preview gets a confirmation; an apply needs
 * one and consumes it once, before the handler can write.
 */
export async function confirmedWrite(op, params, run, { source = 'mcp', tool = op } = {}) {
  const preview = params?.preview === true || params?.dry_run === true
  const profile = profileOf()
  const target = targetOf(op, params)
  const active = params?.active_fingerprint || null
  const clean = cleanParams(params)
  const runParams = { ...(params || {}) }
  delete runParams.preview
  delete runParams.confirmation

  if (preview) {
    const result = await run({ ...runParams, dry_run: true })
    if (result?.saved || result?.logged) return result
    const revision = Number.isInteger(result?.revision) ? result.revision : null
    const binding = confirmationBinding({ op, target, payload: clean, revision, profile, active, source })
    const id = 'wct_' + crypto.randomBytes(18).toString('base64url')
    CONFIRMATIONS.set(id, { ...binding, id })
    return { ...previewEnvelope({
      op, target, before: result?.before ?? result?.would_save?.before ?? result?.would_save ?? null,
      after: result?.after ?? result?.would_save?.after ?? result?.would_save ?? result?.would_log ?? null,
      warnings: result?.warnings || [], revision, confirmation: id, active,
    }), ...(result?.write_id ? { write_id: result.write_id } : {}), ...(result?.problems ? { problems: result.problems } : {}), ...(result?.message ? { message: result.message } : {}) }
  }

  const id = typeof params?.confirmation === 'string' ? params.confirmation : ''
  const stored = id ? CONFIRMATIONS.get(id) : null
  if (!stored) return { saved: false, needs_confirmation: true, message: 'Call with preview: true (or dry_run: true), show the user the diff, then repeat the call with the returned confirmation id. Nothing was saved.' }
  if (!confirmationValid(stored)) { CONFIRMATIONS.delete(id); return { saved: false, needs_confirmation: true, message: 'The confirmation expired or was used already. Preview the change again; nothing was saved.' } }
  const wanted = confirmationBinding({ op, target, payload: clean, revision: stored.revision, profile, active, source })
  if (!confirmationMatches(stored, wanted)) {
    return { saved: false, needs_confirmation: true, message: 'The confirmation belongs to a different change, target, revision or profile. Nothing was saved.' }
  }
  CONFIRMATIONS.delete(id)          // single use, even when the handler then refuses
  const result = await run(runParams)
  auditWrite({ tool, op, target, source, profile, revision: result?.revision ?? stored.revision, result: result?.saved === true ? 'saved' : result?.conflict ? 'conflict' : result?.problems ? 'refused' : 'done', before: stored.payloadHash, after: bindingHash({ ...stored, id: undefined }) })
  return result
}

/** The JSONL audit file for this profile, or null when no data directory was configured. */
export function auditFile() {
  const explicit = (process.env.OPENGYM_AUDIT || '').trim()
  if (explicit) return explicit
  const data = (process.env.OPENGYM_DATA || '').trim()
  if (!data) return null
  const uid = profileOf().replace(/[^a-zA-Z0-9_-]/g, '') || 'profile'
  return path.join(data, `audit-${uid}.jsonl`)
}

export function auditWrite(entry) {
  const file = auditFile()
  const line = JSON.stringify({
    at: Date.now(), source: entry.source || 'mcp', tool: entry.tool || entry.op,
    op: entry.op, target: entry.target || null, profile: entry.profile || null,
    revision: entry.revision ?? null, result: entry.result || 'done',
    before: entry.before || null, after: entry.after || null, summary: String(entry.summary || '').slice(0, 200),
  }) + '\n'
  if (!file) { console.error('[opengym-mcp] audit: ' + line.trim()); return false }
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true })
    if (fs.existsSync(file) && fs.statSync(file).size > AUDIT_MAX_BYTES) fs.renameSync(file, file + '.1')
    fs.appendFileSync(file, line)
    return true
  } catch (e) {
    // The data write has already succeeded: report the audit warning, never roll it back.
    console.error('[opengym-mcp] audit write failed: ' + (e.code || e.name))
    return false
  }
}
