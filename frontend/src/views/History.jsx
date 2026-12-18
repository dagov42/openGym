import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore.js'
import { t, tn, exerciseNameFor, exerciseNameSearchText, dateLocale, useLang } from '../lib/i18n.js'
import { exOr, normalizeStr } from '../lib/exercises.js'
import { exerciseAliases } from '../lib/exercise-aliases.js'
import { useUI } from '../store/useUI.js'
import DateField from '../components/DateField.jsx'
import { WorkoutRow, DayNoteRow, workoutDetailSheet, logPastWorkoutSheet, menuSheet, extraSetsSheet } from '../sheets.jsx'
import { ExtraSetsRow } from '../components/ExtraSets.jsx'
import { Button, SearchField, openSelectSheet } from '../components/ui.jsx'
import Icon from '../components/Icon.jsx'
import EmptyState from '../components/EmptyState.jsx'
import { historyRows } from '../lib/history-rows.js'
import { buildHistoryIndex, filterHistoryIndex, monthsOf } from '../lib/history-search.js'
import { fmtDate, fmtMonth, todayISO } from '../lib/format.js'
import { reportSheet } from '../components/ReportSheet.jsx'
import { recoverySheet, RecoveryRow } from '../components/RecoverySheet.jsx'
import { ActivityRow } from '../components/ActivitySheet.jsx'
import { quickLogSheet } from '../components/QuickLogSheet.jsx'
import { duplicateReviewSheet } from '../components/DuplicateReview.jsx'
import { duplicateGroups } from '../lib/duplicates.js'

export { historyRows }

// The day belongs to the session, not the device time of its start. Keep both endpoints inclusive.
export function filterHistoryRows(rows, { exId, from, to }) {
  if (!exId && !from && !to) return rows
  return rows.filter(r => {
    if ((from && (!r.d || r.d < from)) || (to && (!r.d || r.d > to))) return false
    return !exId || (Array.isArray(r.w?.entries) && r.w.entries.some(e => e?.id === exId)) || r.x?.exId === exId
  })
}

// Saved workouts can outlive a deleted custom exercise. Prefer its latest saved name
// when it no longer has a catalogue row, without changing the stored workout.
export function historyExerciseOptions(rows) {
  const entries = new Map()
  for (const row of rows) {
    const source = row.x ? [{ id: row.x.exId, n: row.x.n }] : row.w?.entries
    for (const entry of Array.isArray(source) ? source : []) {
      const value = entry?.id
      if (typeof value !== 'string' || !value || entries.get(value)) continue
      entries.set(value, typeof entry.n === 'string' ? entry.n.trim() : '')
    }
  }
  return [...entries].map(([value, savedName]) => {
    const ex = exOr(value)
    const label = ex.missing && savedName ? savedName : exerciseNameFor(ex)
    const words = normalizeStr([label, exerciseNameSearchText(ex), ...exerciseAliases(ex)].join(' '))
    return { value, label, words }
  }).sort((a, b) => a.label.localeCompare(b.label, dateLocale()))
}

function HistoryDates({ filter, apply, close }) {
  const [from, setFrom] = useState(filter.from || '')
  const [to, setTo] = useState(filter.to || '')
  const today = todayISO()
  const pick = (from, to) => { apply({ ...filter, from, to }); close() }
  return <>
    <h3>{t('Dates')}</h3>
    <label className="measure-date"><span>{t('From')}</span><DateField value={from} max={to || today} onChange={setFrom} label={t('From')} /></label>
    <label className="measure-date"><span>{t('To')}</span><DateField value={to} min={from || undefined} max={today} onChange={setTo} label={t('To')} /></label>
    <div style={{ height: 8 }} />
    <Button variant="primary" onClick={() => pick(from, to)}>{t('Show these days')}</Button>
    <div style={{ height: 8 }} /><Button variant="ghost" onClick={() => pick('', '')}>{t('Any day')}</Button>
  </>
}

// The list grows as it is scrolled: the first PAGE rows, then PAGE more whenever its end comes
// within a screen or so. A 400-workout history rendered every row (some 1500 components) on each
// open. How far it had grown is kept for the session, so coming back (the back button, the edge
// swipe) renders the same rows and the page lands where it was scrolled to.
export const HISTORY_PAGE = 60
let grownTo = HISTORY_PAGE

const TYPE_CHIPS = [
  ['all', 'All'],
  ['workout', 'Workouts'],
  ['note', 'Notes'],
  ['recovery', 'Recovery'],
  ['activity', 'Activities'],
  ['extra', 'Extra sets'],
]

export default function History() {
  const nav = useNavigate()
  const S = useStore(s => s.S)
  const langVersion = useLang()
  const all = useMemo(() => historyRows(S), [S])
  const [filter, setFilter] = useState({})
  const { exId, from, to } = filter
  const hasExerciseDate = !!(exId || from || to)
  const rows = useMemo(() => filterHistoryRows(all, filter), [all, filter])
  const [query, setQuery] = useState('')
  const [type, setType] = useState('all')
  const [month, setMonth] = useState(null)
  const [pr, setPr] = useState(false)
  const searchActive = !!query.trim() || type !== 'all' || !!month || pr
  const active = searchActive || hasExerciseDate
  const workoutsShown = hasExerciseDate ? rows.filter(r => r.w).length : S.workouts.length
  const options = useMemo(() => historyExerciseOptions(all), [all, langVersion, S.exAliases, S.exShownName])
  const exerciseLabel = exId ? options.find(o => o.value === exId)?.label ?? exerciseNameFor(exOr(exId)) : t('Any exercise')
  const year = todayISO().slice(0, 4)
  const dateLabel = date => fmtDate(date, false, date.slice(0, 4) !== year)
  const datesLabel = from && to ? t('{0} to {1}', dateLabel(from), dateLabel(to)) : from ? t('Since {0}', dateLabel(from)) : to ? t('Until {0}', dateLabel(to)) : t('Any day')
  const pickExercise = () => {
    openSelectSheet({ title: t('Exercise'), value: exId || '',
      options: [{ value: '', label: t('Any exercise'), words: '' }, ...options],
      onChange: exId => setFilter({ ...filter, exId }),
      search: { placeholder: t('Search…'), emptyLabel: t('No match'),
        match: (o, query) => !query.trim() || normalizeStr(query.trim()).split(/\s+/).every(term => o.words.includes(term)) } })
  }
  const pickDates = () => useUI.getState().openSheet(close => <HistoryDates filter={filter} apply={setFilter} close={close} />)
  const [shown, setShown] = useState(() => Math.max(HISTORY_PAGE, grownTo))
  const end = useRef(null)

  // The index is built only while something is filtered; a query change filters that index again
  // instead of walking every workout and set once per keystroke.
  const index = useMemo(() => (searchActive ? buildHistoryIndex(S, rows) : null), [S, rows, searchActive])
  const filtered = useMemo(
    () => (index ? filterHistoryIndex(index, { query, type, month, pr }) : null),
    [index, query, type, month, pr],
  )
  const listRows = filtered ? filtered.map(e => e.row) : rows
  const months = useMemo(() => monthsOf(rows), [rows])
  const duplicateCount = useMemo(() => duplicateGroups(S).length, [S])
  const more = listRows.length > shown

  // A filter change starts the filtered list at one page and returns to the top. Clearing it puts
  // the full list back at the depth it had grown to, not at 60 again.
  const mounted = useRef(false)
  useEffect(() => {
    if (!mounted.current) { mounted.current = true; return }
    if (active) {
      setShown(HISTORY_PAGE)
      try { window.scrollTo(0, 0) } catch { /* no window in a test shell */ }
    } else setShown(Math.max(HISTORY_PAGE, grownTo))
  }, [active, query, type, month, pr, exId, from, to])

  useEffect(() => { if (!active) grownTo = Math.max(grownTo, shown) }, [shown, active])

  useEffect(() => {
    if (!more) return
    const IO = typeof window !== 'undefined' ? window.IntersectionObserver : undefined
    // Without an observer (an old engine) the list is simply whole, as before.
    if (typeof IO !== 'function') { setShown(Infinity); return }
    const io = new IO(es => { if (es.some(e => e.isIntersecting)) setShown(n => n + HISTORY_PAGE) }, { rootMargin: '0px 0px 1200px 0px' })
    if (end.current) io.observe(end.current)
    return () => io.disconnect()
  }, [more, shown])

  const clearAll = () => { setQuery(''); setType('all'); setMonth(null); setPr(false); setFilter({}) }
  const chooseMonth = () => menuSheet({
    title: t('Month'),
    items: [
      { label: t('All months'), on: !month, onClick: () => setMonth(null) },
      ...months.map(m => ({ label: m.label, on: month === m.ym, onClick: () => setMonth(m.ym) })),
    ],
  })

  return <>
    <div className="hdr"><button className="iconbtn" data-back="/stats" data-tour="history-back" onClick={() => nav('/stats')} aria-label={t('Stats')}><Icon name="chevronLeft" /></button>
      <div style={{ flex: 1, marginInlineStart: 12 }}><h1>{t('History')}</h1><div className="sub">{tn('{0} workout', '{0} workouts', workoutsShown)}</div></div>
      {/* A sauna, an ice bath (components/RecoverySheet.jsx): logged from here, listed below with the workouts. */}
      {duplicateCount > 0 && <button className="iconbtn" onClick={duplicateReviewSheet} aria-label={t('Review duplicates')} title={t('Review duplicates')} style={{ marginInlineEnd: 8 }}><Icon name="copy" /></button>}
      {all.length > 0 && <button className="iconbtn" onClick={() => recoverySheet()} aria-label={t('Log recovery')} title={t('Log recovery')} style={{ marginInlineEnd: 8 }}><Icon name="sparkles" /></button>}
      {S.workouts.length > 0 && <button className="iconbtn" onClick={reportSheet} aria-label={t('Performance report')} title={t('Performance report')}><Icon name="note" /></button>}</div>

    {all.length > 0 && <>
      <SearchField value={query} onChange={e => setQuery(e.target.value)} onClear={() => setQuery('')} clearLabel={t('Clear search')}
        placeholder={t('Search workouts, exercises and notes')} aria-label={t('Search history')}
        data-search type="search" enterKeyHint="search" autoCorrect="off" autoCapitalize="none"
        onKeyDown={e => { if (e.key === 'Escape') setQuery('') }} />
      <div className="chips" style={{ flexWrap: 'wrap', margin: '8px 0 6px' }}>
        {options.length > 0 && <Button size="sm" trailingIcon="chevronDown" aria-haspopup="dialog" aria-label={t('Exercise') + ': ' + exerciseLabel} variant={exId ? 'tinted' : 'plain'} style={{ maxWidth: '100%', whiteSpace: 'normal' }} onClick={pickExercise}>{exerciseLabel}</Button>}
        <Button size="sm" trailingIcon="chevronDown" aria-haspopup="dialog" aria-label={t('Dates') + ': ' + datesLabel} variant={from || to ? 'tinted' : 'plain'} onClick={pickDates}>{datesLabel}</Button>
        {hasExerciseDate && <Button size="sm" variant="ghost" onClick={() => setFilter({})}>{t('Clear filters')}</Button>}
      </div>
      <div className="chips" style={{ flexWrap: 'nowrap', overflowX: 'auto', margin: '8px 0 10px', paddingBottom: 2 }}>
        {TYPE_CHIPS.map(([id, label]) => <button key={id} type="button" className={'chip nocap' + (type === id ? ' on' : '')}
          aria-pressed={type === id} onClick={() => setType(id)}>{t(label)}</button>)}
        <button type="button" className={'chip nocap' + (month ? ' on' : '')} aria-pressed={!!month} onClick={chooseMonth}>
          <Icon name="calendar" /> {month ? fmtMonth(month) : t('All months')}
        </button>
        <button type="button" className={'chip nocap' + (pr ? ' on' : '')} aria-pressed={pr} onClick={() => setPr(v => !v)}>
          <Icon name="trophy" /> {t('PRs')}
        </button>
      </div>
    </>}

    {all.length > 0 && <Button icon="plus" data-tour="history-add" onClick={logPastWorkoutSheet} style={{ marginBottom: 8 }}>{t('Log a past workout')}</Button>}
    {all.length > 0 && <Button variant="ghost" icon="pencil" data-quick-log-open onClick={quickLogSheet} style={{ marginBottom: 8 }}>{t('Type a workout')}</Button>}
    {all.length > 0 && <Button variant="ghost" icon="dumbbell" onClick={() => extraSetsSheet()} style={{ marginBottom: 12 }}>{t('Log extra sets')}</Button>}
    {active && <div className="small muted" aria-live="polite" style={{ margin: '0 2px 8px' }}>{tn('{0} match', '{0} matches', listRows.length)}</div>}
    {all.length === 0
      ? <EmptyState icon="history" text={t('No workouts yet. Your first one will land here.')}>
          <Button variant="tinted" icon="plus" data-tour="history-add" onClick={logPastWorkoutSheet}>{t('Log a past workout')}</Button>
          <div style={{ height: 8 }} />
          <Button variant="ghost" icon="pencil" data-quick-log-open onClick={quickLogSheet}>{t('Type a workout')}</Button>
          <div style={{ height: 8 }} />
          <Button variant="ghost" icon="sparkles" onClick={() => recoverySheet()}>{t('Log recovery')}</Button>
          <div style={{ height: 8 }} />
          <Button variant="ghost" icon="dumbbell" onClick={() => extraSetsSheet()}>{t('Log extra sets')}</Button>
        </EmptyState>
      : listRows.length === 0
        ? <EmptyState icon="magnifier" text={query.trim() ? t('No matches for “{0}”', query.trim()) : t('No matches')}>
            <Button variant="tinted" icon="xmark" onClick={clearAll}>{t('Clear all')}</Button>
          </EmptyState>
        : <><div className="list">{(more ? listRows.slice(0, shown) : listRows).map((r, i) => r.w
            ? <WorkoutRow key={r.w.id} w={r.w} tour={i === 0 ? 'history-row' : undefined} onClick={() => workoutDetailSheet(r.w)} />
            : r.rec ? <RecoveryRow key={'rec-' + r.rec.id} r={r.rec} />
            : r.act ? <ActivityRow key={'act-' + r.act.id} a={r.act} />
            : r.x ? <ExtraSetsRow key={'extra-' + r.x.id} x={r.x} onOpen={() => extraSetsSheet({ id: r.x.id })} />
            : <DayNoteRow key={'note-' + r.d} iso={r.d} note={r.note} />)}</div>
            {more && <div ref={end} aria-hidden="true" style={{ height: 1 }} />}</>}
  </>
}
