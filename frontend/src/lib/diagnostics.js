// The text behind Settings → About → Copy diagnostics: enough to reproduce a bug, nothing from
// the training log itself. Counts, settings and the last sync error only — no notes, names,
// exercise ids, tokens, cookies or URLs with credentials.
import { presetOf } from './modules.js'

const safe = v => (v == null || v === '' ? '' : String(v).replace(/[\r\n]+/g, ' ').slice(0, 240))
const count = v => (Number.isFinite(Number(v)) ? Math.max(0, Math.round(Number(v))) : 0)

export function diagnosticsText(S, env = {}) {
  const counts = {
    workouts: Array.isArray(S?.workouts) ? S.workouts.length : 0,
    routines: Array.isArray(S?.routines) ? S.routines.length : 0,
    customExercises: Array.isArray(S?.customEx) ? S.customEx.length : 0,
    bodyweight: Array.isArray(S?.bodyweight) ? S.bodyweight.length : 0,
    measurements: Array.isArray(S?.measurements) ? S.measurements.length : 0,
    activities: Array.isArray(S?.activities) ? S.activities.length : 0,
    programmes: S?.programmes && typeof S.programmes === 'object' ? Object.keys(S.programmes).length : 0,
  }
  const sync = env.sync && typeof env.sync === 'object' ? env.sync : {}
  const last = sync.lastError && typeof sync.lastError === 'object'
    ? [sync.lastError.status || '', sync.lastError.code || ''].filter(Boolean).join(' ')
    : ''
  return [
    'openGym diagnostics',
    'version: ' + safe(env.version || 'dev'),
    'platform: ' + safe(env.platform || 'web'),
    'channel: ' + safe(env.channel || 'web'),
    'language: ' + safe(env.lang || 'en'),
    'theme: ' + safe(env.theme || ''),
    'modules: ' + safe(env.modules || presetOf(S)),
    'workouts: ' + count(counts.workouts),
    'routines: ' + count(counts.routines),
    'custom exercises: ' + count(counts.customExercises),
    'weigh-ins: ' + count(counts.bodyweight),
    'measurements: ' + count(counts.measurements),
    'activities: ' + count(counts.activities),
    'programmes: ' + count(counts.programmes),
    'sync: ' + safe(sync.offline ? 'offline' : sync.auth ? 'auth' : sync.pending ? 'pending' : 'ok'),
    'last sync error: ' + (last || 'none'),
    'user agent: ' + safe(env.ua || ''),
  ].filter(line => !/:\s*$/.test(line)).join('\n')
}
