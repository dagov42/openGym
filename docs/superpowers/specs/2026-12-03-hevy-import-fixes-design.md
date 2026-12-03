# Hevy import correctness: supersets, measurements, miles and validation

Status: agreed 2026-12-03 for the first upstream port echelon. Not implemented.
Upstream: issue #1689; PRs #1666, #1589, #1665.

## Why

Hevy exports can contain repeated exercise names in different supersets. The importer groups by
name and merges those supersets. Hevy body measurements are not recognised, mile distances are
read with the wrong unit, and invalid weight/reps rows are silently dropped.

## Behaviour

### Supersets

- Group rows by `superset_id`/workout/order, not by exercise name alone.
- Repeated exercise names in different supersets stay separate entries.
- A workout with no superset ids falls back to the existing name grouping.
- Preserve the Hevy set order and rest between sets where present.

### Measurements

- Recognise Hevy body-measurement sections: body weight, body fat, lean mass, and the
  circumference fields Hevy exports.
- Map to the existing measurement units; unknown fields are reported, not invented.
- Keep the existing `source` metadata? If not present, do not add a new field.

### Units and validation

- Miles in the export become kilometres in storage, with no double conversion.
- Invalid weight/reps rows are reported with sheet/row/count; valid rows still import.
- Unknown exercises keep the importer's existing fallback, never an arbitrary body part.

## Corner cases

- Same exercise twice in one superset; same name in consecutive non-superset sets.
- Superset ids missing, repeated, or reused across workouts.
- lb vs kg, miles vs km, blank weight, zero reps, seconds-only rows.
- Partial/malformed CSV, duplicate header, BOM, CRLF.
- Importing onto existing history; repeated import creates duplicates only as before.
- Preview/confirm flow and error copy in 25 locales.

## Impact

- `lib/import-csv.js`, `lib/import-hevy.js`, `lib/import-apps.js`, measurement mapping,
  unit conversion, import preview/error UI, history save path.
- No change to non-Hevy importers; shared parsers need regression tests.
- No new synced state except the imported workout/measurement data.

## Tests

- Fixture with two supersets sharing a name; exact entries/groups.
- Measurement fixture; units; unknown field.
- Miles; invalid rows report; valid rows preserved.
- Existing Hevy/Strong/FitNotes suites; locale source strings.
