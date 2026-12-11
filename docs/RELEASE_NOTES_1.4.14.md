# openGym 1.4.14

**Release date:** 11 December 2026
**Version:** `1.4.14`
**Android versionCode:** `20056`
**APK:** `openGym-1.4.14.apk` (Standard, 180 px animations built in)
**SHA-256:** `41dde2c4fe638401bf32651c1a5b63945d8f6f97bb20a66dd2349589bdf78ff2`

This is a large training and planning release. It adds guided warm-ups, fixed-weight warm-up rows,
exercise goals, routine alternatives and ordered training phases, then finishes the data and
language work that had accumulated in the fork: Japanese and Chinese, Hevy links, skills, RENPHO,
and a grouped exercise picker that is now the default.

## Highlights

- **Choose the exercise, not the machine:** a routine slot can be a choice with one to five
  alternatives, picked on demand in the workout and switched back in one tap.
- **Structure the session:** Mobility, Work, Accessory and Cooldown phases with Skip/Resume, while
  warm-up sets stay their own thing.
- **Prepare properly:** a guided warm-up before the working sets, and fixed weights on your own
  warm-up rows.
- **Know where you are going:** exercise goals with a target date, progress and repeat history.
- **Find the right variation:** the exercise picker groups 12 movement families by default.
- **Use the app in more languages:** Japanese UI and the complete Simplified and Traditional
  Chinese catalogue, next to the existing packs.

## Training and planning

- **Guided warm-up:** a routine can carry a warm-up block before its working sets. Choose the
  movements, edit their order and time or reps, or ask for suggestions from the routine's muscles.
  The workout plays each movement with its animation and timer, and can skip one movement or the
  whole preparation.
- **Fixed-weight warm-up rows:** your own warm-up rows can carry a fixed weight. It stays when the
  work weight, the day or the gym changes; a row can still be a share of the work weight or the
  bare bar.
- **Routine alternatives:** keep a primary and one to five alternatives in a slot. The workout
  offers them first, marks the primary as Default, and switching back is one tap. A chosen
  alternative changes the current session only; the routine is not rewritten.
- **Session phases:** organise whole exercises into Mobility, Work, Accessory and Cooldown. Work is
  mandatory; the others can be added, removed and ordered. The workout shows the phase and its
  progress, and Skip/Resume applies to the current phase. Mobility and Cooldown stay out of volume,
  PRs, progression and fatigue; Accessory counts as full training work.
- **Exercise goals:** set a target weight, reps or hold for one exercise, with a target date and a
  3, 6 or 12 month horizon. Goals show progress from the first qualifying session, repeat history
  and a compact or normal list, and follow the app language.
- **Modular screens:** Body, Motivation and Strength levels unfold into their parts, with an
  Exercise settings module for progression, plates, set types and units.

## Progress, data and languages

- **Japanese UI:** a complete Japanese locale, including exercise names and catalogue text, with
  the language picker and What's New following it.
- **Chinese catalogue:** instructions and descriptions for the Simplified and Traditional
  catalogues, with the Traditional pack using Simplified where its own text is missing.
- **Hevy links:** the API import now keeps routine links, routine folders, body measurements and
  the muscles and equipment of custom exercises. A unit mismatch between Hevy and openGym is
  called out.
- **Skills and ladders:** 244 bodyweight skills across 37 branches, earned from logged sets or
  marked by hand. Summary, list, body-map and tree views; a branch can be trained as a ladder,
  holds included.
- **RENPHO Health:** connect RENPHO on the server and its scale readings arrive every few hours,
  kept separately from the profile. Body measurements shows body composition and segmental
  analysis read-only.
- **Grouped picker:** 12 movement families (Seated row, Bench press, Overhead press, Lat pulldown,
  Squat, Deadlift, Biceps curl, Triceps extension, Lateral raise, Leg curl, Calf raise, Lunge) lead
  the picker by default. `VITE_EXERCISE_GROUPS=0` or `?groups=0` restores the flat list.

## Fixes and details

- Session phases keep flat routines unchanged and never mix the entry phase with the set-level
  warm-up phase.
- Alternatives preserve their own plans locally; plan sharing keeps catalogue alternatives and
  drops custom ones, as before.
- All new interface strings are translated in the 26 locale packs; the full frontend, API and MCP
  suites and the production build are green.

## По-русски

Это большой релиз по тренировкам и планированию. В нём появились пошаговая разминка, фиксированный
вес собственных разминочных строк, цели по упражнениям, альтернативы в слотах рутины и фазы
тренировки. Затем завершена работа по данным и языкам: японский интерфейс, китайский каталог,
связи Hevy, навыки, RENPHO и группировка упражнений в пикере, которая теперь включена по умолчанию.

### Главное

- **Выбирайте упражнение, а не тренажёр:** слот рутины может быть выбором из основного упражнения
  и 1–5 альтернатив. Альтернатива выбирается по требованию в тренировке и возвращается одним
  нажатием.
- **Структурируйте тренировку:** фазы Mobility, Work, Accessory и Cooldown с пропуском и возвратом,
  при этом разминочные подходы остаются отдельными.
- **Готовьтесь правильно:** пошаговая разминка перед рабочими подходами и фиксированный вес
  собственных разминочных строк.
- **Видьте цель:** цели по упражнениям с датой, прогрессом и историей повторов.
- **Находите нужную вариацию:** пикер группирует 12 семейств движений по умолчанию.
- **Больше языков:** японский интерфейс и полный упрощённый и традиционный китайский каталог
  рядом с существующими пакетами.

### Тренировка и план

- **Пошаговая разминка:** в рутине может быть блок разминки перед рабочими подходами. Выберите
  движения, измените порядок, время или повторы или попросите подсказки по мышцам рутины.
  В тренировке показываются анимация и таймер каждого движения, можно пропустить одно движение
  или всю разминку.
- **Фиксированный вес разминки:** собственные разминочные строки могут иметь фиксированный вес.
  Он не пересчитывается от рабочего веса и переживает лёгкий день, редактирование веса и смену
  зала; строка также может оставаться долей рабочего веса или пустым грифом.
- **Альтернативы в рутине:** основное упражнение и 1–5 альтернатив в слоте. В тренировке они
  предлагаются первыми, основное отмечено как Default, возврат к нему одним нажатием. Выбранная
  альтернатива меняет только текущую сессию, рутина не перезаписывается.
- **Фазы тренировки:** целые упражнения в фазах Mobility, Work, Accessory и Cooldown. Work
  обязательна, остальные добавляются, удаляются и меняют порядок. В тренировке видны фаза и её
  прогресс, Skip/Resume действует на текущую фазу. Mobility и Cooldown не входят в объём, рекорды,
  прогрессию и усталость; Accessory считается полноценной тренировочной работой.
- **Цели по упражнениям:** целевой вес, повторы или удержание для упражнения, дата цели и горизонт
  3, 6 или 12 месяцев. Цель показывает прогресс от первой подходящей сессии, историю повторов и
  компактный или обычный список, переводится вместе с приложением.
- **Модульные экраны:** Body, Motivation и Strength levels раскрываются на части, плюс модуль
  Exercise settings для прогрессии, блинов, типов подходов и единиц.

### Прогресс, данные и языки

- **Японский интерфейс:** полный японский locale, включая названия упражнений и текст каталога;
  выбор языка и «Что нового» следуют за ним.
- **Китайский каталог:** инструкции и описания для упрощённого и традиционного каталогов; там, где
  нет традиционного текста, используется упрощённый.
- **Связи Hevy:** импорт через API сохраняет привязку тренировок к рутинам, папки рутин, измерения
  тела и мышцы/оборудование своих упражнений. Несовпадение единиц Hevy и openGym показывается
  отдельно.
- **Навыки и лестницы:** 244 навыка с весом тела в 37 ветках, получение из логов или вручную.
  Обзор, список, карта тела и дерево; ветку можно тренировать как ladder, включая удержания.
- **RENPHO Health:** подключение RENPHO на сервере, данные весов приходят каждые несколько часов и
  хранятся отдельно от профиля. Body measurements показывает состав тела и сегментарный анализ
  только для чтения.
- **Группированный пикер:** 12 семейств движений (тяга к поясу сидя, жим лёжа, жим над головой,
  тяга верхнего блока, приседания, становая тяга, сгибания на бицепс, разгибания на трицепс, махи
  в стороны, сгибания ног, подъёмы на носки, выпады) ведут пикер по умолчанию.
  `VITE_EXERCISE_GROUPS=0` или `?groups=0` возвращает плоский список.

### Исправления и детали

- Фазы не меняют плоские рутины и не смешивают фазу упражнения с set-level фазой разминки.
- Альтернативы хранят собственные планы локально; при шаринге плана catalogue-альтернативы
  сохраняются, свои упражнения отбрасываются, как и раньше.
- Все новые строки интерфейса переведены во всех 26 пакетах локалей; полные наборы frontend, API
  и MCP и production-сборка зелёные.

## Install

- Android: `openGym-1.4.14.apk` (Standard, 180 px animations built in), size 229,861,905 bytes.
- SHA-256: `41dde2c4fe638401bf32651c1a5b63945d8f6f97bb20a66dd2349589bdf78ff2`.
- The APK is signed with the same `openGym fork` key as 1.4.13. Installing it over 1.4.13 keeps
  the data; check the SHA-256 and the `.sha256` file on the release page.
- iOS and the Play bundle are built and signed separately on the release machine.

