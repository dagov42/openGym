# Exercise Picker 2.0 — first group inventory (review draft)

Date: 2026-12-11  
Status: enabled by default (2026-12-11); the flat picker is the emergency opt-out.
Related spec: [2026-12-11-exercise-picker-2-design.md](2026-12-11-exercise-picker-2-design.md)

## Scope

12 groups, 68 members. These are the first high-frequency movements that cause the "40 rows" scan. Each group is a presentation family only: exercise IDs, history, progression, PRs and custom exercises are untouched.

The 12 Russian group labels and the 19 owner-supplied member names are approved on 2026-12-11 and are now implemented. The other 18 names stay unchanged. The 12 labels live in all 26 locale packs (8 new keys and 4 existing family keys, with Russian updated); the names live in `catalogue/i18n/ru.json` and the generated Russian name pack.

## Summary

| Group | Proposed Russian label | English label | Body part | Members |
|---|---|---|---|---|
| `seated-row` | **Тяга к поясу сидя** | Seated row | back | 5 |
| `bench-press` | **Жим лёжа** | Bench press | chest | 6 |
| `shoulder-press` | **Жим над головой** | Overhead press | shoulders | 7 |
| `lat-pulldown` | **Тяга верхнего блока** | Lat pulldown | back | 6 |
| `squat` | **Приседания** | Squat | upper legs | 7 |
| `deadlift` | **Становая тяга** | Deadlift | upper legs | 6 |
| `biceps-curl` | **Сгибания на бицепс** | Biceps curl | upper arms | 6 |
| `triceps-extension` | **Разгибания на трицепс** | Triceps extension | upper arms | 5 |
| `lateral-raise` | **Махи в стороны** | Lateral raise | shoulders | 4 |
| `leg-curl` | **Сгибания ног** | Leg curl | upper legs | 5 |
| `calf-raise` | **Подъёмы на носки** | Calf raise | lower legs | 6 |
| `lunge` | **Выпады** | Lunge | upper legs | 5 |

## Group details

### `seated-row` — Тяга к поясу сидя / Seated row

**Russian label:** Тяга к поясу сидя  
**Alternatives:** Тяга сидя; Горизонтальная тяга сидя  
**Body part:** back

Одна горизонтальная тяга к поясу: блок, рычаг, лента, канат, одной рукой. Это тот же слот, меняется только оборудование/хват.

| ID | English name | Russian name | Equipment |
|---|---|---|---|
| `0861` | cable seated row | Тяга сидя на блоке | cable |
| `1350` | lever seated row | Рычажная тяга сидя | leverage machine |
| `3896` | band seated row | Тяга сидя с резиновой лентой | band |
| `1323` | cable rope seated row | Тяга сидя на блоке с канатом | cable |
| `1205` | cable one arm twisting seated row | Тяга сидя на блоке одной рукой с поворотом | cable |

**Deliberately left out of this group:**
- `3848` seated row with towel — полотенце, bodyweight — не тот же нагрузочный профиль
- `0180` cable low seated row — низкая тяга, другой угол — отдельный вариант позже
- `2664` lever seated row (plate loaded) — plate-loaded дубль рычажной; можно добавить позже

### `bench-press` — Жим лёжа / Bench press

**Russian label:** Жим лёжа  
**Alternatives:** Жим от груди  
**Body part:** chest

Горизонтальный, наклонный и обратный наклон, штанга/гантели. Один жимовой слот; наклон меняет акцент, но не делает упражнение другим.

| ID | English name | Russian name | Equipment |
|---|---|---|---|
| `0025` | barbell bench press | Жим лёжа | barbell |
| `0289` | dumbbell bench press | Жим гантелей лежа на горизонтальной скамье | dumbbell |
| `0047` | barbell incline bench press | Жим штанги лёжа на наклонной скамье | barbell |
| `0314` | dumbbell incline bench press | жим гантелей на наклонной скамье | dumbbell |
| `0033` | barbell decline bench press | Жим штанги лёжа на скамье с отрицательным наклоном | barbell |
| `0301` | dumbbell decline bench press | жим гантелей на скамье с отрицательным наклоном | dumbbell |

**Deliberately left out of this group:**
- `0576` lever chest press — рычажный жим от груди — отдельная машина, не свободный жим
- `0030` barbell close-grip bench press — узкий хват — верх рук, не грудь
- `4070` barbell bench press with 1 board — доска/специальная техника — не базовый вариант

### `shoulder-press` — Жим над головой / Overhead press

**Russian label:** Жим над головой  
**Alternatives:** Вертикальный жим; Жим на плечи  
**Body part:** shoulders

Вертикальный жим: штанга/гантели/блок/рычаг/Смит, сидя/стоя. Один слот «жим над головой».

| ID | English name | Russian name | Equipment |
|---|---|---|---|
| `0091` | barbell seated overhead press | Жим штанги над головой сидя | barbell |
| `0405` | dumbbell seated shoulder press | Жим гантелей над головой сидя | dumbbell |
| `0219` | cable shoulder press | жим на блоке (плечи) | cable |
| `1454` | lever seated shoulder press | Рычажный жим над головой сидя | leverage machine |
| `0765` | smith seated shoulder press | Жим над головой сидя в тренажёре Смита | smith machine |
| `0426` | dumbbell standing overhead press | жим гантелей над головой стоя | dumbbell |
| `1162` | barbell standing military press | Армейский жим | barbell |

**Deliberately left out of this group:**
- `2137` dumbbell arnold press — Arnold press — ротация, отдельная техника; можно добавить как вариант после review
- `0404` dumbbell seated shoulder press (parallel grip) — параллельный хват — близкий вариант, но пока не включён
- `1456` barbell standing close grip military press — узкий хват — вариант, не обязательный в первом пилоте

### `lat-pulldown` — Тяга верхнего блока / Lat pulldown

**Russian label:** Тяга верхнего блока  
**Alternatives:** Вертикальная тяга; Тяга сверху  
**Body part:** back

Вертикальная тяга сверху: разные хваты и рычажная машина. Один слот для широчайших.

| ID | English name | Russian name | Equipment |
|---|---|---|---|
| `0198` | cable pulldown | тяга верхнего блока | cable |
| `2291` | cable wide grip lat pulldown | Тяга верхнего блока широким хватом | cable |
| `1047` | cable close grip front lat pulldown | Тяга верхнего блока к груди узким хватом | cable |
| `0245` | cable underhand pulldown | тяга верхнего блока обратным хватом | cable |
| `7583` | cable neutral grip lat pulldown | Тяга верхнего блока нейтральным хватом | cable |
| `0579` | lever front pulldown | тяга к груди на рычажном тренажёре | leverage machine |

**Deliberately left out of this group:**
- `0238` cable straight arm pulldown — прямые руки — изоляция, другой слот
- `5123` cable reverse grip pulldown — обратный хват — близкий вариант, добавить позже
- `0974` band close-grip pulldown — лента — можно, но первый пилот на блочных/рычажных

### `squat` — Приседания / Squat

**Russian label:** Приседания  
**Alternatives:** Присед  
**Body part:** upper legs

Присед как паттерн: штанга на плечах/груди, гантель, воздух, Смит, гакк. Широкое семейство, как выбрано в продуктовом решении.

| ID | English name | Russian name | Equipment |
|---|---|---|---|
| `3593` | barbell squat | Приседания со штангой на плечах | barbell |
| `0042` | barbell front squat | Приседания со штангой на груди | barbell |
| `1760` | dumbbell goblet squat | Гоблет-приседание с гантелью | dumbbell |
| `3948` | air squat | Воздушные приседания | body weight |
| `0770` | smith squat | Приседание в тренажёре Смита | smith machine |
| `0743` | sled hack squat | гакк-приседание в тренажёре-санях | sled machine |
| `0046` | barbell hack squat | Гакк-приседания со штангой | barbell |

**Deliberately left out of this group:**
- `1540` barbell squat to shoulder press — присед + жим — комбинированное движение
- `4362` barbell squat 2 sec hold — пауза 2 сек — темп-вариант, не отдельный слот
- `2950` lever belt squat — рычажный belt squat — можно добавить позже

### `deadlift` — Становая тяга / Deadlift

**Russian label:** Становая тяга  
**Alternatives:** Тяга с пола  
**Body part:** upper legs

Тяга с пола: классика, трап-гриф, сумо, RDL/stiff-leg. Один паттерн «поднять с пола».

| ID | English name | Russian name | Equipment |
|---|---|---|---|
| `0032` | barbell deadlift | Становая тяга | barbell |
| `0811` | trap bar deadlift | Становая тяга с трап-грифом | trap bar |
| `0117` | barbell sumo deadlift | становая тяга сумо со штангой | barbell |
| `0085` | barbell romanian deadlift | румынская тяга со штангой | barbell |
| `1543` | barbell stiff legged deadlift | Становая тяга на прямых ногах со штангой | barbell |
| `0116` | barbell straight leg deadlift | Становая тяга со штангой на прямых ногах | barbell |

**Deliberately left out of this group:**
- `1544` barbell wide stance stiff leg deadlift — широкая стойка — специализированная вариация
- `1532` barbell romanian deadlift from deficit — с подставки — специализированная вариация
- `4107` barbell sumo deadlift from blocks — сумо с блоков — специальная вариация

### `biceps-curl` — Сгибания на бицепс / Biceps curl

**Russian label:** Сгибания на бицепс  
**Alternatives:** Подъёмы на бицепс; Сгибания рук  
**Body part:** upper arms

Сгибание локтя на бицепс: штанга, гантели, блок, молот, скамья Скотта. Один слот для бицепса/плечевой.

| ID | English name | Russian name | Equipment |
|---|---|---|---|
| `0031` | barbell curl | Сгибание рук со штангой | barbell |
| `0294` | dumbbell biceps curl | сгибание на бицепс с гантелями | dumbbell |
| `0868` | cable curl | Подъём на бицепс через блок | cable |
| `0313` | dumbbell hammer curl | Сгибание рук с гантелями молотковым хватом | dumbbell |
| `0070` | barbell preacher curl | Сгибание рук на скамье Скотта | barbell |
| `0372` | dumbbell preacher curl | сгибание на бицепс с гантелями на скамье Скотта | dumbbell |

**Deliberately left out of this group:**
- `0297` dumbbell concentration curl — концентрация — другой сетап, можно добавить позже
- `0382` dumbbell reverse grip biceps curl — обратный хват — предплечье, не бицепс
- `2294` dumbbell zottman preacher curl — Zottman — комбинированная техника

### `triceps-extension` — Разгибания на трицепс / Triceps extension

**Russian label:** Разгибания на трицепс  
**Alternatives:** Разгибания рук  
**Body part:** upper arms

Разгибание локтя на трицепс: блок, канат, над головой, французский жим. Один слот.

| ID | English name | Russian name | Equipment |
|---|---|---|---|
| `0201` | cable pushdown | разгибание трицепса на блоке | cable |
| `0200` | cable pushdown (with rope attachment) | разгибание трицепса на блоке (с канатом) | cable |
| `0194` | cable overhead triceps extension (rope attachment) | разгибание трицепса на блоке над головой (с канатом) | cable |
| `0092` | barbell seated overhead triceps extension | Разгибание рук со штангой сидя из-за головы | barbell |
| `0060` | barbell lying triceps extension skull crusher | французский жим со штангой лёжа | barbell |

**Deliberately left out of this group:**
- `0018` assisted standing triceps extension (with towel) — полотенце/assisted — специфика
- `1771` bodyweight kneeling triceps extension — bodyweight — можно позже
- `1502` band pushdown — лента — можно позже

### `lateral-raise` — Махи в стороны / Lateral raise

**Russian label:** Махи в стороны  
**Alternatives:** Разведения в стороны; Подъёмы в стороны  
**Body part:** shoulders

Отведение плеча в сторону: гантели, блок, рычаг, сидя. Один слот для средней дельты.

| ID | English name | Russian name | Equipment |
|---|---|---|---|
| `0334` | dumbbell lateral raise | Подъем гантелей в стороны | dumbbell |
| `0178` | cable lateral raise | Подъём рук в стороны в кроссовере | cable |
| `0584` | lever lateral raise | махи в стороны на рычажном тренажёре | leverage machine |
| `0396` | dumbbell seated lateral raise | махи гантелями в стороны сидя | dumbbell |

**Deliberately left out of this group:**
- `0380` dumbbell rear lateral raise — задняя дельта — другой слот
- `0993` band reverse fly — reverse fly — задняя дельта

### `leg-curl` — Сгибания ног / Leg curl

**Russian label:** Сгибания ног  
**Alternatives:** Сгибания голени  
**Body part:** upper legs

Сгибание колена: лёжа/сидя/стоя, рычаг/лента/гантель. Один слот для задней поверхности бедра.

| ID | English name | Russian name | Equipment |
|---|---|---|---|
| `0586` | lever lying leg curl | сгибание ног лёжа на рычажном тренажёре | leverage machine |
| `0599` | lever seated leg curl | рычажное сгибание ног сидя | leverage machine |
| `4347` | lever standing leg curl | Рычажное сгибание ног стоя | leverage machine |
| `0911` | band lying leg curl | Сгибание ног лёжа с резиновой лентой | band |
| `6161` | dumbbell lying leg curl | Сгибание ног с гантелью лёжа | dumbbell |

**Deliberately left out of this group:**
- `0496` inverse leg curl (bench support) — inverse curl — bodyweight, другой паттерн
- `0569` leg curl (on stability ball) — фитбол — нестабильная опора, другой вариант
- `3415` assisted inverse leg curl — assisted inverse — другой паттерн

### `calf-raise` — Подъёмы на носки / Calf raise

**Russian label:** Подъёмы на носки  
**Alternatives:** Подъёмы на носках  
**Body part:** lower legs

Подъём на носки: стоя/сидя, bodyweight/рычаг/гантели/штанга. Один слот для икр.

| ID | English name | Russian name | Equipment |
|---|---|---|---|
| `3018` | standing calf raise | Подъём на носки стоя | body weight |
| `0284` | donkey calf raise | Подъем на носках стоя в наклоне | body weight |
| `0605` | lever standing calf raise | рычажный подъём на носки стоя | leverage machine |
| `0594` | lever seated calf raise | рычажный подъём на носки сидя | leverage machine |
| `0417` | dumbbell standing calf raise | подъём на носки с гантелями стоя | dumbbell |
| `1372` | barbell standing calf raise | Подъём на носки со штангой стоя | barbell |

**Deliberately left out of this group:**
- `1383` hack calf raise — гакк-подъём — можно добавить позже
- `1050` smith calf raise (with block) — Смит — можно добавить позже
- `1370` barbell floor calf raise — barbell floor — специфика

### `lunge` — Выпады / Lunge

**Russian label:** Выпады  
**Alternatives:** Выпады вперёд/назад  
**Body part:** upper legs

Выпад как шаговый паттерн: вперёд/назад/накрест, с гантелями/штангой. Один слот.

| ID | English name | Russian name | Equipment |
|---|---|---|---|
| `0336` | dumbbell lunge | выпад с гантелями | dumbbell |
| `0054` | barbell lunge | Выпады со штангой | barbell |
| `1460` | walking lunge | Шагающие выпады | body weight |
| `0676` | reverse lunge (leg kick) | выпад назад (с махом ногой) | body weight |
| `1510` | crossover reverse lunge | Обратный выпад накрест | body weight |

**Deliberately left out of this group:**
- `2290` dumbbell bulgarian split squat — болгарский — отдельный слот/группа, не смешивать
- `0781` split squat — split squat — статичная разножка, отдельная группа
- `4950` bodyweight forward lunge (smaller stance upright torso) — forward lunge variants — можно добавить позже

## Approved group labels

The following labels are approved:

| Group | Approved Russian label | Note |
|---|---|---|
| Seated row | **Тяга к поясу сидя** | chosen over «Тяга сидя» and «Горизонтальная тяга сидя» |
| Bench press | **Жим лёжа** | includes incline/decline in this inventory |
| Overhead press | **Жим над головой** | includes seated and standing |
| Lat pulldown | **Тяга верхнего блока** | chosen over «Вертикальная тяга» |
| Squat | **Приседания** | broad family |
| Deadlift | **Становая тяга** | conventional, sumo, trap bar, RDL, stiff-leg |
| Biceps curl | **Сгибания на бицепс** | includes hammer and preacher |
| Triceps extension | **Разгибания на трицепс** | includes pushdown and overhead |
| Lateral raise | **Махи в стороны** | chosen over «Разведения в стороны» |
| Leg curl | **Сгибания ног** | paired with «Разгибания ног» |
| Calf raise | **Подъёмы на носки** | chosen over «Подъёмы на носках» |
| Lunge | **Выпады** | forward/reverse/walking, not Bulgarian |

## Final approved Russian member wording

These 19 names are approved. They are normalized to sentence case and `ё`; trailing periods from
the owner message are omitted, as catalogue names have none. `0868` is translated rather than left
as `cable curl`.

| ID | English name | Final Russian name |
|---|---|---|
| `0861` | cable seated row | Тяга блока сидя |
| `1350` | lever seated row | Тяга сидя в рычажном тренажёре |
| `3896` | band seated row | Тяга резиновой ленты сидя |
| `1323` | cable rope seated row | Тяга блока с канатом |
| `1205` | cable one arm twisting seated row | Тяга нижнего блока одной рукой с поворотом |
| `0289` | dumbbell bench press | Жим гантелей лёжа |
| `0219` | cable shoulder press | Жим на плечи в кроссовере |
| `1454` | lever seated shoulder press | Жим на плечи сидя в рычажном тренажёре |
| `0031` | barbell curl | Подъём штанги на бицепс |
| `0294` | dumbbell biceps curl | Подъём гантели на бицепс |
| `0868` | cable curl | Подъём на бицепс на блоке |
| `4347` | lever standing leg curl | Сгибание ног стоя в рычажном тренажёре |
| `0599` | lever seated leg curl | Сгибание ног сидя в рычажном тренажёре |
| `0911` | band lying leg curl | Сгибание ног лёжа с резиновой лентой |
| `6161` | dumbbell lying leg curl | Сгибание ног лёжа с гантелью |
| `0605` | lever standing calf raise | Подъём на носки стоя в рычажном тренажёре |
| `0594` | lever seated calf raise | Подъём на носки сидя в рычажном тренажёре |
| `0417` | dumbbell standing calf raise | Подъём на носки стоя с гантелями |
| `1372` | barbell standing calf raise | Подъём на носки стоя со штангой |

## Deliberately unchanged

The other 18 names from the earlier cleanup proposal stay as they are for this feature:

`0060`, `0117`, `0194`, `0198`, `0200`, `0201`, `0245`, `0284`, `0301`, `0314`, `0334`, `0372`,
`0426`, `0579`, `0584`, `0586`, `0676`, `0743`.

A later translation pass may normalize them; do not apply the earlier proposal silently.

## Decisions recorded

- 12 groups, 68 members; membership stays as in this document.
- Group labels approved (see above).
- 19 Russian member names above are approved and normalized.
- `0868` uses the Russian «Подъём на бицепс на блоке».
- The other 18 member names are untouched.
- Deadlift keeps 6 members: conventional, sumo, trap bar, RDL, stiff-leg, straight-leg.
- Incline/decline stay in «Жим лёжа»; hammer/preacher stay in «Сгибания на бицепс».
- The first group IDs were checked: no missing IDs, no duplicates, body part matches.

## Status and follow-ups

Enabled by default. UAT on 25069PTEBG (Android 16) covered all 12 groups, Russian and English
queries, exact-hit ordering, body-part and equipment filters, list/cards, empty state, guided
warm-up, swap, backups and variant selection. The device build without `VITE_EXERCISE_GROUPS`
shows the grouped picker, so the default path is verified.

Follow-ups, not blockers:

1. Native-speaker review of the 25 non-Russian label sets; the language QA pass found and fixed
   the obvious semantic issues, but it is not a substitute for a native reviewer.
2. Grow the taxonomy beyond these 12 families when real use asks for it.
3. Keep the flat picker as the emergency escape hatch and regression fixture; do not delete it
   without a separate decision.
