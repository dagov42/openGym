// @vitest-environment happy-dom
// #2116: a stopwatch with laps and a countdown with presets, outside a workout.
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Timer from './Timer.jsx'
import { DEF, useStore } from '../store/useStore.js'
import { beep, unlock, vibrate } from '../lib/sound.js'

vi.mock('../lib/sound.js', () => ({ beep: vi.fn(), unlock: vi.fn(), vibrate: vi.fn() }))
globalThis.IS_REACT_ACT_ENVIRONMENT = true

let root, container
const button = label => [...container.querySelectorAll('button')].find(b => b.textContent.trim() === label)
const read = () => container.querySelector('.timer-readout').textContent
const click = el => { expect(el).toBeTruthy(); act(() => el.click()) }
const tick = ms => act(() => { vi.advanceTimersByTime(ms) })

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-23T10:00:00') })
  useStore.setState({ S: { ...JSON.parse(JSON.stringify(DEF)), sound: true }, user: null })
  container = document.createElement('div'); document.body.appendChild(container); root = createRoot(container)
  act(() => root.render(<MemoryRouter><Timer /></MemoryRouter>))
})
afterEach(() => {
  act(() => root.unmount()); container.remove(); vi.useRealTimers(); vi.clearAllMocks()
})

describe('the standalone timer (#2116)', () => {
  it('runs a stopwatch, keeps laps with splits, pauses, resumes and resets', () => {
    expect(read()).toBe('00:00.0')
    click(button('Start'))
    expect(unlock).toHaveBeenCalledWith(true)
    tick(41_300)
    expect(read()).toBe('00:41.3')
    click(button('Lap 1'))
    tick(10_000)
    click(button('Lap 2'))
    expect([...container.querySelectorAll('.timer-laps li')].map(li => li.textContent)).toEqual([
      'Lap 100:41.300:41.3',
      'Lap 200:10.000:51.3',
    ])
    click(button('Pause'))
    tick(5_000)
    expect(read()).toBe('00:51.3')
    click(button('Resume'))
    tick(100)
    expect(read()).toBe('00:51.4')
    click(button('Reset'))
    expect(read()).toBe('00:00.0')
    expect(container.querySelector('.timer-laps')).toBeNull()
  })

  it('counts down a preset, pauses and resumes, then signals the end', () => {
    click([...container.querySelectorAll('.timer-mode button')].find(b => b.textContent === 'Countdown'))
    expect(read()).toBe('01:00')
    click(button('20 s'))
    expect(read()).toBe('00:20')
    click(button('Start'))
    tick(5_000)
    expect(read()).toBe('00:15')
    click(button('Pause'))
    tick(5_000)
    expect(read()).toBe('00:15')
    click(button('Resume'))
    tick(15_000)
    expect(read()).toBe('00:00')
    expect(container.querySelector('.timer-finished').textContent).toBe('Finished')
    expect(beep).toHaveBeenCalledTimes(2)
    expect(vibrate).toHaveBeenCalledWith([200, 100, 200])
    click(button('Reset'))
    expect(read()).toBe('00:20')
    expect(container.querySelector('.timer-finished')).toBeNull()
  })

  it('starts a finished countdown again and switches presets without running', () => {
    click([...container.querySelectorAll('.timer-mode button')].find(b => b.textContent === 'Countdown'))
    click(button('20 s'))
    click(button('Start'))
    tick(20_000)
    expect(container.querySelector('.timer-finished')).toBeTruthy()
    click(button('Start'))
    tick(1_000)
    expect(read()).toBe('00:19')
    click(button('30 s'))
    expect(read()).toBe('00:30')
    expect(button('Start')).toBeTruthy()
  })
})
