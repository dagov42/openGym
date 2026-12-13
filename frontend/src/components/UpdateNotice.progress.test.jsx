// @vitest-environment happy-dom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DownloadProgress } from './UpdateNotice.jsx'

vi.mock('../lib/i18n.js', () => ({ t: (s, ...a) => a.reduce((out, v, i) => out.replace(`{${i}}`, v), s) }))
globalThis.IS_REACT_ACT_ENVIRONMENT = true
let host, root, update
beforeEach(() => {
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host)
  act(() => root.render(<DownloadProgress ref={fn => { update = fn }} onHide={() => {}} />))
})
afterEach(() => { act(() => root.unmount()); host.remove() })

describe('the update progress line', () => {
  it('never falls back from a percentage to MB when the total is briefly unknown', () => {
    act(() => update(50, 100))
    expect(host.textContent).toContain('50 %')
    act(() => update(10, 0))
    expect(host.textContent).toContain('50 %')
    expect(host.textContent).not.toContain(' MB')
  })

  it('keeps the percentage monotonic when a resumed transfer reports fewer bytes', () => {
    act(() => update(80, 100))
    act(() => update(20, 100))
    expect(host.textContent).toContain('80 %')
    expect(host.textContent).not.toContain('20 %')
  })

  it('caps at 99 until completion, so 100 is not a rounded sample', () => {
    act(() => update(100, 100))
    expect(host.textContent).toContain('99 %')
    expect(host.textContent).not.toContain('100 %')
  })

  it('shows MB only before any total is known', () => {
    act(() => update(2_500_000, 0))
    expect(host.textContent).toContain('2.5 MB')
    act(() => update(2_500_000, 10_000_000))
    expect(host.textContent).toContain('25 %')
  })
})
