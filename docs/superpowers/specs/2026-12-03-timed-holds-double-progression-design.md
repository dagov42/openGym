# Timed holds: add time, then weight

Status: agreed 2026-12-03 for the first upstream port echelon. Not implemented.
Upstream: PR #1622, issue #1621.

## Why

Timed holds have "add time" or "add weight" separately. There is no double progression on seconds:
hold the top of the range, add weight, drop back to the bottom and build again.

## Behaviour

- New policy `timeDouble` for timed exercises.
- Routine editor adds `Seconds from` / `Seconds up to` (existing `sec` is the top).
- Every set held for the goal adds a step, capped at the top.
- Every set at the top raises the weight (owned dumbbells included) and resets to the bottom.
- Short sets keep the goal. A stall deloads the weight and keeps the seconds.
- Bodyweight-only and assisted-machine holds keep plain "Add time".
- The seconds range is part of the plan; editing it restarts progression.

## Data

No new `S`; use existing routine config `secMin`/`sec`/`step`/`progression`. Keep plan-share,
Coach payload and engine validation in sync. Add a `timeDouble` policy id.

## Corner cases

- Per-side holds (both sides must meet the goal), warm-ups, failure/drop/cluster.
- Unilateral timed holds and switch rest.
- No weight, assisted machine, bodyweight+added, pyramid.
- Hold ended early by Finish; hold logged from watch; hold with no completed work.
- Deload week, progression Off, step not owned, kg/lb.
- Old plans with only `sec`; Coach/MCP plan writers.

## Impact

- `lib/progression.js`, `history.js` setLabel/sec, workout editor/guidance, plan share/print,
  Coach payload/validation, watch/live labels, tests for timed holds.
- Volume/PR rules must remain the existing seconds logic; only the next prescription changes.

## Tests

- Range validation; add time; weight up and reset; stall deload; per-side; bodyweight/assisted.
- Plan share/print, Coach payload, MCP validation, old plan; locale strings.
