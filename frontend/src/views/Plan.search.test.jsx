// @vitest-environment happy-dom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useStore } from '../store/useStore.js'
import Plan from './Plan.jsx'

vi.mock('react-router-dom', () => ({ useNavigate: () => vi.fn() }))
vi.mock('../sheets.jsx', () => ({
  dayAssignSheet: vi.fn(), starterPlanSheet: vi.fn(), confirmSheet: vi.fn(), menuSheet: vi.fn(),
  planHasRoutines: () => true, exportPlanFile: vi.fn(), exportPlanCalendar: vi.fn(), printWholePlan: vi.fn(), importPlanFile: vi.fn(),
}))

const routine = (id, name, folder) => ({ id, name, emoji: null, ex: [{ id: '0025' }], ...(folder ? { folder } : {}) })
let host, root
beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  localStorage.clear()
  localStorage.setItem('gym_plan_view', 'routines')
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host)
  useStore.setState(s => ({ S: { ...s.S, routines: [
    routine('a', 'Push A', 'Block 2'), routine('b', 'Mobility'), routine('c', 'Old legs', 'Archive'), routine('d', 'Pull A', 'Block 2'),
  ], week: {}, dayPlan: {} }, user: null }))
})
afterEach(() => { act(() => root.unmount()); host.remove() })
const mount = () => act(() => root.render(<Plan />))
const names = () => [...host.querySelectorAll('.plan-routines .plan-routine .tt')].map(e => e.textContent)
const type = value => act(() => {
  const input = host.querySelector('input[data-search]')
  Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set.call(input, value)
  input.dispatchEvent(new Event('input', { bubbles: true }))
})

describe('search routines in Plan (#2108)', () => {
  it('filters by name and finds a routine inside a folded folder', () => {
    mount()
    expect(names()).toEqual(['Mobility', 'Push A', 'Pull A'])
    type('push')
    expect(names()).toEqual(['Push A'])
    type('legs')
    expect(names()).toEqual(['Old legs'])
    type('mob')
    expect(names()).toEqual(['Mobility'])
  })

  it('says when nothing matches and restores the normal folder view when cleared', () => {
    mount()
    type('does not exist')
    expect(names()).toEqual([])
    expect(host.querySelector('.plan-search-empty').textContent).toBe('No match')
    type('')
    expect(names()).toEqual(['Mobility', 'Push A', 'Pull A'])
    expect(host.querySelector('.plan-search-empty')).toBeNull()
  })
})
