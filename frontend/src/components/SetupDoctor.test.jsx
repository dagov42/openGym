// @vitest-environment happy-dom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SetupDoctorSheet } from './SetupDoctor.jsx'

vi.mock('../lib/api.js', () => ({ api: vi.fn(async path => path === '/api/health'
  ? { ok: true, writable: true, users: 2, time: Date.now() }
  : { origin: location.origin, rp_id: location.hostname, signed_in: true }) }))
globalThis.IS_REACT_ACT_ENVIRONMENT = true
let host, root
const mount = async () => {
  host = document.createElement('div'); document.body.appendChild(host)
  root = createRoot(host)
  await act(async () => { root.render(<SetupDoctorSheet close={() => {}} />); await new Promise(r => setTimeout(r, 0)) })
}
beforeEach(mount)
afterEach(() => { act(() => root.unmount()); host.remove() })

describe('the Setup Doctor sheet', () => {
  it('shows the checks and a copyable report', async () => {
    expect(host.textContent).toContain('Check server setup')
    expect(host.textContent).toContain('Health check')
    expect(host.textContent).toContain('Passkey RP_ID')
    expect([...host.querySelectorAll('button')].some(b => b.textContent.trim() === 'Copy report')).toBe(true)
  })
})
