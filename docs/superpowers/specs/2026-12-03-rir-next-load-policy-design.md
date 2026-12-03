# Optional RIR-based next-load policy with exercise outcomes

Status: agreed 2026-12-03 for the second upstream port echelon. Not implemented.
Upstream: issue #1661.

## Why

Progression currently reacts to sets and reps, but not to how close a set was to failure or
whether an exercise was stopped by pain, a physical limit or a mental stop. An optional policy
should use the latest comparable exposure's RIR and outcome to choose the next load.

## Behaviour

- Opt-in per exercise; default stays the current progression rule.
- Use the lowest completed prescribed reps and the final-set RIR from the latest eligible
  exposure. Zero RIR is valid data.
- Estimate load with Epley, invert for the target reps/RIR, round to an available increment
  within configurable bounds (defaults -20%..+7.5%).
- No feasible rounded value: keep the prior suggestion or ask for a new baseline.
- Weighted bodyweight: use body mass + external load, return external load using current body
  mass.
- Optional exercise outcome when logging: `pain`, `physical-limit`, `mental-stop`, `normal`.
  Pain pauses automatic load suggestions for that exercise; mental stop does not cause a
  physical regression; physical limit is judged from valid work.
- Missing inputs prompt, never silently assume.
- Existing logs/plans keep their policy; plan share preserves the new policy.

## Data

Reuse the existing progression config and workout entry. Add a per-exercise policy id and an
optional outcome on the exercise entry (or set), plus a paused reason. No new top-level `S` map.
Plan share/import, Coach payload and engine validation need the same fields.

## Corner cases

- No history, one exposure, interrupted exercise, zero reps, warm-ups only.
- Different rep targets between sessions; per-side; assisted machine; bodyweight+added.
- Pain pause then resumed after a date; multiple outcomes in one session.
- Deload/programme week, progression Off, deload cycle, pyramid, rest-pause, timed hold.
- Unit/gym/dumbbell convention changes; owned increments.
- Two devices editing the policy; old plan without policy/outcome.

## Impact

- `lib/progression.js`, `workout-model.js`, `history.js`, workout logging UI, Coach/MCP plan
  payload/validation, plan share/print, watch labels.
- Must not change existing policies' results or history; no automatic rewrite of old plans.
- New tests must pin the old policies.

## Tests

- Unit tests for formula, rounding bounds, no-feasible value, bodyweight conversion, outcomes.
- Cross-policy regression; plan round-trip; Coach/MCP; old logs; locale strings.
- Manual: opt in, log RIR/outcome, next session suggestion; pain pauses.
