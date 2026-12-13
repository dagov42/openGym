import { describe, expect, it } from 'vitest'
import { setupDoctor, rpCovers, nextStep } from './setup-doctor.js'

const base = (over = {}) => ({
  url: 'https://gym.example.com',
  health: { ok: true, writable: true, users: 2 },
  config: { origin: 'https://gym.example.com', rp_id: 'example.com', signed_in: true },
  capabilities: { secureContext: true, passkey: true, cookieEnabled: true, push: true },
  serverTime: 1000,
  now: 1000,
  ...over,
})

describe('Setup Doctor', () => {
  it('passes a correct https origin/RP_ID/passkey setup', () => {
    const r = setupDoctor(base())
    expect(r.ok).toBe(true)
    expect(r.checks.map(c => c.id)).toEqual(['https', 'health', 'config', 'origin', 'rp_id', 'passkey', 'cookie', 'push', 'clock'])
    expect(r.checks.every(c => c.status === 'ok')).toBe(true)
  })

  it('puts the page origin before the passkey RP ID', () => {
    const r = setupDoctor(base({ url: 'https://gym.other.com', config: { origin: 'https://gym.other.com', rp_id: 'example.com' } }))
    expect(r.ok).toBe(false)
    expect(r.checks.find(c => c.id === 'rp_id').status).toBe('fail')
    expect(nextStep(r)).toBe('rp_id')
  })

  it('says https is required away from localhost, and localhost is allowed', () => {
    expect(setupDoctor(base({ url: 'http://gym.example.com' })).checks.find(c => c.id === 'https').status).toBe('fail')
    expect(setupDoctor(base({ url: 'http://localhost:8080' })).checks.find(c => c.id === 'https').status).toBe('ok')
  })

  it('reports a failing health check, clock skew and a missing WebAuthn', () => {
    const r = setupDoctor(base({ health: { ok: false }, serverTime: 0, now: 10 * 60000, capabilities: { passkey: false, secureContext: true } }))
    expect(r.checks.find(c => c.id === 'health').status).toBe('fail')
    expect(r.checks.find(c => c.id === 'clock').status).toBe('fail')
    expect(r.checks.find(c => c.id === 'passkey').status).toBe('fail')
    expect(r.report).toContain('FAIL health')
  })

  it('accepts subdomains and rejects a parent that does not cover the host', () => {
    expect(rpCovers('gym.example.com', 'example.com')).toBe(true)
    expect(rpCovers('example.com', 'gym.example.com')).toBe(false)
    expect(rpCovers('localhost', 'localhost')).toBe(true)
  })
})
