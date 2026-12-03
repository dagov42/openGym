# Superset: optional rest between exercises

Status: agreed 2026-12-03 for the first upstream port echelon. Not implemented.
Upstream: PR #1656.

## Why

A superset currently rests only after the whole round. A short transition between partners is
useful when the machines are not next to each other, without turning the superset into separate
exercises.

## Behaviour

- New optional "Rest between exercises" per superset. Off by default.
- Sequence: A → transition rest → B → round rest → next round.
- Uses the existing duration picker; 0/Off keeps today's behaviour.
- Round rest and final-round rest keep their current meaning.
- Displayed in the routine editor, workout view and plan share/print.
- A set's own rest override (including "No timer") wins over the transition.
- Do not shorten a longer recovery already running or replace an intentionally paused timer.
- Timed per-side exercises wait for both sides before transitioning.
- Preserve through editing group name, round rest, transition and circuit config; editing during a
  workout must not turn a hidden transition into an active one.

## Data

Add `transitionRestSec` (or existing equivalent) on the superset group in the routine/session
targets. Validate 0..REST_MAX; 0 means off. No new `S` top-level field; keep plan share and
import compatibility.

## Corner cases

- Superset of 2/3/4, circuit, AMRAP/EMOM, per-side, timed hold, cardio.
- Round rest 0, transition longer than round rest, both 0.
- Last round, last set, skipped set, undo, set-menu override, paused rest.
- Existing supersets without the field (must behave exactly as before).
- Plan share/import from older app; Coach payload; watch/live card rest sequence.
- User edits groups while a rest is running.

## Impact

- `lib/supersetFlow.js`, `history.js` group config, `Workout.jsx`, routine editor, plan share,
  Coach payload, live card, watch snapshot.
- Do not change default rest, volume, progression or exercise order.

## Tests

- Off preserves current transitions; on inserts rest only between partners.
- Set override/no timer; paused/longer rest; per-side; group of 4.
- Plan round-trip; old data; watch/live; locale strings.
