import { afterEach, describe, expect, it, vi } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { confirmedWrite, auditFile, _resetConfirmations } from '../src/write-actions.js'

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'opengym-ai-write-'))

afterEach(() => {
  vi.unstubAllEnvs()
  _resetConfirmations()
})

describe('MCP preview → confirmation → apply', () => {
  it('needs a confirmation for an apply and binds it to the payload', async () => {
    vi.stubEnv('OPENGYM_DATA', tmp())
    let writes = 0
    const run = vi.fn(async p => p.dry_run ? { dry_run: true, revision: 4, would_save: { name: p.name } } : (writes++, { saved: true, revision: 5 }))
    const preview = await confirmedWrite('update_routine', { routine_id: 'r1', name: 'Push', preview: true }, run)
    expect(preview.preview).toBe(true)
    expect(preview.confirmation).toMatch(/^wct_/)
    expect(writes).toBe(0)

    const no = await confirmedWrite('update_routine', { routine_id: 'r1', name: 'Push' }, run)
    expect(no.needs_confirmation).toBe(true)
    expect(writes).toBe(0)

    const wrong = await confirmedWrite('update_routine', { routine_id: 'r1', name: 'Pull', confirmation: preview.confirmation }, run)
    expect(wrong.needs_confirmation).toBe(true)
    expect(writes).toBe(0)

    const applied = await confirmedWrite('update_routine', { routine_id: 'r1', name: 'Push', confirmation: preview.confirmation }, run)
    expect(applied.saved).toBe(true)
    expect(writes).toBe(1)

    const replay = await confirmedWrite('update_routine', { routine_id: 'r1', name: 'Push', confirmation: preview.confirmation }, run)
    expect(replay.needs_confirmation).toBe(true)
    expect(writes).toBe(1)
  })

  it('leaves a refusal unapplied, and writes an audit line without note text', async () => {
    const dir = tmp()
    vi.stubEnv('OPENGYM_DATA', dir)
    const run = async p => p.dry_run ? { dry_run: true, revision: 1, would_save: {} } : { saved: false, problems: [{ field: 'x', problem: 'no' }] }
    const p = await confirmedWrite('set_note', { target: { kind: 'workout', id: 'w1' }, text: 'private', preview: true }, run)
    await confirmedWrite('set_note', { target: { kind: 'workout', id: 'w1' }, text: 'private', confirmation: p.confirmation }, run)
    const file = auditFile()
    expect(file.endsWith('audit-profile.jsonl') || file.endsWith('audit.jsonl') || file.includes('audit-')).toBe(true)
    const lines = fs.readFileSync(file, 'utf8').trim().split('\n')
    expect(lines).toHaveLength(1)
    expect(lines[0]).not.toContain('private')
    expect(JSON.parse(lines[0])).toMatchObject({ op: 'set_note', result: 'refused' })
  })

  it('keeps the write id in a measurement preview and accepts the expected binding fields on apply', async () => {
    let writes = 0
    const run = vi.fn(async p => p.dry_run
      ? { dry_run: true, revision: 4, write_id: 'w-seen', would_save: { days: [{ d: '2026-01-01' }] } }
      : (writes++, { saved: true, revision: 5 }))
    const params = { days: [{ date: '2026-01-01', values: { waist: 80 } }] }
    const preview = await confirmedWrite('log_measurements', { ...params, preview: true }, run)
    expect(preview.confirmation).toMatch(/^wct_/)
    expect(preview.write_id).toBe('w-seen')
    expect(writes).toBe(0)
    const applied = await confirmedWrite('log_measurements', { ...params, expected_revision: 4, expected_write_id: 'w-seen', confirmation: preview.confirmation }, run)
    expect(applied.saved).toBe(true)
    expect(writes).toBe(1)
  })
})
