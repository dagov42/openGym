// @vitest-environment happy-dom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { DataHealthSheet } from './DataHealth.jsx'
import { useStore } from '../store/useStore.js'

globalThis.IS_REACT_ACT_ENVIRONMENT = true
let host, root
beforeEach(() => {
  useStore.setState({ S: { workouts: [{ id: 'w1', d: '2026-11-01', entries: [] }], routines: [], customEx: [], bodyweight: [], measurements: [], week: { 1: ['ghost'] } } })
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host)
  act(() => root.render(<DataHealthSheet close={() => {}} />))
})
afterEach(() => { act(() => root.unmount()); host.remove() })

describe('the Data Health sheet', () => {
  it('lists counts and findings without repair actions', () => {
    expect(host.textContent).toContain('Check data')
    expect(host.textContent).toContain('References to missing routines')
    expect(host.textContent).toContain('ghost')
    expect([...host.querySelectorAll('button')].some(b => b.textContent.trim() === 'Copy report')).toBe(true)
  })
})
