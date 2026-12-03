import { describe, expect, it } from 'vitest'
import { headersToText, parseHeadersText, coachDeviceSettings } from './coach-device.js'

describe('Coach extra headers', () => {
  it('round-trips Name: value lines', () => {
    const text = headersToText({ 'x-opencode-session': 'sess-1', 'X-Title': 'demo' })
    expect(text).toBe('x-opencode-session: sess-1\nX-Title: demo')
    expect(parseHeadersText(text)).toEqual({ headers: { 'x-opencode-session': 'sess-1', 'X-Title': 'demo' } })
    expect(parseHeadersText('')).toEqual({ headers: null })
  })

  it('refuses a line that is not a header', () => {
    expect(parseHeadersText('no colon here')).toHaveProperty('error')
    expect(parseHeadersText('X-Title: ')).toHaveProperty('error')
  })

  it('keeps headers in the settings the setup screen reads', () => {
    expect(coachDeviceSettings({ mode: 'byok', provider: 'compatible', baseUrl: 'https://gw.test/v1', headers: { 'x-title': 'demo' } }))
      .toMatchObject({ headers: { 'x-title': 'demo' } })
  })
})
