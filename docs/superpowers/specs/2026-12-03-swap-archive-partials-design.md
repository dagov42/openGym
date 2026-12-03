# Swap logged sets, archived routines, lengthened partials

Status: agreed 2026-12-03 for the second upstream port echelon. Not implemented.
Upstream: PR #1685, PR #1608, PR #866.

## A. Swap moves logged sets

- When swapping an exercise in place, offer to move its already logged sets to the new exercise,
  preserving weight/reps/seconds/done/notes and the session-only fields.
- The default remains today's behaviour (do not move) until the user chooses; the preview says
  exactly what moves.
- PRs/volume/records are recalculated consistently; a set cannot be counted twice.
- History, warm-ups, per-side, drops/rest-pause, superset and session target markers move safely.

Corner cases: partially logged, saved workout vs live, replacement already has sets, undo,
swap after Finish, per-side rows, drop/cluster, deleted new exercise, sync.

## B. Archived routines

- A routine can be archived instead of deleted: hidden from Start/Plan active lists, still in
  history and restorable, with an explicit filter to show archived.
- Archiving a routine used by a running queue/programme asks; no silent break.
- No new top-level map if an existing `archivedAt`-style field on the routine works.

Corner cases: archived routine in rotation, combined day, folder, shared plan, history, sync,
delete permanently, undo, old app.

## C. Lengthened partials

- Optional rep qualifier for partial reps at the end of a set; count them separately from full
  reps in labels/stats and never as PR reps by default.
- Only where the user opts in; do not change existing sets on upgrade.
- Plan share, history, CSV, watch and Coach must retain/read the qualifier.

Corner cases: per-side, drops/rest-pause, failure, bodyweight, timed hold, copied routine,
import/export, old workout, record calculation.

## Impact and tests

- Swap paths, exercise history/records; routine list/archive flag and queue guards; workout model
  and stats qualifiers.
- Tests: moving/not moving, double-count guard, archive/restore/queue, partial labels/stats,
  old data.
