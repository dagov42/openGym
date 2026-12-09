# Personal muscle recovery

Status: **Proposed**, large feature, not implemented. Upstream: #1867, related #1857.
Depends on: `lib/recovery.js`, `lib/recovery-view.js`, the muscle map and the daily form.

## Why

The recovery map currently uses one population-shaped fatigue model. A user knows when a muscle
actually feels ready again, and that answer is more useful than a generic half-life. The app should
let the user correct a muscle's fatigue and learn the user's own recovery speed, without turning
recovery into a score or changing the plan.

## Goals

- Tap a muscle on the recovery map: "More tired", "About right", "Ready".
- A correction changes only the view and the learned recovery speed for that muscle.
- Learn a personal recovery time from repeated corrections, with bounds and confidence.
- Never change a workout, target, schedule, streak or deload automatically.
- Work locally; no new server dependency and no telemetry.

## Non-goals

- Medical advice, injury diagnosis or a readiness score.
- Automatic deloads or exercise swaps.
- A new wearable integration.
- Population research or sharing data.
- Nutrition, sleep or HRV (Health recovery has its own spec).

## Data

`S.muscleRecovery` (synced, per-key stamped so two devices merge):
```js
{
  chest: {
    scale: 0.6,          // learned multiplier on the model's half-life, 0.5..2
    samples: 3,          // corrections that informed the scale
    at: 1790000000000,   // last correction
    day: '2026-12-09'    // the local day of the last correction
  }
}
```

Rules:
- Bounds: `scale` 0.5 to 2; `samples` capped at 20; no unbounded learning.
- One correction per muscle per day; a repeated tap replaces that day's correction.
- A correction older than 90 days is ignored in the learned value but kept as history if useful.
- No correction means exactly today's model; the map is unchanged for everyone who never taps.
- Sync merge takes the newest `at` per muscle, union of samples, no deletion by a stale device.

Derived view:
```js
recoveryOf(S, muscle) -> { fatigue, readyAt, usual, personal: boolean, confidence }
```

## UX

- Tap a muscle in the recovery map: a small sheet with the current state and the three corrections.
- After a correction, the muscle row says "Learned: you recover in about N days" and why.
- The daily form / recovery hint may use the learned time, but only as a text line.
- Settings → Recovery: "Learn my recovery speed" on/off, and "Reset learned times".
- If the user turns learning off, corrections still change today's view but are not stored.
- The map legend gains one line: "Your own recovery, learned from your corrections."

## Learning rule

Initial, deliberately simple:
- "Ready" before the model says ready: scale down by 0.9, minimum 0.5.
- "More tired" after the model says ready: scale up by 1.1, maximum 2.
- "About right": no change; counts as a sample only for confidence.
- Weight the correction by how far the model was off; cap one step per day.
- Confidence is `min(1, samples / 6)`; below 0.5 the UI says "still learning".

The learned value is a view multiplier, not a new fatigue model. The existing `recovery.js` remains
the source of truth for what a set did.

## Corner cases

- A muscle with no sets ever: no correction, no learned value.
- A per-side set and drops: the model already splits them; correction is per muscle, not per side.
- A tap while a workout is running: changes only the map, never the active session.
- Two devices correcting the same muscle on the same day: newest `at` wins; no oscillation.
- Clock skew or travel: `day` is the local calendar day; `at` only orders.
- Deleted or renamed muscle slugs: unknown keys are ignored on read and cleaned on write.
- The user resets all data: `S.muscleRecovery` is cleared with the profile; Health data stays.
- A 90-day gap resets confidence, not history.
- RTL and translated muscle names: keys stay canonical, labels use `MUSCLE_NAME`.

## Tests

Pure:
- Learning steps at boundaries, caps, confidence, one-per-day, stale correction.
- Merge newest-wins and no stale delete.
- No correction returns the current model unchanged.
- Old synced state without the field reads as empty.
- Locale keys and pt-br fingerprint.

Component:
- The sheet opens on a muscle, correction updates only that row, reset clears it.
- The map's aria label and text carry the same state; color is not the only signal.

Manual:
- Correct a muscle on two devices, sync, check the newer value wins.
- Correct during a running workout; plan and active sets unchanged.
- Turn learning off; the map still allows today's correction but no stored scale.

## Rollout

1. Pure data model and merge.
2. Read-only "learned recovery" line from the stored scale.
3. Correction sheet and one-per-day write.
4. Settings on/off and reset.
5. Optional daily form line, after Health recovery ships.
