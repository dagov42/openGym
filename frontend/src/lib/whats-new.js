// What's new after an update: a small in-app map of recent release highlights, plus the device's
// last-seen version. No network, no server, no S field.
import { updateRepo } from './update.js'
import { getLang, baseLang } from './i18n-core.js'
import { NOTES } from './whats-new-i18n.js'

export const SEEN_KEY = 'whats_new_seen'

export const RELEASES = {
  '1.4.14': ['release'],
  '1.4.13': ['bandsRir', 'stretchPresets', 'planGroups', 'i18nFinish'],
  '1.4.12': ['challenges', 'rir', 'health', 'russian'],
  '1.4.8.1': ['updates', 'fourNumber'],
  '1.4.8': ['coachRetry', 'iphonePhotos', 'assisted', 'textWorkout'],
  '1.4.7': ['programmes', 'circuits', 'widget', 'recent'],
}

/** Drop semver build metadata: 1.4.6+2026-11-16 -> 1.4.6. */
export const normalizeVersion = v => String(v ?? '').split('+')[0].trim()

/**
 * The highlights for a version, or null when this build has no notes. `lang` is the language the
 * app is actually showing (Settings → Language, or the instance/system language before a choice);
 * an untranslated locale falls back to English, never to a raw key.
 */
export function itemsFor(version, lang = 'en') {
  const keys = RELEASES[normalizeVersion(version)]
  if (!Array.isArray(keys) || !keys.length) return null
  const table = NOTES[baseLang(lang)] || NOTES.en
  return keys.map(key => table[key] || NOTES.en[key]).filter(Boolean)
}

/** The language the update notice should use, for a caller that does not already hold it. */
export const notesLang = () => getLang()

const partsOf = v => normalizeVersion(v).split('.').map(n => parseInt(n, 10) || 0)
const isNewer = (a, b) => {
  const x = partsOf(a), y = partsOf(b)
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0)
  }
  return false
}

/**
 * 'show' | 'wait' | 'no'. First install and a device with no seen version show nothing; a
 * downgrade shows nothing; a busy moment waits for the workout or sheet to end.
 */
export function shouldShow(seen, current, { firstRun = false, busy = false } = {}) {
  if (firstRun) return 'no'
  if (!itemsFor(current)) return 'no'
  const v = normalizeVersion(current)
  if (!seen) return 'no'
  if (seen === v) return 'no'
  if (isNewer(seen, v)) return 'no'
  return busy ? 'wait' : 'show'
}

export const readSeen = () => { try { return localStorage.getItem(SEEN_KEY) || '' } catch { return '' } }
export const writeSeen = v => { try { localStorage.setItem(SEEN_KEY, v) } catch { /* private mode: may ask again */ } }

export const changelogUrl = () => `https://github.com/${updateRepo()}/blob/main/CHANGELOG.md`
