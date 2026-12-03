# Leftovers correctness: swapped exercises and routine ownership

Status: agreed 2026-12-03 for the first upstream port echelon. Not implemented.
Upstream: PR #1675 and PR #1684, issue #1648.

## Why

Two related leaks make leftovers and finished workouts wrong:

1. Swapping an exercise in place changes the entry id, so the original is offered again as an
   exercise you did not get to.
2. A workout made only of yesterday's leftovers is saved under today's routine, so the rotation
   moves past a routine that was never trained.

The fork already has leftovers (`lib/leftovers.js`, `StartSheets.jsx`), so these are corrections,
not a new feature.

## Behaviour

### Swapped entries

- A swapped entry records the slot it came from (`swapFrom`) through the swap, the saved workout
  and `lib/leftovers.js`.
- The original is not offered as a leftover when the replacement was logged.
- A removed exercise has no trace and still counts as a leftover; a replacement never logged also
  leaves the original as a leftover.

### Saved routine ids

- When a finished session has entries from a routine that is not one of today's, that routine
  leads `routineIds`; today's routines remain only if something of theirs was logged.
- The session name follows `deriveSessionName` unless the user renamed it.
- A normal session (no leftovers) is saved exactly as before.

## Data

- `swapFrom` is per-entry session-only metadata, stripped or kept only as the saved workout needs
  for leftovers. No new synced field; no migration of old workouts.
- Existing `routineIds` shape stays.

## Corner cases

- Swap in place, swap beside logged sets, one-tap backup, Coach swap, insert-after.
- Replacement partially logged; swap then removed; multiple swaps in one slot.
- A session with leftovers plus today's exercises; only leftovers; renamed session.
- Rotation, fixed week, combined day, external queue; planned routine deleted.
- Old saved workouts without `swapFrom`; backup/restore; sync of an in-progress session.
- Trainer dashboard and calendar feed must see the corrected routine.

## Impact

- `Workout.jsx` swap paths, `swapActiveWorkoutExercise`, `finish-workout.js`, `leftovers.js`,
  `StartSheets.jsx`, `rotation.js`/`refillAfter`, `history` naming.
- No change to volume/PRs; routine progress and rotation credit change for the corrected cases.

## Tests

- Swap original not offered; removed original offered; unlogged replacement offered.
- Only-leftovers session saved under its own routine; mixed session unchanged.
- Rename preserved; rotation credit; trainer/calendar; old data.
