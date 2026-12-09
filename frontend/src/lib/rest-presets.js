// Rest presets: one tap for the common working rests. They are only shortcuts for the profile's
// existing `restSec`, not a second timer. A value that is not a preset stays a custom rest, and
// an exercise's own rest still wins over this profile default (lib/supersetFlow.js).
export const REST_PRESETS = [
  { id: 'strength', label: 'Strength', sec: 180 },
  { id: 'hypertrophy', label: 'Hypertrophy', sec: 90 },
  { id: 'conditioning', label: 'Conditioning', sec: 60 },
]

/** The preset a rest value exactly matches, or null for a custom value. */
export const presetOf = sec => REST_PRESETS.find(p => p.sec === Math.round(Number(sec))) || null

/** A preset's seconds, or `fallback` when the id is unknown. */
export const presetSec = (id, fallback = 90) => REST_PRESETS.find(p => p.id === id)?.sec ?? fallback
