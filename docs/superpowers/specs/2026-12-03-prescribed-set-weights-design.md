# Preserve prescribed per-set weights when editing a workout

Status: agreed 2026-12-03 for the first upstream port echelon. Not implemented.
Upstream: PR #1679, issue #1629.

## Why

A session target or a pyramid can prescribe a different weight for each set. Editing the first
set currently cascades the new weight over every later row, destroying the prescription.

## Behaviour

- Editing a set's weight changes only the rows whose weight was not prescribed individually.
- A session target's per-row weights, a pyramid's per-set weights and a mixed prescription keep
  their values.
- Flat sets and pyramid rows that had no prescribed load still follow the edited set, as before.
- The session-only marker for the prescribed value is stripped at Finish, so history and the
  next session do not see a fake prescription.
- Per-side rows follow the same rule per side.

## Data

No new `S` field. Use the existing session-only marker on the row (the same field a session
target/pyramid already writes). The marker must survive edits and be removed by
`buildCompletedWorkout`.

## Corner cases

- Prescribed first set, flat later sets (only later flat rows follow).
- Partially prescribed rows (some have values, some do not).
- Pyramid Max row, per-side, warm-up rows, superset members.
- Changing weight once, then twice; Undo; editing a saved workout.
- Session target consumed by the finish; target from an older app without row markers.
- Unit switch kg/lb, dumbbell total/per-bell convention, machine stack.
- Auto-progression and Coach adaptation during the session.

## Impact

- `Workout.jsx` weight setter/cascade, `history.js` row copy, `session-targets.js`,
  `pyramid.js`, `finish-workout.js`, `sync-merge.js` only if a marker would otherwise leak.
- History must not keep session markers; saved workouts must read exactly as before.
- No change to volume, PRs, rest or display.

## Tests

- Regression: prescribed 105/95/85/75; edit first to 110; later stay.
- Flat 3×60: edit first; later follow.
- Partial prescription, per-side, pyramid, saved workout, Undo.
- Finish strips markers; sync/backup round-trip.
