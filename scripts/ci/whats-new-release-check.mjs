// The in-app What's New data is separate from CHANGELOG.md, so a release can ship with complete
// release notes and still leave the What's New sheet empty. release-check calls this for every
// tag: the current version needs an entry in RELEASES, English and Russian text for every key,
// and those texts must be present in the corresponding language block of the release notes.
import { RELEASES } from '../../frontend/src/lib/whats-new-releases.js'
import { NOTES } from '../../frontend/src/lib/whats-new-i18n.js'

const plain = text => String(text || '').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim()
const bulletCount = text => (String(text).match(/^- /gm) || []).length

/** @returns {string[]} errors; an empty list means the release's What's New is complete. */
export function whatsNewReleaseProblems(tag, changelog, releases = RELEASES, notes = NOTES) {
  const version = String(tag || '').replace(/^(?:fork-)?v/, '')
  const escaped = version.replace(/\./g, '\\.')
  const section = String(changelog)
    .split(/\n(?=## v)/)
    .find(block => new RegExp(`^## v${escaped}(?![0-9.])`).test(block))
  if (!section) return [`CHANGELOG.md has no v${version} section to compare with What's New`]

  const keys = releases[version]
  if (!Array.isArray(keys) || !keys.length || !keys.every(key => typeof key === 'string' && key)) {
    return [`What's New: frontend/src/lib/whats-new-releases.js has no RELEASES entry for ${version}`]
  }

  const out = []
  const splitAt = section.search(/^### По-русски\s*$/m)
  const english = plain(splitAt >= 0 ? section.slice(0, splitAt) : section)
  const russian = splitAt >= 0 ? plain(section.slice(splitAt)) : ''
  if (splitAt < 0) {
    out.push(`CHANGELOG.md v${version} has no "### По-русски" block`)
  } else if (bulletCount(section.slice(0, splitAt)) !== bulletCount(section.slice(splitAt))) {
    out.push(`CHANGELOG.md v${version}: the English and Russian blocks have different bullet counts`)
  }

  for (const key of keys) {
    const en = notes?.en?.[key]
    const ru = notes?.ru?.[key]
    if (!String(en || '').trim()) out.push(`What's New: NOTES.en.${key} is missing for ${version}`)
    if (!String(ru || '').trim()) {
      out.push(`What's New: NOTES.ru.${key} is missing for ${version}`)
    } else if (en && ru === en) {
      out.push(`What's New: NOTES.ru.${key} is not translated`)
    } else if (!/\p{Script=Cyrillic}/u.test(ru)) {
      out.push(`What's New: NOTES.ru.${key} has no Russian text`)
    }
    if (en && !english.includes(plain(en))) {
      out.push(`What's New: the English text for ${key} is not in the v${version} release notes`)
    }
    if (ru && russian && !russian.includes(plain(ru))) {
      out.push(`What's New: the Russian text for ${key} is not in the v${version} release notes`)
    }
  }
  return out
}
