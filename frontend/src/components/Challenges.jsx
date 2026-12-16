import { useCallback, useEffect, useMemo, useState } from 'react'
import { isoOf } from '../lib/format.js'
import { useStore } from '../store/useStore.js'
import { t, tn } from '../lib/i18n.js'
import Icon from './Icon.jsx'
import CardHead from './CardHead.jsx'
import { Medal, PartyBanner, PARTY_MS, TIERS } from './Streak.jsx'
import {
  monthKeyOf, shiftMonth, monthChallenges, progressOf, newlyDone, savePicks, markDone, isGold,
  cleanChallenges, storedMonth, shelfOf, challengesOn, hiddenFor, factsFor, tierOf, themeOf,
} from '../lib/challenges.js'
import { challengeTitle, challengeCount, monthLabel, doneLine, praiseFor, tierLabel, tierResult, themeLabel, themeIntro } from '../lib/challenge-copy.js'
import { bingoOn, bingoProgress } from '../lib/challenge-bingo.js'
import { sexOf } from '../lib/strength-level.js'
import { extraLogsOf } from '../lib/extra-sets.js'

/* The monthly challenges (lib/challenges.js): Home's card with the month's three and their
   progress, a small party when one is done, and Stats' card with the trophy shelf. */

// The first days of a month say why the goals changed.
const NEW_MONTH_DAYS = 3

/** The month's three as rows with a bar each; a done one turns green with a check by its count. */
export function ChallengeRows({ progress, unit }) {
  return <div className="ch-list">
    {progress.map(p => {
      const title = challengeTitle(p, unit)
      return <div key={p.id} className={'ch-row' + (p.done ? ' done' : '')} data-challenge={p.id}>
        <span className="ch-ic" aria-hidden="true"><Icon name={p.done ? 'checkCircle' : p.icon} /></span>
        <div className="ch-body">
          <div className="ch-t"><span className="ch-name">{title}</span><span className="ch-n pbar-n">{p.done && <Icon name="check" className="ch-ok" />}{challengeCount(p, unit)}</span></div>
          <div className="pbar ch-bar" role="progressbar" aria-label={title} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p.pct * 100)}>
            <i style={{ '--p': Math.min(1, Math.max(0, p.pct)) }} />
          </div>
        </div>
      </div>
    })}
  </div>
}

/** One challenge done, or all three: said once, the way the streak's party says a week is done.
    The medal is the month's next tier (bronze, silver, gold), a gold month gets the crown. */
function ChallengeParty({ party, onClose }) {
  useEffect(() => {
    const tm = setTimeout(onClose, PARTY_MS)
    return () => clearTimeout(tm)
  }, [party, onClose])
  const tier = tierOf(party.n)
  const text = tierResult(tier)
  const icon = party.gold ? <Icon name="crown" className="ch-crown" /> : <Medal tier={tier || 'locked'} />
  return <PartyBanner text={text} icon={icon} className={'ch-party' + (party.gold ? ' gold' : '')} onClose={onClose} />
}


/** The bonus bingo: only after two quests are done, never a medal, never stored. */
export function ChallengeBingo({ S, monthKey }) {
  if (!bingoOn(S, monthKey)) return null
  const b = bingoProgress(S, monthKey)
  const spark = b.sparks === 3 ? t('Constellation') : b.sparks === 2 ? t('Bright spark') : b.sparks === 1 ? t('Spark') : null
  return <div className="ch-bingo" data-challenge-bingo>
    <div className="ch-bingo-h"><b>{t('Bonus')} В· {t('Month bingo')}</b><span className="small muted">{tn('{0} line', '{0} lines', b.lines)}{spark ? ' · ' + spark : ''}</span></div>
    <div className="ch-bingo-grid" role="list" aria-label={t('Month bingo') + (spark ? ', ' + spark : '')}>
      {b.cells.map(c => <div key={c.id} role="listitem" className={'ch-bingo-cell' + (c.done ? ' done' : '')} aria-label={t(c.title) + ': ' + (c.done ? t('Done') : t('Not done'))}>
        {c.done && <Icon name="check" />}<span>{t(c.title)}</span>
      </div>)}
    </div>
  </div>
}

/** Home: this month's challenges. Folds to one line, × hides it until next month, off in Settings. */
export function ChallengesCard({ S, now = new Date() }) {
  const sandbox = useStore(s => s.tourSandbox)
  const [party, setParty] = useState(null)
  const closeParty = useCallback(() => setParty(null), [])
  const key = monthKeyOf(now)
  const on = challengesOn(S) && !hiddenFor(S, key) && ((S.workouts || []).length > 0 || extraLogsOf(S).length > 0)
  const month = useMemo(() => (on ? monthChallenges(S, key, isoOf(now)) : null), [on, key, S.challenges, S.workouts, S.extraLogs, S.customEx, S.bodyweight, S.unit, S.weekStart]) // eslint-disable-line react-hooks/exhaustive-deps
  const progress = useMemo(() => (month ? progressOf(S, month) : []), [month, S.workouts, S.extraLogs, S.customEx, S.bodyweight, S.unit]) // eslint-disable-line react-hooks/exhaustive-deps
  const fresh = month ? newlyDone(month, progress) : []
  const freshKey = fresh.join(',')

  // Keep the month's picks once shown, and every challenge reached as done (its badge). The
  // practice copy of the app tour never writes or celebrates.
  useEffect(() => {
    if (!month || sandbox) return
    const { update } = useStore.getState()
    if (fresh.length) {
      let gold = false, n = 1
      update(s => { markDone(s, key, fresh, month.picked); const m = cleanChallenges(s.challenges)?.[key]; gold = isGold(m); n = m?.done.length || 1 })
      const p = progress.find(x => x.id === fresh[0])
      setParty({ gold, n, title: challengeTitle(p, S.unit), at: Date.now() })
    } else if (!month.stored) update(s => { savePicks(s, key, month.picked) })
    // Last month's goals reached on its last evening, with the app opened only now: the badge
    // still counts, quietly.
    const prev = shiftMonth(key, -1)
    const pm = storedMonth(S, prev)
    if (pm && pm.picked.length && !isGold(pm)) {
      const m = { key: prev, picked: pm.picked, done: pm.done }
      const late = newlyDone(m, progressOf(S, m, factsFor(S, [prev])[prev]))
      if (late.length) update(s => { markDone(s, prev, late, pm.picked) })
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, month?.stored, freshKey, sandbox])

  if (!month) return null
  const folded = S.challengesFold === true
  const done = progress.filter(p => p.done).length
  const gold = progress.length > 0 && done === progress.length
  const prevMonth = storedMonth(S, shiftMonth(key, -1))
  const newMonth = now.getDate() <= NEW_MONTH_DAYS && !!prevMonth && !isGold(prevMonth)
  const update = fn => useStore.getState().update(fn)
  // The profile already stores sex for the strength standards.
  const praise = praiseFor(sexOf(S))
  return <div className={'card challenges' + (gold ? ' gold' : '')} data-challenges>
    <CardHead icon={gold ? 'crown' : 'target'} tint={gold ? 'var(--yellow)' : 'var(--orange)'}
      eyebrow={<>{month.mode === 'return' ? t('Return') : themeLabel(themeOf(key))} · {monthLabel(key)} · {doneLine(done, progress.length)}{done > 0 && <span className="ch-tier"><Medal tier={tierOf(done)} /> {tierLabel(tierOf(done))}</span>}</>} title={t('This month’s challenges')}
      toggle={{ expanded: !folded, onToggle: () => update(s => { s.challengesFold = !folded }) }}
      action={<button type="button" className="iconbtn" onClick={() => update(s => { s.challengesHidden = key })} aria-label={t('Hide until next month')}><Icon name="xmark" /></button>} />
    {folded
      ? <div className="ch-mini" aria-hidden="true">{progress.map(p => <span key={p.id} className={'pbar' + (p.done ? ' done' : '')}><i style={{ '--p': Math.min(1, Math.max(0, p.pct)) }} /></span>)}</div>
      : <><ChallengeRows progress={progress} unit={S.unit} /><ChallengeBingo S={S} monthKey={key} /></>}
    {!folded && gold && <div className="ch-note small"><Icon name="crown" className="ch-crown" /> {praise}</div>}
    {!folded && !gold && newMonth && <div className="ch-note small muted">{themeIntro(month.mode === 'return' ? 'return' : themeOf(key))}</div>}
    {party && <ChallengeParty party={party} onClose={closeParty} />}
  </div>
}

/** Stats: this month's progress and the trophy shelf, one shelf per month with a badge. */
export function ChallengesStatsCard({ S, now = new Date() }) {
  const key = monthKeyOf(now)
  const on = challengesOn(S)
  const month = useMemo(() => (on ? monthChallenges(S, key, isoOf(now)) : null), [on, key, S.challenges, S.workouts, S.extraLogs, S.customEx, S.bodyweight, S.unit, S.weekStart]) // eslint-disable-line react-hooks/exhaustive-deps
  const progress = useMemo(() => (month ? progressOf(S, month) : []), [month, S.workouts, S.extraLogs, S.customEx, S.bodyweight, S.unit]) // eslint-disable-line react-hooks/exhaustive-deps
  const shelf = useMemo(() => shelfOf(S), [S.challenges]) // eslint-disable-line react-hooks/exhaustive-deps
  const [open, setOpen] = useState(false)
  if (!month && !shelf.length) return null
  // Folded to one line on Stats (stats redesign): the month and how many are done, the rows and
  // the trophy shelf a tap away. Local to this card: Home's fold (S.challengesFold) is its own.
  const summary = month ? monthLabel(key) + ' · ' + doneLine(progress.filter(p => p.done).length, progress.length) : t('Trophy shelf')
  return <div className={'card challenges-stats' + (open ? ' open' : '')} data-challenge-shelf>
    <button type="button" className="card-fold" aria-expanded={open} onClick={() => setOpen(o => !o)}>
      <span className="card-fold-t"><span className="card-fold-k">{t('Challenges')}</span><span className="card-fold-s">{summary}</span></span>
      <Icon name={open ? 'chevronUp' : 'chevronDown'} className="chev" />
    </button>
    {open && <div className="card-fold-b">
    {month && <ChallengeRows progress={progress} unit={S.unit} />}
    <h3 className="ch-shelf-h">{t('Trophy shelf')}</h3>
    {shelf.length
      ? <div className="ch-shelf" role="list">
        {shelf.map(m => <div key={m.key} role="listitem" className={'ch-month' + (m.gold ? ' gold' : '')}
          aria-label={tierLabel(m.tier) + ': ' + t('{0}: {1} of {2} challenges', monthLabel(m.key), m.done, m.total)}>
          {m.gold && <Icon name="crown" className="ch-crown" aria-hidden="true" />}
          <span className="ch-medals" aria-hidden="true"><Medal className="got" tier={m.tier || 'locked'} /></span>
          <span className="ch-count">{m.done} / {m.total}</span>
          <span className="ch-m">{monthLabel(m.key, { short: true })}</span>
          <span className="ch-tier-name">{tierLabel(m.tier)}</span>
          {(() => { const b = bingoProgress(S, m.key); return b.sparks ? <span className="ch-spark" aria-label={b.sparks === 3 ? t('Constellation') : b.sparks === 2 ? t('Bright spark') : t('Spark')}><Icon name="sparkles" /></span> : null })()}
        </div>)}
      </div>
      : <div className="ch-shelf-empty">
        <span className="ch-medals" aria-hidden="true">{TIERS.slice(0, 3).map(tr => <Medal key={tr} tier="locked" />)}</span>
        <span className="small muted">{t('Finish one challenge for bronze, two for silver, three for gold.')}</span>
      </div>}
    </div>}
  </div>
}
