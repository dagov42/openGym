// @vitest-environment happy-dom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import CalibrationSheet, { calibrationSheet } from './CalibrationSheet.jsx'
import { useStore } from '../store/useStore.js'

globalThis.IS_REACT_ACT_ENVIRONMENT = true
const ex = { id: '1046', n: 'Cable row', eq: 'cable' }
let host, root, closed
beforeEach(() => {
  useStore.setState({ S: { unit: 'kg', stackWeights: { '1046': { unit: 'kg', weights: [20, 30, 40], _ts: 1 } } } })
  host = document.createElement('div'); document.body.appendChild(host)
  root = createRoot(host); closed = 0
  act(() => root.render(<CalibrationSheet ex={ex} close={() => { closed++ }} />))
})
afterEach(() => { act(() => root.unmount()); host.remove() })
const button = text => [...host.querySelectorAll('button')].find(b => b.textContent.trim() === text)

describe('the calibration sheet', () => {
  it('saves a ratio and offset without touching the stack labels', () => {
    act(() => button('2:1').click())
    act(() => button('Save calibration').click())
    expect(useStore.getState().S.stackWeights['1046']).toMatchObject({
      weights: [20, 30, 40], cal: { ratio: 2, offset: 0, basis: 'stack' },
    })
    expect(closed).toBe(1)
  })

  it('previews the effective load and clears a calibration', () => {
    expect(host.textContent).toContain('Effective preview')
    act(() => button('2:1').click())
    expect(host.textContent).toContain('20 kg → 10 kg')
    act(() => button('Save calibration').click())
    act(() => button('Clear calibration').click())
    expect(useStore.getState().S.stackWeights['1046'].cal).toBeUndefined()
  })

  it('opens as a sheet through the exported helper', () => {
    expect(typeof calibrationSheet).toBe('function')
  })
})
