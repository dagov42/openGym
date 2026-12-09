# openGym 1.4.13

**Release date:** 9 December 2026  
**Version:** `1.4.13`  
**Android versionCode:** `20055`  
**APK:** `openGym-1.4.13.apk` (Standard, 180 px animations built in)

This release is a quality pass over training, the plan editor, units and translations. It fixes
the remaining P0 training bugs, adds 436 static stretches as timed holds, rest presets, plan-aware
supersets, one-tap finish extras and a fully translated What's New sheet.

## Highlights

- Bands now count as load: a heavier band with fewer reps is progress, not a step down.
- The RIR sheet keeps its action area still, so the + button no longer jumps under Done.
- A timed per-side hold starts the other side after its switch rest.
- Rotation Stats count the whole planned loop, not only the segment that is running.
- 436 static stretches now open as 3 × 30 second holds; dynamic stretches stay on reps.
- Rest presets: Strength 3:00, Hypertrophy 1:30, Conditioning 1:00, or Custom.
- During a planned workout, an exercise can be added to the workout and its routine together.
- A superset made in a live workout is saved back to adjacent routine slots.
- The finish screen suggests exercises you often add and adds one with a tap.
- Weight units and short durations follow the language: кг, 15 с, «Доп. (кг)», «Вес (кг)».
- What's New now follows the app or system language and is translated into all 25 locales.

## Fixes and details

- Training: band trends, RIR layout, per-side timed holds, rotation planned muscle volume.
- Plan: adding with a routine, superset grouping, editor load labels in the selected unit.
- Catalogue: the 436 static holds from upstream #1537; the seven per-side stretches keep their
  side flag.
- Settings: rest presets write the existing rest value; an exercise's own rest still wins.
- Finish: Continue workout in the Finish sheet; a cheer line and up to three recent extras.
- Language: seconds suffix, load labels, plan lines and the What's New sheet are localized.
- Tests: full frontend suite, API suite and production build.

## По-русски

Этот релиз закрывает оставшиеся P0-баги тренировок, добавляет 436 статических растяжек,
пресеты отдыха, сохранение суперсетов в плане, быстрые дополнительные упражнения на финише и
полностью переводит «Что нового».

### Главное

- Резина теперь считается нагрузкой: более тяжёлая резина с меньшим числом повторов это прогресс,
  а не шаг назад.
- Лист RIR держит блок действий на месте, поэтому кнопка «+» больше не прыгает под Done.
- Timed-упражнение на каждую сторону само запускает вторую сторону после перерыва.
- Stats для rotation считает весь запланированный цикл, а не только текущий сегмент.
- 436 статических растяжек открываются как удержания 3 × 30 секунд; динамические остаются в
  повторах.
- Пресеты отдыха: сила 3:00, гипертрофия 1:30, кондиция 1:00 или свой вариант.
- В запланированной тренировке упражнение можно добавить сразу в тренировку и в рутину.
- Суперсет, собранный в тренировке, сохраняется в соседних слотах рутины.
- Финишный экран предлагает упражнения, которые вы часто добавляете, и добавляет одно нажатием.
- Единицы веса и короткие длительности переводятся: кг, 15 с, «Доп. (кг)», «Вес (кг)».
- «Что нового» следует языку приложения или системы и переведено на все 25 языков.

### Исправления и детали

- Тренировка: тренды резины, вёрстка RIR, per-side таймеры, объём мышц для rotation.
- План: добавление в рутину, группировка суперсетов, подписи веса в редакторе в выбранной
  единице.
- Каталог: 436 статических удержаний из upstream #1537; семь наших per-side растяжек сохранили
  флаг стороны.
- Настройки: пресеты отдыха пишут существующий rest; собственный отдых упражнения важнее.
- Финиш: «Продолжить тренировку» в листе Finish, строка поддержки и до трёх частых дополнений.
- Язык: суффикс секунд, подписи веса, строки плана и «Что нового» переведены.
- Проверки: полный frontend suite, API suite и production build.

## Install

This is the **fork-signed Standard APK**, built from the `dagov42/openGym` tree on top of upstream
`v1.4.6` plus the fork work. It is signed with the same local fork key as the previous fork
releases, so it installs over them and keeps the data.

- If you are coming from the **official** openGym app, Android will refuse the APK because the
  signing key differs. Export a backup, uninstall the official app, install this APK and restore
  the backup.
- The APK has 180 px animations built in. Plus/HD variants are not part of this release.
- SHA-256: `80abeea34e3ff662feebd527b4bd14010b74b21b5d4d9d58ce8e2c442bc886c8`

## Verification

- Frontend: full suite and production build.
- API: full suite.
- Android: release build, signature check and install test on a phone.
- Release check and release-assets check.
