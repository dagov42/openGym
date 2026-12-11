# Exercise Picker 2.0 — design

Date: 2026-12-11  
Status: product/UX decisions recorded 2026-12-11. The only remaining gate is the reviewed first
group inventory; no UI implementation starts before it.  
Related: upstream #1926 (grouped variants), #1140 (exercise facets), #1141 (commonality ranking),
#40/#468 (replace/merge), #930 (start picker), the current `ExercisePicker` in `sheets.jsx`.

## 1. Problem

The catalogue has 5,632 built-in exercises. A search for "seated row" returns a long list of
variants that differ by equipment, grip, side and posture. Users have to read nearly identical
names to find the one they performed. The current picker already buys speed through body-part,
equipment, type, favourite, chosen, gym and same-muscle filters, but the **list itself has no
concept of a movement family**.

Evidence:

- #1926: "one seated row instead of 40"; the author explicitly keeps exercise IDs and progression
  separate, asks for group keys generated in the catalogue, and wants no big-bang rewrite.
- #1140: facets and single/dual-limb modifiers; comments argue for a base movement plus modifiers.
- #1141: common movements should rank first without telemetry.
- #40/#468: replacing an exercise and merging custom exercises are adjacent pain points.
- The current picker's own UX is already dense (`sheets.jsx`): filters, swaps, backups, favourites,
  chosen, gym availability and a 50-row incremental reveal.

## 2. Goals

- Make the common movement easy to find without knowing the exact catalogue name.
- Keep every exercise ID, its history, progression, PR, units and custom data untouched.
- Keep a one-tap path for people who know the exact exercise.
- Make the group expandable in place; choosing a variant remains an explicit action.
- Work offline and from the bundled catalogue; no telemetry and no server ranking.
- Make the data model reviewable and testable; ungrouped exercises render exactly as today.

## 3. Non-goals

- No merge or rewrite of exercise IDs.
- No automatic derivation from names alone (stretches, holds and machine variants are ambiguous).
- No change to progression, PR, 1RM, history or sync formats.
- No social/commonality signal from usage (there is no telemetry).
- No global catalogue redesign in the same release.
- No automatic addition of a guessed "default" variant; a group is not a one-tap add.

## 4. Current picker baseline

`ExercisePicker` already has:

- body parts, categories, equipment, favourites, chosen, same-muscle and gym filters;
- `ids` restriction for constrained pickers (guided warm-up);
- `like` for swap/replace and suggested substitutes;
- `backups` for a routine slot's planned substitutes;
- `askCoach`;
- quick-add `+`/swap action and row tap for the config sheet;
- `exerciseView` cards/list and incremental 50-row reveal;
- custom exercises first and merged exercises hidden;
- fuzzy search, aliases, brand search and similar-exercise fallback.

Any grouping must preserve these behaviours rather than replace them.

## 5. Proposed model

### 5.1 Group taxonomy

A **group** is a presentation-only family of exercises that are reasonable alternatives for the
same training slot. It is not an exercise, not a progression target, and never gets a new
synthetic ID.

Initial groups should be curated, not generated from the name:

- `seated row`: cable / lever / band / dumbbell / wide / rope / single-arm, etc.;
- `bench press`: barbell / dumbbell / incline / decline / machine;
- `squat`: barbell / front / goblet / hack / Smith / belt;
- `pulldown`, `shoulder press`, `lateral raise`, `biceps curl`, `triceps extension`,
  `leg curl`, `calf raise`, `lunge`, `deadlift`, `pull-up`/`chin-up` where the family is clear;
- do **not** group unrelated movements: bench press ≠ bench dip, leg press ≠ calf press,
  Romanian deadlift ≠ conventional deadlift if the app treats them as distinct patterns,
  stretching/holds stay flat unless deliberately curated.

Rules for a group:

- at least two visible variants;
- same body part and exercise category;
- variants are substitutable with a meaningful equipment/grip/posture difference;
- no group that mixes a compound with an isolation movement;
- a variant belongs to at most one group;
- custom exercises are never included;
- ungrouped exercises stay flat;
- a group of one behaves as an ordinary row and is not rendered as a group.

### 5.2 Data storage

Recommended: a curated `catalogue/groups.json` (source of truth), not edits to 5,632 exercise
files.

```json
{
  "version": 1,
  "groups": [
    {
      "id": "seated-row",
      "label": "Seated row",
      "bodyPart": "back",
      "variants": ["0861", "0862", "..."],
      "order": 10
    }
  ]
}
```

`scripts/catalogue/build.mjs` validates and emits compact maps used by the picker:

- `EXGROUP[id] = groupId`;
- `EXGROUPS[groupId] = { id, label, bodyPart, variants, order }`;
- `EXGROUP_ORDER` for stable rendering.

Validation in CI:

- every id exists and is a built-in exercise;
- no duplicate membership, no group with a missing/duplicate id;
- group has at least 2 visible variants;
- body part is consistent with every member;
- label is a source string present in every locale pack;
- a new ungrouped exercise is allowed and falls back flat;
- removing/merging an exercise updates the group; a group that drops below two disappears.

No new state in `S`, no sync field, no migration of history.

### 5.3 Group label and variant rows

- The group row shows the family label, the number of variants and a chevron.
- Expanded variants show the full exercise name (not a guessed stripped name), plus the current
  equipment/muscle subtitle. This avoids a second naming taxonomy.
- A variant can show an optional short chip for the differentiator (equipment/grip/side) only if
  it is already a catalogue field; do not invent labels from the name.
- Group labels are translated source strings; if a locale lacks one, the build fails rather than
  showing a raw key.

### 5.4 Ranking

No telemetry. A deterministic order:

1. exact/strong search match;
2. favourite variants (group marked if any variant is favourite);
3. chosen/used variants (group marked, not auto-expanded);
4. curated `order` (common movements first);
5. body part/equipment/name tie-break.

`commonality` is a curated field, not usage data (#1141).

## 6. UX

### 6.1 Default list

Recommended: **collapsed groups** by default, with an explicit `Show all variants` or expand
control. This is the only way to remove the 40-row scan. A group row is a disclosure, not an add
button.

Exception: a search for an exact variant, a single favourite, a backup, or a constrained `ids`
list should surface exact rows, not force a group expansion.

### 6.2 Search

- Generic query ("row", "seated row") returns matching groups and matching flat exercises.
- Variant-specific query ("rope seated row", "single-arm") finds the variant and expands its group
  in place, scrolled to the match.
- Exact variant results should be visible before or alongside the group, so users who know the
  name do not pay a second tap.
- Search clears expansion state.
- Result count should say both: `12 exercises in 4 groups` (or at least not claim that 4 groups
  are 12 results).
- Typo/similar fallback continues to search variant names.

### 6.3 Filters and modes

- Body part: only groups whose members share that body part.
- Equipment: groups with at least one matching variant; when the filter is active, show matching
  variants (auto-expand or a clear group count); hidden variants under "show all equipment".
- Category: same rule as equipment.
- Favourites/Chosen: exact rows first; groups marked with a star/count but not auto-expanded.
- Same muscle/swap: suggested substitutes and backups stay exact rows above groups; groups can
  still be browsed below.
- `ids` (guided warm-up): flat exact list, grouping disabled. The list is already constrained and
  grouping would add a second decision.
- `backups`: exact planned backups first; grouping below.
- `byMuscle`: unchanged; it is a different explorer.
- Gym unavailable: hide a group when all variants are unavailable; when some are available, default
  to available variants and show a count of hidden ones; `Show all equipment` reveals them.
- Custom exercise: always exact, never grouped; if its name matches a group, show it first as the
  user's own exercise.
- Merged/hidden exercise: excluded; group counts and labels must not point to it.

### 6.4 Quick actions

- Group row: expand/collapse only.
- Variant row tap: opens the existing config sheet, exactly as today.
- Variant quick-add (`+`/swap): commits that exact variant.
- No "add the first variant" shortcut on a group; ambiguity is worse than one tap.
- A long group keeps the existing incremental reveal within the expanded list.

### 6.5 Accessibility and mobile

- Group row is a button with `aria-expanded`, `aria-controls` and a label that includes the count.
- Expanding moves focus to the first variant or preserves it on the group? Product decision;
  recommended: keep focus on the group and announce the expanded count, so keyboard users do not
  jump unexpectedly.
- Variant list has a list role; quick-add buttons have specific labels.
- On mobile the sheet keeps the search field fixed, the list scrolls, and expansion does not reset
  the scroll to an unexpected place.
- Touch targets unchanged; group row and variant row both at least the current row height.
- RTL: chevron direction and inline expansion follow document direction.

## 7. Corner cases

| Case | Required behaviour |
|---|---|
| Group has one visible member | Render as a flat row, no disclosure |
| Group has zero visible members | Hide it; do not show an empty group |
| All members unavailable at the gym | Hide; the hidden-count line explains it |
| Some members unavailable | Show available variants by default; count the hidden ones |
| Favourite inside a group | Group shows a star; favourite exact row remains in favourites |
| Chosen/used variant inside a group | Group shows the chosen badge; do not auto-add |
| Custom exercise with same name | Custom row first; never merge or hide it |
| Exercise merged/removed from catalogue | Remove from group; group below two disappears |
| Alias id from an old plan/import | Resolve to canonical exercise; never create a second group entry |
| Search exact variant | Expand its group and show the exact row; one tap to add |
| Search generic term | Groups plus matching flat exercises; count both |
| Search typo/similar | Search variant names too; fallback remains |
| Brand search | Match variants and group labels; brand chip still shown |
| Body-part/category filter | Only groups with matching members; no dead-end |
| Equipment filter | Matching variants, not the entire group's equipment range |
| `ids` picker | Flat exact list; grouping disabled |
| `backups`/swap | Exact backups/suggestions above; groups below |
| `like` same-muscle | Suggested substitutes exact; groups not hidden |
| `askCoach` | Unchanged; no grouping in the Coach's own sheet |
| List/cards view | Group row and variant grid/list layout both work |
| Incremental 50 rows | Group/expanded count must not reset unexpectedly |
| Sheet reopen | Expansion state may reset; no stored state |
| Custom rename/delete | Custom remains exact; group never owns it |
| New catalogue exercise ungrouped | Renders flat; no migration |
| Group data invalid | Build fails, not a runtime fallback to a broken group |
| Locale missing group label | Build/locale check fails; no raw key |
| RTL | Chevron/expansion correct; no text clipping |
| Screen reader | Expanded/collapsed and count announced once |
| Rapid double tap | No duplicate add; group toggles once |

## 8. Risks and blockers

| Risk | Severity | Mitigation |
|---|---|---|
| Curating a correct taxonomy is manual work | High | Start with 10–20 high-frequency groups; ungrouped stays flat; review with real users |
| Grouping movements that are not interchangeable | High | Explicit inclusion rules; review pass; no automatic name derivation |
| A second tap slows exact users | High | Search exact variants first; favourites/recent/backups flat; group row never adds |
| Search becomes ambiguous | Medium | Show groups and exact variants; count both; auto-expand on exact hit |
| Too many group labels to translate | Medium | Reuse canonical movement labels; all 26 packs; check in CI |
| Hiding a useful variant | Medium | `Show all`, filters, counts, search; no group deletion of IDs |
| Data drift between groups and catalogue | Medium | Build validation + CI; IDs only, no synthetic exercise |
| Filter interaction becomes confusing | Medium | One rule: filters select variants, groups are only containers |
| Performance regression on 5,632 rows | Low | Precomputed maps; no per-render grouping |
| Existing picker regressions | High | Characterization tests around current filters/search/swap/ids/gym |
| Accessibility regression | Medium | Disclosure pattern, focus tests, screen-reader labels |

**Main blocker:** the group taxonomy is a product decision, not an algorithm. Without a reviewed
list of groups, the feature should not ship.

## 9. Decisions

### Resolved with the product owner (2026-12-11)

1. **Granularity:** broad movement families. One `Seated row` covers cable, lever, band,
   dumbbell, wide, rope and single-arm variants when the movement is the same training slot.
2. **Default state:** collapsed groups in the general browser. A group is a disclosure, never a
   quick-add.
3. **Search:** a query that matches a variant shows the exact variant above the group and expands
   the group in place. Generic queries show matching groups and flat exercises.
4. **Fast paths:** favourites, recent, backups and Chosen variants appear as exact rows above
   groups; a group only carries a marker/count.
5. **Filters:** an active equipment/body-part filter expands groups to the matching variants; the
   group is not left collapsed with a hidden answer.
6. **Special modes:** `ids` (guided warm-up), `backups` and swap suggestions stay flat exact lists;
   grouping is only for the general All-exercises browser.
7. **Labels:** dedicated translated family labels, one source string per group, present in all 26
   locale packs.
8. **Group size:** no hard cap. Very large groups rely on search/facets inside the expansion; a
   later iteration may add splitting if real use shows it is needed.

Engineering defaults that follow from these decisions (not open product questions):

- curated `catalogue/groups.json` is the source of truth, not a `group` field on 5,632 files;
- custom exercises are never grouped;
- no synthetic exercise or ID merge;
- group labels are validated in every locale;
- the group row expands only; the variant row keeps the current config/add behaviour.

### Remaining open item

The concrete first group inventory still needs review. The first 10–20 should cover the movements
that actually cause the 40-row scan: row, bench press, shoulder press, pulldown, squat, deadlift,
curl, triceps extension, lateral raise, leg curl, calf raise, lunge. Each proposed group needs:

- the exact member IDs;
- the family label and body part;
- why the variants are substitutable;
- the order/commonality;
- any variant deliberately left out.

No UI implementation starts until that list is reviewed and added to the spec or a companion
document.

## 10. Acceptance and tests

Pure tests:

- group reference integrity: every id exists, no duplicate/conflicting membership;
- group of one is hidden/flat; group with no available member is hidden;
- group search matches labels and variant names;
- exact variant query expands the right group;
- favourites/chosen/custom/merged/alias cases;
- filters never produce an empty dead-end;
- `ids`/backups/swap modes remain flat/exact;
- group order deterministic across catalogue order.

Component/UX tests:

- disclosure open/close, `aria-expanded`, count, focus;
- quick-add on a variant commits the exact ID;
- group row never adds;
- list/cards, narrow screen, keyboard;
- scroll position and expanded state after search/filter;
- no duplicate click.
- performance with 5,632 exercises.

Manual/browser:

- exact exercise known by name still one tap to config and one tap to add;
- generic search "row" finds the intended family quickly;
- a variant hidden by gym filter is discoverable via `Show all`;
- swap/guided warm-up flows unchanged;
- screen-reader pass on iOS/Android.

## 11. Rollout

1. Curate 10–20 high-frequency groups; add validation only (no UI).
2. Add a feature flag (local setting or build flag) and a read-only expanded/collapsed prototype.
3. Ship behind the flag for feedback; keep current flat list as the default.
4. Enable by default only after the taxonomy and exact-search path are accepted.
5. Add groups gradually; never rewrite IDs or history.

## 12. References

- upstream #1926, #1140, #1141, #40, #468, #930;
- `frontend/src/sheets.jsx` (`ExercisePicker`, `exercisePicker`);
- `frontend/src/lib/exercises.js` (`CATALOGUE`, `EXIDX`, `allExercises`, search);
- `scripts/catalogue/build.mjs`, `catalogue/README.md`, `catalogue/exercises/*.json`;
- `frontend/src/lib/i18n-core.js` and locale packs.
