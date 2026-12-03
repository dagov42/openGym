# Finish summary: update the routine from this workout

Status: agreed 2026-12-03 for the first upstream port echelon. Not implemented.
Upstream: PR #1408.

## Why

A session drifts from its routine: a station is taken and the exercise is swapped, one exercise is
dropped, another is added, the order changes. All of it lasts one session, and the next workout
asks for the old routine again. The existing "Save as routine" makes a new routine, not an update.

## Behaviour

- Finish summary gets a "Changed from your routine" section when the session differs.
- One-line summary: swaps, removed, added, order changed.
- `Update "<routine>"` opens a preview listing each change; `Update routine` commits.
- Swaps carry the slot's rest, note, warm-ups, progression rule and superset; weight comes from
  the new exercise's history. A planned backup becomes the new first backup.
- Removed/skipped slot with no completed set is removed.
- Additions are inserted where they were done; if additions are the only change, the existing
  "New in this workout" offer stays.
- Order follows the session; superset tags are cleaned up.
- Sets of exercises that stayed are not rewritten.
- One update, one Undo toast; history is never changed. Only `routine.ex` is written on tap.
- Routine edits made during the workout stand; the routine is never emptied; combined-day routine
  not trained is not offered.

## Data

No new `S` field beyond the existing routine edit stamps. Preview is ephemeral; no pending state.

## Corner cases

- Swap in place / beside logged sets / backup / Coach; removed vs all rows unticked.
- Added exercise at several positions; renamed routine; routine edited in parallel.
- Superset partner removed; order change inside a superset.
- Multiple devices, sync 409, Undo after another edit, closing summary without update.
- Practice/tour, backfill, external queue, deleted routine.

## Impact

- `finish-workout.js` compare, `session-routines.js`, `Workout` changes, `Plan` editor,
  `stampRoutines`, `markEntryUndone`, sync. No history/PR/volume changes.

## Tests

- Comparison matrix; preview; update; Undo; no-op close.
- Swap/backup/add/remove/order/superset; concurrent edit; combined day.
- History unchanged; routine stamps; sync round-trip.
