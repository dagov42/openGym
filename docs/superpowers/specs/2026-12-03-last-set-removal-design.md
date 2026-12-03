# Finish the exercise when the last open set is removed

Status: agreed 2026-12-03 for the first upstream port echelon. Not implemented.
Upstream: PR #1676.

## Why

Removing the only set that is still open leaves the exercise visually finished but the workout
screen stays on it. In Focus it offers "Completed" on an already ticked set; a folding list keeps
the marker on the finished exercise.

## Behaviour

- Removing the last open set behaves like ticking it for navigation: move to the next exercise,
  or offer the workout-complete sheet when it was the last exercise.
- No set is logged, no rest starts, no rest-pause/hold is affected.
- Removing a ticked set, or editing a saved workout, is unchanged.
- Removing the last set of a superset member follows the existing superset cleanup.

## Corner cases

- Last open set of a per-side row; both sides open vs one side.
- Drop set/cluster/rest-pause bursts riding on the set.
- Last exercise with other open exercises before it; list mode vs Focus; folded exercises.
- A set protected by an undo/toast; repeated delete taps; async update.
- Practice/tour sandbox and backfilled workout.

## Impact

- `Workout.jsx` remove-set paths, `workout-model.js` cleanup, `nextUnfinishedUnit`,
  `workoutCompleteSheet`, superset cleanup.
- No history, sync, stats or plan change.

## Tests

- Remove the only open set: Focus moves; list marker clears; last exercise offers finish.
- Remove a ticked set: unchanged.
- Superset last member; per-side; drops/rest-pause; practice mode.
