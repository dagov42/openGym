import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore.js'
import { t } from '../lib/i18n.js'
import { beep, unlock, vibrate } from '../lib/sound.js'
import { COUNTDOWN_PRESETS, fmtStopwatch, fmtCountdown, addLap } from '../lib/standalone-timer.js'
import Icon from '../components/Icon.jsx'
import { Button, Segmented } from '../components/ui.jsx'

// A stopwatch and a countdown outside a workout (#2116): a mobility drill, a stretch or a plank
// without starting a fake session. The clocks keep time from their start instant, so a suspended
// tab catches up; the sound at the end follows the profile's Sounds switch.
export default function Timer() {
  const nav = useNavigate()
  const sound = useStore(s => !!s.S.sound)
  const [mode, setMode] = useState('stopwatch')

  const [swRun, setSwRun] = useState(false)
  const [swElapsed, setSwElapsed] = useState(0)
  const swStarted = useRef(0)
  const [, swTick] = useState(0)
  const [laps, setLaps] = useState([])
  const swMs = swRun ? swElapsed + Math.max(0, Date.now() - swStarted.current) : swElapsed
  useEffect(() => {
    if (!swRun) return
    const id = setInterval(() => swTick(n => n + 1), 100)
    return () => clearInterval(id)
  }, [swRun])
  const swToggle = () => {
    if (swRun) {
      setSwElapsed(Math.max(0, swElapsed + Date.now() - swStarted.current))
      setSwRun(false)
      return
    }
    unlock(sound)
    swStarted.current = Date.now()
    setSwRun(true)
  }
  const swReset = () => { setSwRun(false); setSwElapsed(0); setLaps([]) }
  const swLap = () => { const at = swMs; if (at > 0) setLaps(old => addLap(old, at)) }

  const [cdTotal, setCdTotal] = useState(COUNTDOWN_PRESETS[2])
  const [cdLeft, setCdLeft] = useState(COUNTDOWN_PRESETS[2] * 1000)
  const [cdRun, setCdRun] = useState(false)
  const [cdDone, setCdDone] = useState(false)
  const cdEnd = useRef(0)
  const cdEnded = useRef(false)
  useEffect(() => {
    if (!cdRun) return
    const id = setInterval(() => {
      const left = Math.max(0, cdEnd.current - Date.now())
      setCdLeft(left)
      if (left <= 0 && !cdEnded.current) {
        cdEnded.current = true
        setCdRun(false)
        setCdDone(true)
        beep(sound, 880, 0.2)
        beep(sound, 660, 0.25, 0.22)
        vibrate([200, 100, 200])
      }
    }, 100)
    return () => clearInterval(id)
  }, [cdRun, sound])
  const cdToggle = () => {
    if (cdRun) {
      setCdLeft(Math.max(0, cdEnd.current - Date.now()))
      setCdRun(false)
      return
    }
    const start = cdLeft > 0 ? cdLeft : cdTotal * 1000
    if (cdLeft <= 0) setCdLeft(start)
    cdEnded.current = false
    setCdDone(false)
    unlock(sound)
    cdEnd.current = Date.now() + start
    setCdRun(true)
  }
  const cdReset = () => { setCdRun(false); setCdDone(false); cdEnded.current = false; setCdLeft(cdTotal * 1000) }
  const pickPreset = sec => { setCdRun(false); setCdDone(false); cdEnded.current = false; setCdTotal(sec); setCdLeft(sec * 1000) }
  const cdLabel = cdRun ? t('Pause') : cdLeft > 0 && cdLeft < cdTotal * 1000 ? t('Resume') : t('Start')
  const swLabel = swRun ? t('Pause') : swElapsed > 0 ? t('Resume') : t('Start')

  return <div className="narrow timer-view">
    <div className="hdr">
      <button className="iconbtn" data-back="/tools" onClick={() => nav('/tools')} aria-label={t('Tools')}><Icon name="chevronLeft" /></button>
      <div style={{ flex: 1, marginInlineStart: 12 }}><h1>{t('Timer')}</h1><div className="sub">{t('Stopwatch')} · {t('Countdown')}</div></div>
    </div>
    <Segmented className="timer-mode" value={mode} onChange={setMode}
      options={[{ value: 'stopwatch', label: t('Stopwatch') }, { value: 'countdown', label: t('Countdown') }]} />

    {mode === 'stopwatch' ? <>
      <section className="card tools-card timer-card" aria-labelledby="timer-sw">
        <h2 id="timer-sw" className="tools-h"><Icon name="stopwatch" />{t('Stopwatch')}</h2>
        <div className="timer-readout" role="timer" aria-live="off" aria-label={fmtStopwatch(swMs)}>{fmtStopwatch(swMs)}</div>
        <div className="timer-actions">
          <Button variant="primary" icon={swRun ? 'pause' : 'play'} onClick={swToggle}>{swLabel}</Button>
          <Button variant="tinted" onClick={swLap} disabled={swMs <= 0}>{t('Lap {0}', laps.length + 1)}</Button>
          <Button onClick={swReset} disabled={swElapsed === 0 && !swRun && laps.length === 0}>{t('Reset')}</Button>
        </div>
      </section>
      {laps.length > 0 && <section className="card tools-card timer-card" aria-label={t('Lap {0}', laps.length)}>
        <ul className="timer-laps">{laps.map(l => <li key={l.n}>
          <span>{t('Lap {0}', l.n)}</span><span>{fmtStopwatch(l.split)}</span><span className="dim">{fmtStopwatch(l.total)}</span>
        </li>)}</ul>
      </section>}
    </> : <>
      <section className="card tools-card timer-card" aria-labelledby="timer-cd">
        <h2 id="timer-cd" className="tools-h"><Icon name="timer" />{t('Countdown')}</h2>
        <div className="chips timer-presets">
          {COUNTDOWN_PRESETS.map(sec => <button key={sec} type="button" className={'chip' + (cdTotal === sec ? ' on' : '')}
            aria-pressed={cdTotal === sec} onClick={() => pickPreset(sec)}>
            {sec >= 60 ? t('{0} min', sec / 60) : t('{0} s', sec)}
          </button>)}
        </div>
        <div className="timer-readout" role="timer" aria-live="off" aria-label={fmtCountdown(cdLeft)}>{fmtCountdown(cdLeft)}</div>
        {cdDone && <div className="timer-finished" role="status">{t('Finished')}</div>}
        <div className="timer-actions">
          <Button variant="primary" icon={cdRun ? 'pause' : 'play'} onClick={cdToggle}>{cdLabel}</Button>
          <Button onClick={cdReset} disabled={cdRun || (cdLeft === cdTotal * 1000 && !cdDone)}>{t('Reset')}</Button>
        </div>
      </section>
    </>}
  </div>
}
