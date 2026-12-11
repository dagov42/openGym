// @vitest-environment happy-dom
import React, { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createRoot } from 'react-dom/client'
import { DEF, useStore } from './store/useStore.js'
import { useUI } from './store/useUI.js'
import { exercisePicker } from './sheets.jsx'
import ru from './locales/ru.js'
import ruNames from './exercise-names/ru.js'
import { _setLangState } from './lib/i18n-core.js'

const mounted = []

function renderTop() {
  const sheet = useUI.getState().sheets.at(-1)
  const host = document.createElement('div')
  document.body.appendChild(host)
  const root = createRoot(host)
  mounted.push(root)
  act(() => root.render(sheet.render(() => useUI.getState().closeSheet(sheet.id))))
  return host
}

const groups = host => [...host.querySelectorAll('.list .group-row')]
const variants = host => [...host.querySelectorAll('.group-variants .item')]
const type = (host, text) => {
  const input = host.querySelector('.search input')
  act(() => {
    Object.getOwnPropertyDescriptor(input.constructor.prototype, 'value').set.call(input, text)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
}

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  window.history.replaceState({}, '', '/?groups=1')
  useUI.setState({ sheets: [], toastMsg: '' })
  useStore.setState({ S: structuredClone(DEF), user: null })
  document.body.innerHTML = ''
  _setLangState('en', null, null, null)
})

afterEach(() => {
  act(() => { mounted.splice(0).forEach(root => root.unmount()) })
  _setLangState('en', null, null, null)
  window.history.replaceState({}, '', '/')
})

describe('grouped exercise picker', () => {
  it('shows one collapsed row per movement family', () => {
    exercisePicker(vi.fn())
    const host = renderTop()
    expect(groups(host).length).toBeGreaterThan(0)
    expect(variants(host)).toHaveLength(0)
    const first = groups(host)[0]
    expect(Number(first.querySelector('.group-count').textContent)).toBeGreaterThan(1)
    expect(first.querySelector('.item-open').getAttribute('aria-expanded')).toBe('false')
  })

  it('opens a family in place and keeps the exact variant rows for picking', () => {
    const picked = vi.fn()
    exercisePicker(picked)
    const host = renderTop()
    const squat = groups(host).find(r => r.textContent.includes('Squat'))
    act(() => squat.querySelector('.item-open').click())
    expect(squat.querySelector('.item-open').getAttribute('aria-expanded')).toBe('true')
    expect(variants(host).length).toBe(7)
    const add = variants(host).find(row => row.textContent.includes('air squat'))
    act(() => add.querySelector('button[aria-label]').click())
    expect(picked).toHaveBeenCalledOnce()
    expect(picked.mock.calls[0][0].id).toBe('3948')
  })

  it('opens matching families and lists their variants while searching', () => {
    exercisePicker(vi.fn())
    const host = renderTop()
    type(host, 'seated row')
    expect(host.textContent).toContain('Seated row')
    expect(variants(host).length).toBeGreaterThan(0)
    expect(variants(host).some(row => row.textContent.includes('rope seated row'))).toBe(true)
  })

  it('keeps an exact search hit as a normal row above its family', () => {
    exercisePicker(vi.fn())
    const host = renderTop()
    type(host, 'cable seated row')
    const rows = [...host.querySelector('.list').children]
    const exact = rows.findIndex(r => !r.classList.contains('group-row') && r.textContent.toLowerCase().includes('cable seated row'))
    const family = rows.findIndex(r => r.classList.contains('group-row') && r.textContent.includes('Seated row'))
    expect(exact).toBeGreaterThanOrEqual(0)
    expect(family).toBeGreaterThan(exact)
  })

  it('auto-opens families for an active body-part filter', () => {
    exercisePicker(vi.fn())
    const host = renderTop()
    const back = [...host.querySelectorAll('.chips .chip')].find(b => b.textContent.trim().toLowerCase() === 'back')
    act(() => back.click())
    type(host, 'seated row')
    expect(groups(host).length).toBeGreaterThan(0)
    expect(variants(host).length).toBeGreaterThan(0)
  })

  it('keeps guided warm-up lists flat and exact', () => {
    exercisePicker(vi.fn(), { title: 'Warm-up', ids: ['0861', '1350'] })
    const host = renderTop()
    expect(groups(host)).toHaveLength(0)
    expect(variants(host)).toHaveLength(0)
    expect(host.textContent.toLowerCase()).toContain('cable seated row')
    expect(host.textContent.toLowerCase()).toContain('lever seated row')
  })

  it('uses the approved Russian family label and member wording', () => {
    _setLangState('ru', ru, null, ruNames)
    exercisePicker(vi.fn())
    const host = renderTop()
    type(host, 'тяга блока')
    expect(host.textContent).toContain('Тяга к поясу сидя')
    expect(host.textContent).toContain('Тяга блока сидя')
  })

  it('keeps swap suggestions flat and exact', () => {
    exercisePicker(vi.fn(), { title: 'Swap exercise', like: '0025' })
    const host = renderTop()
    expect(groups(host)).toHaveLength(0)
    expect(variants(host)).toHaveLength(0)
  })

  it('shows favourites as exact rows above their family', () => {
    const S = structuredClone(DEF)
    S.favEx = ['0861']
    useStore.setState({ S, user: null })
    exercisePicker(vi.fn())
    const host = renderTop()
    type(host, 'cable seated row')
    const list = host.querySelector('.list')
    const rows = [...list.children]
    const fav = rows.find(r => r.textContent.toLowerCase().includes('cable seated row') && !r.classList.contains('group-row'))
    const family = rows.find(r => r.classList.contains('group-row') && r.textContent.includes('Seated row'))
    expect(fav).toBeTruthy()
    expect(family).toBeTruthy()
    expect(rows.indexOf(fav)).toBeLessThan(rows.indexOf(family))
  })
})
