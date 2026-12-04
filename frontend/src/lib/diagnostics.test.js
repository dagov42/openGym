import { describe, expect, it } from 'vitest'
import { diagnosticsText } from './diagnostics.js'

const S = {
  workouts: [{ name: 'Secret Push', note: 'private' }, { name: 'Legs' }],
  routines: [{ name: 'Push' }], customEx: [{ n: 'Mine' }], bodyweight: [{ w: 80 }],
  measurements: [{ waist: 80 }], activities: [{ title: 'Run' }], programmes: { P: {} },
  modules: { coach: false },
}

describe('diagnostics text', () => {
  it('reports counts and settings without the log itself', () => {
    const text = diagnosticsText(S, { version: '1.4.11', platform: 'android', channel: 'sideload', lang: 'ru', theme: 'dark', ua: 'openGym/1.4.11' })
    expect(text).toContain('version: 1.4.11')
    expect(text).toContain('platform: android')
    expect(text).toContain('channel: sideload')
    expect(text).toContain('workouts: 2')
    expect(text).toContain('routines: 1')
    expect(text).toContain('last sync error: none')
    expect(text).not.toContain('Secret Push')
    expect(text).not.toContain('private')
  })

  it('names the last sync error and leaves no blank field lines', () => {
    const text = diagnosticsText(S, { sync: { offline: true, lastError: { status: 500, code: 'http' } }, lang: 'en' })
    expect(text).toContain('sync: offline')
    expect(text).toContain('last sync error: 500 http')
    expect(text.split('\n').every(line => !/:\s*$/.test(line))).toBe(true)
  })
})
