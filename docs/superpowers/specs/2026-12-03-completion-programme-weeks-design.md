# Completion-based programme weeks

Status: agreed 2026-12-03 for the second upstream port echelon. Not implemented.
Upstream: issue #1660.

## Why

A programme currently advances by calendar week. A missed required session still moves the
block on, and a user who trains early cannot move to the next week until the calendar does.

## Behaviour

- Opt-in per running programme: `calendar` (default, current behaviour) or `sessions`.
- In `sessions`, the programme advances when every required session for the current week is
  closed, regardless of weekday. Remaining rest days block it until they pass or are skipped by
  the user's explicit action.
- Starting, pausing, resuming and ending a programme keep their current semantics; the new mode
  only changes when the week index moves.
- Switching back to calendar keeps the current week; no retroactive jumps.
- The programme chip, Plan, Home, targets and history show the same week in both modes.

## Data

One field on the existing `S.programme` run (`advance: 'calendar'|'sessions'`), synced with the
current run and included in plan share only if the programme definition allows it. If an
existing field can express this without ambiguity, reuse it; do not add a second source.

## Corner cases

- Programme with fewer/more sessions than weekdays; rest days; combined day; rotation queue.
- A pause before/after completion; missed session; session done on a later date.
- Deload week; cycle repeat; final week; programme ended/reopened.
- User changes the schedule mid-week; two devices advance at once.
- Old app reading the run; backup/restore; calendar feed/trainer projections.

## Impact

- `lib/programmes.js`, `queue.js`, `rotation.js`, programme screens, Home/Plan chips, reminders,
  trainer projections, API validation and plan share.
- Calendar mode must be bit-for-bit unchanged; no change to volume/PRs.

## Tests

- Week advance matrix: all sessions done early, missed session, rest remains, pause, final week.
- Calendar mode regression; sync/old app; plan share; trainer/calendar.
- Manual: train a week early, see next week; miss a session and see no advance.
