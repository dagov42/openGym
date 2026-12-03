# Weigh-in source labels and Coach exercise names in the app language

Status: agreed 2026-12-03 for the second upstream port echelon. Not implemented.
Upstream: issue #1647, PR #1578.

## Part A. Where a weigh-in came from

### Behaviour

- Every body-weight entry can say its source: Apple Health, Health Connect, CSV import, API/MCP,
  or typed in the app.
- The history/list shows a small source label, not a new permanent field on Home.
- Entries without a source (old data) show nothing rather than "unknown".
- Source survives export/import and sync; a later manual edit changes the value but not the
  original source unless the user typed a new value.

### Data and corner cases

- Add optional `src` to the existing body-weight entry; no new top-level `S` field.
- Old entries, imported entries with no source, duplicate Health writes, manual override,
  deletion, two devices, backup/restore.
- Do not confuse with measurement source; keep current measurement shape.

### Impact and tests

`lib/bodyweight.js`, import paths, Health/Health Connect, History/weight list, export, sync.
Tests: source mapping per importer, old entry, manual edit, round-trip.

## Part B. Coach exercise names

### Behaviour

- Coach suggestions, chat, review and payload labels use the exercise name in the page language
  (Russian, etc.), not the English catalogue name, while the stable id remains the key.
- If a translation is missing, fall back to the English name and never invent an id.
- User aliases and custom exercise names win over catalogue translation.
- The Coach prompt's canonical id/name mapping is unchanged; only the displayed/localised name
  changes.

### Corner cases

- Same exercise with different locale names across devices; custom exercise; alias; deleted
  exercise; untranslated name; RTL.
- Cached chat/review text, MCP payload, plan fingerprint; changing language mid-conversation.
- No new translation keys; use existing name translation.

### Impact and tests

- `coach-*`, `exerciseNameFor`/`exerciseNameText`, prompt payload, review text, MCP labels.
- Tests: Russian/English, alias, custom, missing translation, fingerprint stability.
