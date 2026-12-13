// @vitest-environment happy-dom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import BackupPreview from './BackupPreview.jsx'

globalThis.IS_REACT_ACT_ENVIRONMENT = true
const read = {
  state: { _ts: 2000, workouts: [{ id: 'w1', d: '2026-11-01', entries: [] }], routines: [], customEx: [], bodyweight: [], measurements: [] },
  files: [{ hash: 'a', entry: { size: 100 } }], zip: true, dropped: 1,
}
let host, root, continued, closed
const mount = () => {
  host = document.createElement('div'); document.body.appendChild(host)
  root = createRoot(host)
  continued = 0; closed = 0
  act(() => root.render(<BackupPreview read={read} current={{ _ts: 1000, workouts: [] }} close={() => closed++} onContinue={() => continued++} />))
}
const button = label => [...host.querySelectorAll('button')].find(b => b.textContent.trim() === label)
beforeEach(mount)
afterEach(() => { act(() => root.unmount()); host.remove() })

describe('the backup preview', () => {
  it('shows what is inside and how many broken rows will be skipped', () => {
    expect(host.textContent).toContain('Import backup?')
    expect(host.textContent).toContain('Workouts')
    expect(host.textContent).toContain('Broken rows will be skipped')
    expect(button('Continue')).toBeTruthy()
  })
  it('only continues or cancels on the buttons', () => {
    act(() => button('Continue').click())
    expect(continued).toBe(1)
    act(() => button('Cancel').click())
    expect(closed).toBe(1)
  })
})
