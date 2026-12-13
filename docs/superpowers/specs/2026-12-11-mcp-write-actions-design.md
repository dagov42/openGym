# MCP write actions — design

Date: 2026-12-11  
Status: decisions recorded 2026-12-11; implemented 2026-12-13: confirmation/audit for every existing write, set_note, update_workout, update_equipment. Routine writes cover per-side, alternatives, phases and supersets; per-alternative plans, circuit metadata and plan undo remain a follow-up.
Related: [shared write contract](2026-12-11-write-actions-contract.md), [Coach write actions](2026-12-11-coach-write-actions-design.md),
upstream #116, #1585, #1257, #1363, #960/#310 (existing routine writes), and `docs/MCP_REMOTE.md`.

## 1. What MCP already writes

Verified in this checkout:

- `log_workout` (`mcp/src/write-tools.js`) — builds through `frontend/src/lib/log-workout.js`, checks
  duplicates, writes with `PUT /api/data`, 20 saves/hour/profile, no silent overwrite.
- `create_routine`, `update_routine`, `delete_routine` (`mcp/src/routine-tools.js`) — build through
  `frontend/src/lib/routine-write.js`, `dry_run` previews, `expected_revision` for exact edits,
  `confirm: true` + `expected_revision` for delete.
- `mcp/src/server.js` maps each tool to token scopes (`plans/apply`, `workouts/apply`), hides tools
  a scoped token cannot use, and marks destructive writes.
- Remote MCP (`docs/MCP_REMOTE.md`) is an optional container; scoped tokens are the only authority,
  every read/write goes through the API, and OAuth connectors get an ordinary revocable token.
- The local stdio server reads the data folder directly for reads and writes through the API when
  paired. It can be used without the app open.

What is missing:

- No notes write for a routine/exercise/workout.
- No equipment write (#116).
- Routine schema has no supersets, per-side sets, alternatives, phases, or set-level notes in its
  write surface (#1257/#1363/#1585); `log_workout` has some note support.
- No workout metadata/edit tool, no audit or undo for MCP writes.
- Preview/confirmation is a `dry_run` boolean, not a bound confirmation; a client can apply a
  different payload straight away.

## 2. Goals

- Extend the existing tools instead of adding one mega-tool.
- Every write is previewable and tied to the revision the user saw.
- A scoped token can only use tools and fields its categories allow.
- Notes and equipment become writable where the app already allows them.
- Routine writes preserve phases, alternatives, supersets, per-side, warm-ups and notes.
- A failed or stale write never partially lands.
- The same tool call is safe to retry (idempotency) and visible in a local audit.

## 3. Non-goals

- No binary media upload (photos, videos, exercise GIFs), no media deletion, no EXIF/paths.
- No auth/profile/passkey/token/integration writes.
- No completed-workout set corrections in v1; no workout delete in v1.
- No free-form state patch, no arbitrary JSON, no raw SQL.
- No background/autonomous writes; every call is a user turn.
- No new MCP server process; the stdio and HTTP transports keep the same tools.
- No new top-level sync state just for audit.

## 4. Tool surface for v1

Keep the four existing tools, extend their schemas, and add three focused tools:

| Tool | Status | Purpose |
|---|---|---|
| `log_workout` | existing | Log a described session; add set notes and preserve phases/alternatives |
| `create_routine` | existing | Create a routine; extend the exercise schema |
| `update_routine` | existing | Edit/append/reorder/schedule a routine; extend the schema |
| `delete_routine` | existing | Destructive, confirm + revision |
| `set_note` | new | Write a bounded note on a routine, exercise slot, workout, or day |
| `update_workout` | new | Change name/date/note of a workout; no set edits |
| `update_equipment` | new | Change the active profile's equipment/gym and report affected exercises |

No `add_media`, no `delete_workout`, no `finish_workout`, no `edit_workout_sets` in v1.

### 4.1 Routine exercise schema (extended)

Add to the existing exercise schema, all optional and bounded:

- `note` — already per-exercise, keep.
- `phase` — one of `mobility`, `work`, `accessory`, `cooldown`; only when the routine opts into
  phases, else omitted.
- `superset` — a group key + optional `name`, `rest_sec`, `gap_sec`, `circuit`; members must be
  adjacent and in one phase, and a group needs at least two members.
- `per_side` — `true` for a per-side set; not on cardio, not on a superset with cardio.
- `alternatives` — up to five catalogue exercise ids, never the primary; `choice: true` marks the
  slot as a choice. Own plans for alternatives are not writable in v1 (too much nested surface).
- `warmup` — the existing routine warm-up fields stay on the routine, not per exercise; a slot's
  own warm-up rows are not in v1 unless the existing schema already carries them.

`update_routine` keeps its whole-list semantics: an exercise id that stays keeps its hidden fields
unless the patch changes them. A removed exercise removes its slot; a reordered list is the new
order. A partial `add_exercises` appends.

### 4.2 `set_note`

```
set_note({ target: { kind: 'routine'|'exercise'|'workout'|'day', id, routine_id?, entry_index?, date? },
           text, expected_revision?, preview?, confirmation? })
```

- `text` bounded by the app's existing note limits; empty deletes the note.
- One note per target; it never creates a new routine/workout.
- A read-only token gets `notes: view`; a write needs the owning category at `apply`
  (`plans: apply` for routine/exercise, `workouts: apply` for workout, `notes: apply` only if
  approved as a separate category for day notes).
- A note write is visible in the diff and the audit, but never copied into the audit's text.

### 4.3 `update_workout`

```
update_workout({ workout_id, name?, date?, note?, expected_revision?, preview?, confirmation? })
```

- Metadata only: name, date, note. Date changes use the app's existing date rules (no future
  workout, no duplicate that the app would reject).
- Sets, PRs and completed entries are immutable here.
- No delete in v1; the app's own Delete + backup remains the path.
- A date change can move a workout between weeks/history; the diff says so.

### 4.4 `update_equipment`

```
update_equipment({ profile_id?, name?, equipment: [...], gym_id?, expected_revision?, preview?, confirmation? })
```

- Changes the active equipment profile (the same object Settings → Equipment edits).
- The preview lists exercises in the plan that become unavailable, and the write refuses to leave a
  routine with missing equipment unless the user accepts the warning explicitly.
- No body/health/identity fields; no gym-inventory deletion in v1.

## 5. Preview and confirmation

### 5.1 Existing `dry_run`

Keep `dry_run: true` as a preview for all plan tools. It returns the same `before`/`after`,
`warnings`, `revision`, and a `confirmation` id.

### 5.2 Confirmation

- The confirmation binds tool, payload hash, target, expected revision, profile uid and expiry.
- It is single-use and short-lived (5 minutes recommended).
- `apply` with a missing/expired/reused confirmation returns `needs_confirmation`, not a write.
- A preview is not an authorization: a headless client still needs a user turn and, for delete, a
  separate yes.
- The app may show the preview inline; the MCP client may show the JSON diff, but the contract is the
  same.

### 5.3 Revisions

- Existing `expected_revision` semantics stay; conflict = read again, never blind retry.
- For `update_routine` with no expected revision, the current retry-on-conflict rebuild is allowed
  only for additive changes. A destructive/removal change requires an exact revision.
- For `update_equipment`, an exact revision is required when equipment shrinks.

## 6. Permissions and scopes

| Tool | Required scope |
|---|---|
| `log_workout` | `workouts: apply` |
| `create_routine`/`update_routine`/`delete_routine` | `plans: apply` |
| `set_note` routine/exercise | `plans: apply` |
| `set_note` workout | `workouts: apply` |
| `set_note` day | `notes: apply` if added; otherwise no day-note write in v1 |
| `update_workout` | `workouts: apply` |
| `update_equipment` | `plans: apply` |
| Any read used to build a preview | the owning `view` scope |

A token with only `view` never gets write tools listed. The server rechecks scope on every write;
the MCP tool listing is convenience, not authorization.

## 7. Audit and undo

- Add a local audit entry per applied/refused AI write: time, operation, target, source, token name
  (not secret), revision, before/after hashes, confirmation result, short summary.
- Recommended storage: `DATA_DIR/audit-<uid>.jsonl` written by the API, append-only, bounded and
  rotated; local stdio MCP may append to a local file when it writes through a paired session. Do
  not add a synced state field.
- No prompts, note text, chat text, health data, media or secrets in the audit.
- v1 undo: plan edits can expose `revert_last_ai_write` only after the audit's before-hash is
  durable; if not, do not promise undo. Workout metadata undo (name/date/note) is safe; workout
  delete is not offered. Logged workouts are never undone by MCP.

## 8. Corner cases

| Case | Behaviour |
|---|---|
| Token expired/revoked mid-preview | Apply returns `forbidden`, nothing written; preview may still be shown |
| Profile changed since preview | `conflict`/`stale`, no retry; show new state |
| Token for another profile | Refuse, mention the uid check on stderr only, never echo tokens |
| Stdio server read data is stale | Write path reads the API's current document, not the cached read |
| Offline server | Typed `EAPI` error; nothing queued |
| Duplicate `create_routine` retry | Idempotency key returns the first routine |
| Two members of a superset in different phases | Refuse with the members and phase names |
| Alternatives point to the primary/missing/custom | Refuse or drop to no alternative; never write a self-backup |
| Phase set without routine `phases` | Refuse; suggest enabling phases first |
| Per-side cardio / per-side superset with cardio | Refuse |
| Note target gone | Refuse; do not recreate the exercise/workout |
| Note too long / control chars | Clamp/refuse per the app's note limit |
| Equipment shrink with planned exercises unavailable | Warn; require explicit confirmation |
| Weekday/date schedule change | Diff every added/removed day; delete-routine removes plan entries too |
| Archived routine | Only writable with explicit `include_archived` read; delete still confirms |
| Multiple routines same exercise | Target by routine id + slot index, not name |
| Completed workout with PRs | Metadata/note only; never rewrite sets/PRs |
| Media request | Refuse with "not supported; add it in the app" |
| Rate limit | 20 writes/hour/profile stays; dry-run doesn't consume a save |
| Audit write fails | The data write has already succeeded; report audit warning, never roll back silently |
| Older app reads new fields | Additive; unknown fields ignored; no migration |

## 9. Risks

| Risk | Severity | Mitigation |
|---|---|---|
| Prompt injection through a routine/note | High | Preview/confirm; scoped token; no secrets; destructive separate |
| Confirmation replay | High | TTL, one use, bound to payload+revision+profile |
| Stale preview overwrites new plans | High | Exact expected revision for destructive ops; conflict |
| Live workout race | High | Workout writes are metadata/notes only in v1; no set edits |
| Token scope confusion | High | Server rechecks; tool listing only convenience; tests per category |
| Notes leak into audit/model | Medium | Audit hashes/summaries only; bounded text; no prompts |
| Media path/size attacks | High | No media in v1 |
| Equipment shrink breaks plan | Medium | Preview lists affected exercises; explicit confirm |
| Superset/phase corruption | Medium | Validation; adjacency; one phase; tests |
| Duplicate writes | Medium | Idempotency key; existing duplicate check |
| Audit new file grows unbounded | Low | Rotate/bound; tests |

**Main blocker:** approval transport and audit/undo scope. Do not code until section 10 is answered.

## 10. Decisions

Recorded with the product owner on 2026-12-11:

1. **Approval:** short-lived confirmation id bound to tool, payload, target, revision, profile and
   expiry; `dry_run` remains the preview. A confirmation is single-use.
2. **V1 tools:** notes, equipment, supersets/per-side and workout metadata; no media, no workout
   delete, no completed-set edits.
3. **Equipment:** `update_equipment` is in v1; a shrinking equipment list warns which planned
   exercises become unavailable and requires explicit confirmation.
4. **Workout writes:** metadata/note only (`update_workout`), no delete/date-move of a completed
   workout's sets.
5. **Audit:** server-side append-only `audit-<uid>.jsonl`; no new sync field.
6. **Undo:** plan undo only after the audit is durable; no workout undo in v1.
7. **Scopes:** reuse `plans: apply` and `workouts: apply`; no `notes: apply` or separate equipment
   scope in v1.

Recommended defaults are now fixed. The remaining work is implementation and normal review.

## 11. Implementation plan

### Phase 0 — decisions

Answer section 10. No code.

### Phase 1 — contract and validation (3 days)

- Share the operation/diff/confirmation/idempotency types with Coach.
- Extend routine-write helpers for phase/alternatives/superset/per-side/notes.
- Pure tests for every validation and conflict path.

### Phase 2 — MCP tools (4–5 days)

- Extend `create_routine`/`update_routine` schemas; add `set_note`, `update_workout`,
  `update_equipment`.
- Confirmation store/signing, exact revisions, rate limit, audit.
- Tests: tools, scopes, conflicts, replay, idempotency, no-media refusals.

### Phase 3 — server and UI (3 days)

- API audit writer, confirmation verification, scope recheck.
- Diff renderer shared with Coach; warnings; Undo where promised.
- Tests: API, token categories, sync/backup, remote MCP.

### Phase 4 — UAT

- Token with plans/workouts apply; preview/apply a routine with phase/alternatives/superset; note;
  equipment; stale preview; revoked token; no media; audit/undo.
- Full frontend/API/MCP suite, build, docs.

### Out of scope

Media uploads, workout delete, set-level completed-workout edits, auth/profile writes, autonomous
writes.
