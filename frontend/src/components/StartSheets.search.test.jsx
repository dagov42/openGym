// @vitest-environment happy-dom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEF, useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { bindUI } from './ui.jsx'

const started = vi.hoisted(() => [])
vi.mock('../sheets.jsx', () => ({ startFlow: (ids, opts) => started.push(opts?.lead ? { ids, lead: opts.lead.ex.map(x => x.id) } : ids), menuSheet: vi.fn() }))
import { startPickerSheet } from './StartSheets.jsx'

bindUI(useUI)
globalThis.IS_REACT_ACT_ENVIRONMENT = true
let host, root
beforeEach(() => {
  started.length = 0
  const S = structuredClone(DEF)
  S.routines = [
    { id: 'push', name: 'Push', emoji: null, ex: [{ id: '0025', sets: 3, reps: 8, w: 60 }] },
    { id: 'pull', name: 'Pull', emoji: null, ex: [{ id: '0027', sets: 3, reps: 10 }] },
    { id: 'mob', name: 'Morning mobility', emoji: null, ex: [{ id: '1162', sets: 2, reps: 12 }] },
  ]
  S.week = {}; S.weighIn = false
  useStore.setState({ S, user: { id: 1, name: 'x' } })
  useUI.setState({ sheets: [], toastMsg: '' })
  host = document.createElement('div'); document.body.append(host); root = createRoot(host)
})
afterEach(() => { act(() => root.unmount()); host.remove() })
const renderTop = () => { const sh = useUI.getState().sheets.at(-1); act(() => root.render(sh.render(() => useUI.getState().closeSheet(sh.id)))) }
const titles = sel => [...host.querySelectorAll(sel + ' .lrow-t')].map(e => e.textContent)
const type = value => act(() => {
  const input = host.querySelector('input[data-search]')
  Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set.call(input, value)
  input.dispatchEvent(new Event('input', { bubbles: true }))
})

describe('search routines in the Start picker (#2108)', () => {
  it('shows only matching routines and starts the chosen one', () => {
    startPickerSheet(); renderTop()
    expect(titles('.start-search')).toEqual([])
    type('mob')
    expect(titles('.start-search')).toEqual(['Morning mobility'])
    expect(host.querySelector('.start-today')).toBeNull()
    act(() => [...host.querySelectorAll('.start-search .lrow')].find(r => r.textContent.includes('Morning mobility')).click())
    expect(started).toEqual([['mob']])
  })

  it('shows a no-match message and returns to the normal picker when cleared', () => {
    startPickerSheet(); renderTop()
    type('nothing here')
    expect(titles('.start-search')).toEqual([])
    expect(host.textContent).toContain('No match')
    type('')
    expect(titles('.start-search')).toEqual([])
    expect(titles('.menu-list')).toContain('Morning mobility')
  })
})
