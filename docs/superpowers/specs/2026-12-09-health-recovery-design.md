# Health recovery suggestions

Status: **Proposed**, large feature, not implemented. Upstream: #1485, related #1851.
Depends on: `lib/vitals.js`, the Health integration, Daily form card and recovery hint.

## Why

openGym already reads sleep, resting heart rate, HRV and steps when the user turns Health on. A
recovery suggestion should be one honest, explainable line from those values, not a guessed score,
and should never change the plan. The first small note (short sleep, high resting HR, low HRV) is
already in the Daily form card; this spec covers the fuller suggestion layer.

## Goals

- Read Health only when the Health integration and the recovery card are both on.
- Suggest one action from data that is present, recent and complete.
- Say why: name the value, the user's usual and the source.
- Work offline; nothing is uploaded.
- Missing or stale data gives no advice, not a default score.
- Never change the plan, schedule, streak or target automatically.

## Non-goals

- Medical diagnosis, injury advice, treatment or a readiness score sold as truth.
- Nutrition, water, caffeine, menstrual cycle or continuous glucose.
- Automatic deloads.
- A cloud model, a paid API or telemetry.
- Reading Health on the web build.

## Data contract

Existing `vitalsSummary`:
```js
{ sleep: { v: minutes, d, usual }, rhr: { v, d, usual }, hrv: { v, d, usual }, steps: ... }
```

Inputs for a suggestion:
- sleep last night, if the day is today or yesterday;
- resting HR and HRV from the last 48 hours, each with at least 7 readings for a usual;
- the last 7 days of session load (existing recovery model) for context, not for a score.

Each suggestion is:
```js
{ kind: 'sleep' | 'rhr' | 'hrv' | 'load',
  severity: 'notice' | 'take-it-easy',
  value, usual, source: 'health-connect' | 'apple-health', d,
  lineKey, whyKey }
```

No new synced field. The vitals store stays device-local.

## Rules (initial, deliberately conservative)

- Sleep < 6 h: notice; < 5 h or two short nights in a row: take it easy.
- Resting HR at least 7 bpm above the user's usual: notice; 12+ above: take it easy.
- HRV more than 20% below the user's usual: notice; 30% below: take it easy.
- Recent load high and sleep short: merge into one line, not two.
- No usual or no reading in the window: no advice.
- Conflicting signals: the gentler line wins, with both facts named.
- One suggestion per day at most; dismiss hides it for the day; a new health read may replace it
  only if the new data is more severe.

## UI

- Daily form card: one line under the vitals, with an info affordance "Why this?".
- Home recovery hint: only when the user has the recovery card on; it does not duplicate the
  Daily form line on the same screen.
- "Why" sheet: the value, the usual, the date, the source, and the rule. No diagnosis.
- Dismiss: "Not today"; off: Settings → Health.
- If the plan proposes a harder session, the suggestion offers "Swap session" or "Keep as planned"
  but never changes it without a tap.

## Privacy and safety

- Health values never enter `S`, backups or sync.
- The Coach sees them only if the Coach Health toggle is on, and only as context.
- The diagnostics bundle includes the source and a boolean "has data", never the values.
- The copy avoids medical claims: "below your usual", not "you are sick".
- A user with an eating-disorder or exercise-compulsion risk must be able to disable the whole
  Health module and the recovery card independently.

## Corner cases

- Permission denied, partial permissions, Health Connect unavailable, Apple Health not on watch.
- Duplicate sources; the existing merge keeps one value per day.
- Stale data from a broken sync; no suggestion after 48 h for HRV/RHR, 24 h for sleep.
- Time zone and travel; a "night" is the local calendar day, same as `vitalsSummary`.
- Deleted health data; the next read removes the suggestion.
- The user turns Health off mid-day.
- Workout running; no interruption of the workout screen.
- Menstrual or pregnancy context is not inferred.

## Tests

Pure:
- Each threshold, boundary, missing usual, stale date, conflicting signals.
- No data gives null, not `take-it-easy`.
- Dismiss/replace logic and one-per-day.
- Locale keys and pt-BR fingerprint.

Integration:
- Daily form renders one line with a "Why" sheet.
- Health off hides it; recovery card off hides the Home variant.
- A read that removes a vital removes the line on the next render.

Manual:
- Android Health Connect denied/granted/revoked.
- iPhone Health with no watch, with stale data, and after deleting a sample.

## Rollout

1. Data contract and pure rules with the existing one-line note.
2. "Why" sheet and dismiss.
3. Home recovery hint integration.
4. Coach context behind a separate consent switch.
5. Body composition (#1851) stays a separate data-import feature.
