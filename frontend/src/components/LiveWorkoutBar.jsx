import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { exOr } from '../lib/exercises.js'
import { exerciseNameFor, t } from '../lib/i18n.js'
import { fmtRest } from '../lib/duration.js'
import { hasCompletedWork, isWarmupRow } from '../lib/workout-model.js'
import { nextOpenSet } from '../lib/workout-keys.js'
import Elapsed from './Elapsed.jsx'
import Icon from './Icon.jsx'

// A compact live workout bar for the screens between sets (#1312): which exercise and set are
// next, the running rest, what follows it, and the session's time. Tapping it returns to the
// workout. It shows on every tab screen except the workout itself; a saved workout in the
// editor or a back-filled one has no live clock to show. The watch status is not included here:
// this fork has no device-link snapshot to show.
export default function LiveWorkoutBar({ path = '' }) {
  const nav = useNavigate()
  const A = useStore(s => s.S.active)
  const timer = useUI(s => s.timer)
  const show = !!A?.start && !A.editingWorkoutId && !A.backfill && path !== '/workout'
  useEffect(() => {
    document.body.classList.toggle('live-workout-on', show)
    return () => document.body.classList.remove('live-workout-on')
  }, [show])
  if (!show) return null
  const entries = A.entries || []
  const cur = Math.min(Math.max(Number(A.cur) || 0, 0), Math.max(entries.length - 1, 0))
  const entry = entries[cur]
  if (!entry) return null
  const name = exerciseNameFor(exOr(entry.id))
  const work = (entry.sets || []).filter(s => !isWarmupRow(s))
  const done = work.filter(hasCompletedWork).length
  const setLine = work.length ? (done < work.length ? t('Set {0} of {1}', done + 1, work.length) : t('Done')) : null
  const next = nextOpenSet(entries, cur)
  const nextName = next ? exerciseNameFor(exOr(entries[next.idx]?.id)) : null
  const restLeft = timer && !timer.ready && !timer.paused ? timer.left : null
  const sub = [
    restLeft != null ? t('Rest') + ' ' + fmtRest(restLeft) : '',
    nextName ? t('Next: {0}', nextName) : '',
  ].filter(Boolean).join(' · ')
  return <button id="live-workout" type="button" onClick={() => nav('/workout')} aria-label={t('Workout')}>
    <span className="lw-ic" aria-hidden="true"><Icon name="play" /></span>
    <span className="lw-main">
      <span className="lw-top"><span className="lw-ex">{name}</span>{setLine && <span className="lw-set">{setLine}</span>}</span>
      {sub && <span className="lw-sub">{sub}</span>}
    </span>
    <span className="lw-time"><Elapsed start={A.start} pausedAt={A.pausedAt || 0} /></span>
    <Icon name="chevronRight" className="chev lw-chev" />
  </button>
}
