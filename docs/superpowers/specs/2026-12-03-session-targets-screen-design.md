# Session targets: set, see and edit the next session

Status: agreed 2026-12-03 for the first upstream port echelon. Not implemented.
Upstream: issue #1682.

## Why

Session targets already exist in the synced profile and the workout reads them, but the app has
no screen to create, inspect, change or remove one. A user cannot plan next week's numbers
without an API client.

## Behaviour

- A new screen or sheet opened from a routine/detail and from the start preview:
  - choose the routine and date;
  - add rows from the routine's exercises;
  - set warm-up/work weight, reps, rest and notes per row;
  - preview the target;
  - save, edit or remove it.
- The workout start line "Today's rows come from …" opens the same target.
- A target is one session only; consuming it on finish marks it used.
- Invalid rows (exercise not in the routine, weight outside the exercise's unit/step, reps
  negative) are refused with a reason before saving.
- The routine and its progression are not changed.

## Data

Use existing `S.sessionTargets`:
`{ '<date>|<routineId>': { rows: [...], _ts, used? } }`.
No new `S` field. Keep stamping/sync/token category `plans`. Existing API shape stays.

## Corner cases

- Combined day with several routines; same routine twice; deleted/changed exercise.
- Target from API/Coach/another device; target for a past date; target already used.
- Changing unit kg/lb or per-gym dumbbell convention after saving.
- Per-side, timed hold, cardio, warm-up, pyramid.
- Editing while a workout is running/another target is active.
- Offline save, conflict/409, backup/restore, older app reading the target.

## Impact

- New UI; `lib/session-targets.js`, `Workout.jsx`, `StartSheets`, routine detail, `finish-workout`
  markUsed, sync/token scopes, plan share. No progression/history rewrite.
- Existing API clients must keep producing the same shape.

## Tests

- Create/edit/remove/preview, validation, start opens rows, finish consumes.
- Combined day, missing exercise, unit change, offline/sync/409, tokens.
- No new `S` field; old API target still works.
