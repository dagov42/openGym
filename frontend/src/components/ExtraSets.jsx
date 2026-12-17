import { useRef, useState } from 'react'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { t, tn } from '../lib/i18n.js'
import { exerciseNameText, fmtClock, fmtDate, todayISO, uid, unitText } from '../lib/format.js'
import { NOTE_MAX } from '../lib/history.js'
import { isCardio, isHold, isOneLimb } from '../lib/exercises.js'
import { extraExercise, extraExerciseKind, extraDefaultSet, extraLogName, extraLogsOf, readExtraSet, withExtraLog } from '../lib/extra-sets.js'
import { tappable, useSheetKeyboard } from '../lib/use-sheet-keyboard.js'
import DateField from './DateField.jsx'
import Icon from './Icon.jsx'
import { Button, NumberField } from './ui.jsx'

// Extra sets (docs/dev/EXTRA_SETS.md): a few sets outside a workout. The sheet is the only
// editor; the row is the History/day view's representation. Neither touches an active workout,
// a routine, a rest timer or a progression target.

const localIso = ms => {
  const d = new Date(ms)
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}
const timeOf = ms => {
  if (!(Number(ms) > 0)) return ''
  const d = new Date(Number(ms))
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0')
}
const cloneSet = s => ({ ...s, ...(s.sides ? { sides: { L: { ...s.sides.L }, R: { ...s.sides.R } } } : {}) })
const withSide = (s, side, patch) => {
  const L = { ...s.sides.L, ...(side === 'L' ? patch : {}) }
  const R = { ...s.sides.R, ...(side === 'R' ? patch : {}) }
  return { ...s, w: Math.max(Number(L.w) || 0, Number(R.w) || 0), r: (Number(L.r) || 0) + (Number(R.r) || 0), sides: { L, R } }
}

/** One block's row, in History and the day sheet. `onOpen` is supplied by the caller. */
export function ExtraSetsRow({ x, showDate = true, onOpen }) {
  const S = useStore(s => s.S)
  const name = extraLogName(S, x, t)
  const sets = tn('{0} set', '{0} sets', x.sets.length)
  const meta = [t('Extra sets'), showDate ? fmtDate(x.d, true) : null, x.at ? fmtClock(x.at) : null, sets, x.note].filter(Boolean).join(' · ')
  return <div className="item extra-row" data-extra={x.id} aria-label={[t('Extra sets'), name, sets].join(', ')} {...tappable(onOpen)}>
    <span className="lrow-i extra-i" aria-hidden="true" style={{ width: 34, height: 34, borderRadius: 8, fontSize: 19 }}><Icon name="dumbbell" /></span>
    <div className="grow"><div className="tt">{name}</div><div className="ss">{meta}</div></div>
    <Icon name="chevronRight" className="chev" />
  </div>
}

/**
 * Log or edit one extra-set block. `prefill` picks the exercise when opened from exercise detail.
 * `pickExercise` is the app's ordinary exercise picker (passed in by sheets.jsx to avoid a cycle).
 */
export function ExtraSetsSheet({ id = null, day = null, prefill = null, close, pickExercise }) {
  const S = useStore(s => s.S)
  const update = useStore(s => s.update)
  const toast = useUI(s => s.toast)
  const had = id ? extraLogsOf(S).find(x => x.id === id) : null
  const initialEx = had?.exId || prefill || ''
  const initialKind = extraExerciseKind(S, initialEx)
  const [exId, setExId] = useState(initialEx)
  const [d, setD] = useState(had?.d || day || todayISO())
  const [time, setTime] = useState(timeOf(had?.at))
  const [sets, setSets] = useState(() => (had?.sets?.length ? had.sets.map(cloneSet) : [extraDefaultSet(initialKind.mode, initialKind.perSide)]))
  const [perSide, setPerSide] = useState(had ? had.sets.some(s => s.sides) : !!initialKind.perSide)
  const [note, setNote] = useState(had?.note || '')
  const [error, setError] = useState('')
  const saving = useRef(false)
  const noteRef = useRef(null)
  const onNoteFocus = useSheetKeyboard(noteRef)
  const kind = extraExerciseKind(S, exId)
  const mode = kind.mode
  const showWeight = mode === 'reps' && kind.allowed && !kind.bodyweight
  const chooseExercise = ex => {
    if (!ex) return
    if (isCardio(ex)) { toast(t('Cardio belongs in Log activity')); return }
    const next = ex.id
    const side = isOneLimb(ex) && !isHold(ex)
    setExId(next)
    setPerSide(side)
    setSets([extraDefaultSet(isHold(ex) ? 'time' : 'reps', side)])
    setError('')
  }
  const pick = () => {
    if (typeof pickExercise !== 'function') return
    const picker = pickExercise(ex => {
      chooseExercise(ex)
      picker.close()
    }, { title: t('Choose exercise') })
  }
  const setField = (i, field, v) => setSets(prev => prev.map((s, j) => (j === i ? { ...s, [field]: v } : s)))
  const setSideField = (i, side, field, v) => setSets(prev => prev.map((s, j) => (j === i ? withSide(s, side, { [field]: v }) : s)))
  const changePerSide = on => {
    if (mode === 'time') return
    setPerSide(on)
    setSets(prev => prev.map(s => on
      ? (s.sides ? s : { w: s.w || 0, r: (s.r || 8) * 2, sides: { L: { w: s.w || 0, r: s.r || 8 }, R: { w: s.w || 0, r: s.r || 8 } } })
      : { w: s.w || 0, r: s.sides ? Number(s.r) || 16 : Number(s.r) || 8 }))
  }
  const addSet = () => setSets(prev => [...prev, extraDefaultSet(mode, perSide)])
  const removeSet = i => setSets(prev => prev.length > 1 ? prev.filter((_, j) => j !== i) : prev)
  const save = () => {
    if (saving.current || S.active) return
    if (!exId) { setError(t('Choose exercise')); return }
    if (!kind.allowed) { setError(t('Cardio belongs in Log activity')); return }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(d)) || d > todayISO()) { setError(t('Pick a date up to today')); return }
    if (!sets.length || sets.some(s => !readExtraSet(s, mode))) { setError(t('Enter a valid set')); return }
    let at
    if (time) {
      at = new Date(d + 'T' + time + ':00').getTime()
      if (!Number.isFinite(at) || localIso(at) !== d) { setError(t('Enter a valid set')); return }
    }
    saving.current = true
    const ex = extraExercise(S, exId)
    const nextId = id || 'x' + uid()
    update(s => {
      s.extraLogs = withExtraLog(s.extraLogs, nextId, {
        d, exId, sets: sets.map(s => readExtraSet(s, mode)),
        ...(at ? { at } : {}), note: note.trim().slice(0, NOTE_MAX),
        ...(ex ? { n: exerciseNameText(ex) } : had?.n ? { n: had.n } : {}), src: had?.src || 'manual',
      })
    })
    close()
    toast(had ? t('Saved') : t('Extra sets saved'))
  }
  const remove = () => {
    if (!id) return
    update(s => { s.extraLogs = withExtraLog(s.extraLogs, id, null) })
    close()
    toast(t('Removed'))
  }
  return <>
    <h3>{had ? t('Extra sets') : t('Log extra sets')}</h3>
    <div className="muted small" style={{ marginBottom: 12 }}>{t('A few sets outside a workout. They do not count as a workout or change your plan.')}</div>
    {S.active && <div className="small" role="alert" style={{ color: 'var(--gold-ink)', marginBottom: 10 }}>{t('Finish your current workout first')}</div>}
    <label className="measure-date">
      <span>{t('Exercise')}</span>
      <button type="button" className="input row between" onClick={pick} style={{ textAlign: 'start', minHeight: 44 }}>
        <span>{exId ? (extraExercise(S, exId) ? exerciseNameText(extraExercise(S, exId)) : had?.n || t('Deleted exercise')) : t('Choose exercise')}</span>
        <Icon name="chevronRight" />
      </button>
    </label>
    <label className="measure-date">
      <span>{t('Date')}</span>
      <DateField value={d} max={todayISO()} onChange={setD} label={t('Date')} />
    </label>
    <label className="measure-date">
      <span>{t('Time (optional)')}</span>
      <input className="input" type="time" value={time} onChange={e => setTime(e.target.value)} aria-label={t('Time (optional)')} />
    </label>
    {mode === 'reps' && <div className="row" style={{ gap: 8, alignItems: 'center', margin: '4px 0 8px' }}>
      <button type="button" className={'chip nocap' + (perSide ? ' on' : '')} aria-pressed={perSide} onClick={() => changePerSide(!perSide)}>{t('Per side')}</button>
    </div>}
    <div className="small muted" style={{ marginBottom: 4 }}>{t('Sets')}</div>
    {sets.map((s, i) => <div key={i} className="extra-set-row">
      <span className="extra-set-n">{i + 1}</span>
      {mode === 'time'
        ? <div className="extra-set-fields">
            <label className="extra-set-field">
              <span>{t('Seconds')}</span>
              <NumberField className="extra-time" value={s.sec || 0} onChange={v => setField(i, 'sec', v)} aria-label={t('Seconds')} />
            </label>
          </div>
        : perSide
          ? <div className="extra-set-fields extra-sides">
              {['L', 'R'].map(side => <div key={side} className="extra-side">
                <span className="extra-side-label">{t(side)}</span>
                {showWeight && <label className="extra-set-field">
                  <span>{t('Weight ({0})', unitText(S.unit))}</span>
                  <NumberField className="extra-w" value={s.sides?.[side]?.w || 0} onChange={v => setSideField(i, side, 'w', v)} aria-label={t('Weight ({0})', unitText(S.unit))} />
                </label>}
                <label className="extra-set-field">
                  <span>{t('Reps')}</span>
                  <NumberField className="extra-r" value={s.sides?.[side]?.r || 0} decimal={false} onChange={v => setSideField(i, side, 'r', v)} aria-label={t('Reps')} />
                </label>
              </div>)}
            </div>
          : <div className="extra-set-fields">
              {showWeight && <label className="extra-set-field">
                <span>{t('Weight ({0})', unitText(S.unit))}</span>
                <NumberField className="extra-w" value={s.w || 0} onChange={v => setField(i, 'w', v)} aria-label={t('Weight ({0})', unitText(S.unit))} />
              </label>}
              <label className="extra-set-field">
                <span>{t('Reps')}</span>
                <NumberField className="extra-r" value={s.r || 0} decimal={false} onChange={v => setField(i, 'r', v)} aria-label={t('Reps')} />
              </label>
            </div>}
      <button type="button" className="iconbtn" onClick={() => removeSet(i)} disabled={sets.length <= 1} aria-label={t('Remove set')}><Icon name="xmark" /></button>
    </div>)}
    <Button size="sm" variant="ghost" icon="plus" onClick={addSet} disabled={sets.length >= 50}>{t('Add set')}</Button>
    <textarea ref={noteRef} className="input" rows={2} maxLength={NOTE_MAX} value={note}
      placeholder={t('Note (optional)')} onFocus={onNoteFocus} onChange={e => setNote(e.target.value)} />
    {error && <div className="small" role="alert" style={{ color: 'var(--red)', marginTop: 8 }}>{error}</div>}
    <div style={{ height: 16 }} />
    <Button variant="primary" icon="check" onClick={save} disabled={saving.current || !!S.active || !exId || !kind.allowed || !sets.length || d > todayISO()}>{t('Save')}</Button>
    {had && <><div style={{ height: 8 }} /><Button variant="ghost" icon="trash" onClick={remove}>{t('Remove')}</Button></>}
  </>
}
