// @vitest-environment happy-dom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { SessionTargetSheet } from './SessionTargetSheet.jsx'
import { DEF, useStore } from '../store/useStore.js'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

const routine = {
  id: 'push', name: 'Push',
  ex: [
    { id: '0025', sets: 2, reps: 8, weight: 60 },
    { id: '0032', sets: 3, reps: 10, weight: 20 },
  ],
}

let root, host
const button = label => [...host.querySelectorAll('button')].find(b => b.textContent.trim() === label)

beforeEach(() => {
  const S = JSON.parse(JSON.stringify(DEF))
  S.routines = [JSON.parse(JSON.stringify(routine))]
  S.sessionTargets = {}
  S.unit = 'kg'
  S.active = null
  useStore.setState({ S, user: null })
  host = document.createElement('div')
  document.body.appendChild(host)
  root = createRoot(host)
})
afterEach(() => {
  act(() => root.unmount())
  host.remove()
})

describe('session target sheet', () => {
  it('creates one target for the opened routine and its default rows', async () => {
    act(() => root.render(<SessionTargetSheet routineId="push" close={() => {}} />))
    await act(async () => button('Save target').click())
    const targets = useStore.getState().S.sessionTargets
    const [target] = Object.values(targets)
    expect(target.rid).toBe('push')
    expect(target.unit).toBe('kg')
    expect(target.ex).toHaveLength(2)
    expect(target.ex[0].rows).toHaveLength(2)
    expect(target.ex[0].rows[0]).toMatchObject({ w: 60, r: 8 })
  })

  it('refuses a target with every exercise removed', async () => {
    act(() => root.render(<SessionTargetSheet routineId="push" close={() => {}} />))
    for (const b of [...host.querySelectorAll('button')].filter(x => x.textContent.trim() === 'Remove')) {
      await act(async () => b.click())
    }
    expect(button('Save target').disabled).toBe(true)
    expect(host.textContent).toContain('No exercise selected.')
  })
})
