// The words of the monthly challenges (lib/challenges.js), for the Home card, Stats and the
// widgets alike. Kept apart from the engine so that one stays free of i18n.
import { t, tn, dateLocale } from './i18n.js'
import { fmtNum, unitText } from './format.js'
import { LB_KG } from './units.js'

// A volume target shown in the profile's unit: tonnes for kg, pounds for lb. A target picked in
// the other unit (the profile switched since) is converted for the screen.
const volIn = (n, from, unit) => (from === unit ? n : unit === 'lb' ? n / LB_KG : n * LB_KG)
const tonnes = kg => fmtNum(Math.round(kg / 100) / 10) + ' ' + unitText('t')
const pounds = lb => (lb >= 10000 ? fmtNum(Math.round(lb / 100) / 10) + t('k') : fmtNum(Math.round(lb))) + ' ' + unitText('lb')
const volText = (n, from, unit) => (unit === 'lb' ? pounds(volIn(n, from || 'kg', 'lb')) : tonnes(volIn(n, from || 'kg', 'kg')))

/** The challenge as a goal: "14 workouts this month". `unit` is the profile's. */
export function challengeTitle(p, unit = 'kg') {
  const n = p.n
  switch (p.id) {
    case 'workouts': return t('Hold the rhythm')
    case 'weeks': return t('No empty weeks')
    case 'morning': return t('The day starts at the gym')
    case 'weekend': return t('Weekend on')
    case 'volume': return t('Build the tonnage')
    case 'prs': return t('Three new highs')
    case 'pullups': return t('The bar is calling')
    case 'pushups': return t('No pauses')
    case 'cardio': return t('Easy cardio')
    case 'workSets': return t('Working volume')
    case 'cardioSessions': return t('Four exits')
    case 'newex': return t('New ground')
    case 'variety': return t('Mix it up')
    case 'muscles': return t('The whole body')
    case 'weighins': return t('Weight log')
    case 'return-workouts': return t('Back on the floor')
    case 'return-weeks': return t('Two weeks in rhythm')
    case 'return-sets': return t('Ten working sets')
    default: return t('Challenges')
  }
}

/** How far: "7 / 14", or "32.4 / 50 t" for volume. */
export function challengeCount(p, unit = 'kg') {
  if (p.id === 'volume') {
    const have = unit === 'lb' ? (p.u === 'lb' ? p.have : p.have / LB_KG) : (p.u === 'lb' ? p.have * LB_KG : p.have)
    const goal = volIn(p.n, p.u || 'kg', unit)
    const num = unit === 'lb'
      ? (goal >= 10000 ? fmtNum(Math.floor(have / 100) / 10) + t('k') : fmtNum(Math.floor(have)))
      : fmtNum(Math.floor(have / 100) / 10)
    return `${num} / ${volText(p.n, p.u, unit)}`
  }
  return `${fmtNum(Math.min(Math.floor(p.have), 99999))} / ${fmtNum(p.n)}`
}

/** "November 2026" in the app's language. */
export function monthLabel(key, { short = false } = {}) {
  const [y, m] = key.split('-').map(Number)
  try { return new Date(y, m - 1, 15).toLocaleDateString(dateLocale(), short ? { month: 'short', year: 'numeric' } : { month: 'long', year: 'numeric' }) } catch { return key }
}

export const tierLabel = tier => t(tier === 'gold' ? 'Gold month' : tier === 'silver' ? 'Silver month' : tier === 'bronze' ? 'Bronze month' : 'No medal yet')
export const tierResult = tier => t(tier === 'gold' ? 'Gold month. All three done.' : tier === 'silver' ? 'Silver month. One to go.' : 'Bronze month. Two to go.')

export const themeLabel = theme => t(theme === 'foundation' ? 'Foundation' : theme === 'drive' ? 'Drive' : theme === 'endurance' ? 'Endurance' : theme === 'variety' ? 'Variety' : theme === 'return' ? 'Return' : 'Foundation')
export const themeIntro = theme => t(theme === 'foundation' ? 'Three steps so the month does not fall apart.' : theme === 'drive' ? 'A little more than usual, without the rush.' : theme === 'endurance' ? 'A month for the heart and the breath.' : theme === 'variety' ? 'New movements and new groups.' : theme === 'return' ? 'First rhythm, then records.' : 'Three steps so the month does not fall apart.')

/** "2 of 3 done". */
export const doneLine = (done, total) => t('{0} of {1} done', done, total)

/** The gold-month line. A female profile gets the feminine form; unset keeps the male default. */
export const praiseFor = sex => t(sex === 'female' ? 'Great results. You deserve praise.' : 'Great results. You are worthy of praise.')
