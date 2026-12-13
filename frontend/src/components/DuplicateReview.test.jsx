// @vitest-environment happy-dom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import DuplicateReview from './DuplicateReview.jsx'
import { useStore } from '../store/useStore.js'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

const set = (w, r) => ({ w, r, done: true })
const workout = (id, start, extra = {}) => ({ id, d: '2026-11-02', start, end: start + 3600000, name: 'Push', routineIds: ['r1'], entries: [{ id: '0025', sets: [set(80, 5)] }], ...extra })
const base = S => ({ ...useStore.getState().S, workouts: S })

let host, root, closed
const mount = () => {
  host = document.createElement('div'); document.body.appendChild(host)
  root = createRoot(host)
  closed = false
  act(() => root.render(<DuplicateReview close={() => { closed = true }} />))
}
const button = label => [...host.querySelectorAll('button')].find(b => b.textContent.trim() === label)

beforeEach(() => {
  useStore.setState({ S: base([workout('w1', 1000), workout('w2', 2000)]) })
})
afterEach(() => {
  act(() => root.unmount())
  host.remove()
})

describe('the duplicate review', () => {
  it('merges into one workout', () => {
    mount()
    expect(host.textContent).toContain('Possible duplicates')
    act(() => button('Merge').click())
    expect(useStore.getState().S.workouts.map(w => w.id)).toEqual(['w1'])
    expect(button('Merge')).toBeUndefined()
  })

  it('keeps both and only dismisses the review for this session', () => {
    mount()
    act(() => button('Keep both').click())
    expect(useStore.getState().S.workouts).toHaveLength(2)
    expect(host.textContent).toContain('No probable duplicates.')
    expect(button('Done')).toBeTruthy()
  })

  it('asks once before deleting the duplicate, then keeps the earliest', () => {
    mount()
    act(() => button('Delete copy').click())
    expect(useStore.getState().S.workouts).toHaveLength(2)
    act(() => button('Confirm delete').click())
    expect(useStore.getState().S.workouts.map(w => w.id)).toEqual(['w1'])
  })
})
