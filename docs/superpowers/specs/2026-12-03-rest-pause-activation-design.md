# Rest-pause: activation set as the work set

Status: agreed 2026-12-03 for the first upstream port echelon. Not implemented.
Upstream: PR #1253, issue #1252.

## Why

A planned rest-pause exercise is currently built as a warm-up row at the working weight plus a
single row of bursts. The activation set is left out of volume, records and progression, and the
plan is read as a number of sets, so every session looks short and the weight never moves.

## Goals

- One work row per rest-pause set: activation reps plus bursts, e.g. `60×10+4+3+3`.
- The activation set counts for volume, records and progression like any work set.
- The plan carries bursts (1 to 6), rest (5 s minimum), total reps and `weight up at`.
- Progression is double progression on the total: +1 rep per clean session (+2 per side), then
  the weight goes up and the total restarts.
- Three clean-session misses deload and restart the total.
- Per-side rest-pause keeps per-side activation and bursts; the odd rep goes to the left.
- Old `totalReps` plans and old history keep working.

## Data

Plan shape:

```js
intensifier = {
  type: 'restpause',
  bursts: 3,        // 1..6
  total: 20,        // activation + bursts, the target
  totalMax: 24,     // optional top of the range
  restSec: 20,      // >= 5
  weightUpAt: 24,   // total at which the weight rises
}
```

- The activation row is one work row with `r = activation + bursts`, `clusters` = bursts and
  `act: true`.
- The session target stamps `intensifier.aim` (the total it aimed for); history is judged
  against that, not against the routine's current number.
- Legacy `{ type, totalReps, restSec }` is read as total reps past the activation set with the
  old halving split. The first sheet save upgrades it.
- No new `S` field. The plan lives on the existing routine slot / session target.

## Behaviour

- Routine editor: replace "Rest-pause reps" with `Bursts`, `Rest`, `Total reps`, `Weight up at`;
  show one concrete summary sentence and the progression rule.
- Session: activation row plus bursts in one row; guidance says the total tried last time and
  what to beat.
- Clean session: activation reps reached and the planned total reached, however bursts split it.
- Miss: same target next time. Three misses in a row: deload the weight and restart the total.
- Bodyweight/assisted: produce guidance to add weight or a harder variation instead of a weight
  step where no load exists.
- Warm-ups: generated, saved and carried like any lift (not a rest-pause imitation).
- Old history without `act`: no misses are invented; the first new session starts from the last
  lifted weight.

## Corner cases

- Old plan with one row and no activation; old history with no `act`.
- A planned set where the user did fewer activation reps but enough total reps.
- Bursts shared unevenly: 20 after 10 in 3 bursts = 4+3+3; odd rep first.
- Per-side: one side misses while the other is clean; only a both-sides clean session moves.
- A drop set/cluster on top of rest-pause; a rest-pause inside a superset or circuit.
- Progression Off, deload week, programme week, timestop, failure/drop intensifier.
- Plan share/print, Coach payload, MCP plan writer, engine v2 converter.
- Practice/tour sandbox, offline edit, backup/restore, two devices editing the same slot.
- User changes bursts/total after a session: the next session reads the new target; history keeps
  its stamped aim.

## Impact on existing features

- `lib/progression.js`, `lib/backoff.js`, `lib/history.js`, `lib/workout-model.js`,
  `lib/session-start.js`, `lib/warmup-ramp.js`, plan share/print and Coach payload.
- Volume, PRs, records, failure sets, per-side aggregates, calendar/stats counts.
- Live activity and watch cards must still read the row's `r`/`clusters`; watch needs a
  read-only display, not a second progression.
- Do not change ordinary straight sets, dropsets or clusters.

## Tests

- New pure `rest-pause.test.js`: plan validation, burst split, reading a row, judging, prescription,
  several weeks of climb/weight-up/reset, hold, deload, legacy history, per-side, Off.
- Update history/warm-up/unilateral/failure/plan-share/print tests that assumed the old two-row
  shape.
- Locale keys for the new settings and guidance; pt-BR fingerprint.
- Manual: plan, start, log a clean and a short session, next session's target.

## Rollout

One PR. Specs and tests first. Do not port engine v2 converter until its own spec; leave a test
for the old shape.
