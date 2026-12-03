# Dumbbell/kettlebell progression step and set trends

Status: agreed 2026-12-03 for the first upstream port echelon. Not implemented.
Upstream: PR #1683 and PR #1678, issues #1659 and #1657.

## Why

With no step and no owned dumbbells, a dumbbell or kettlebell lower-body lift can get the 5 kg /
10 lb barbell step. The weight is per bell, so the jump is doubled. Separately, set-trend arrows
compare a total-of-both-bells weight with a per-bell weight as if they were the same convention.

## Behaviour

- `defaultIncrement` keeps 2.5 kg / 5 lb for `dumbbell` and `kettlebell` equipment.
- An exercise step, a profile step, or owned dumbbells still win over the default.
- Set trends convert the previous entry to the current entry's dumbbell convention before
  comparing matching sets.
- A change from 20 kg total to 12 kg per dumbbell reads "2 kg more" per dumbbell.
- Accessible labels use the same converted numbers as the arrows.

## Data

No schema change. Read the existing `dbLoad` / per-gym dumbbell convention and profile step.

## Corner cases

- Total vs per-bell in the previous session, current session, or both.
- One-arm exercise (one bell), two bells, assisted machine, bodyweight+added.
- Exercise step, owned rack, kg/lb, gym switch, imported history with no convention.
- Warm-up rows, per-side rows, failure/drop sets, pyramid.
- Trend on the live row and in saved history must agree.

## Impact

- `lib/progression.js` default step, `lib/dumbbells.js`, `lib/set-trend.js`, `history` row copy,
  workout row trend, history detail, accessible labels.
- Do not change stored weights or volume; only future prescriptions and comparison display.
- Watch/Widget cards keep existing values; if they show a trend, use the same helper.

## Tests

- Default step for dumbbell/kettlebell lower body; explicit step/owned rack wins.
- Both directions of convention change; one-arm; no previous entry.
- Live and saved trend agree; kg/lb.
