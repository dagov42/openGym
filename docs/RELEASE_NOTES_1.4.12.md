# openGym 1.4.12

**Release date:** 6 December 2026  
**Version:** `1.4.12`  
**Android versionCode:** `20054`  
**APK:** `openGym-1.4.12.apk` (Standard, 180 px animations built in)

This release finishes the second upstream port echelon and adds the full monthly challenge package:
one medal per month, themed quests, bonus bingo and a softer return month. It also brings the RIR
progression policy, archived routines, partial reps, Health recovery notes, diagnostics and a large
round of unit and wording fixes.

## Highlights

- Monthly challenges now give one bronze, silver or gold medal per month, not one badge per quest.
- Five new quests and a deterministic monthly theme make the three goals read like a story.
- A bonus 3×3 bingo appears after two completed quests and never changes the medal.
- After 14 days away, the next month starts with three gentle return goals.
- RIR 0 sets can offer 30 extra seconds of rest, without changing the timer by themselves.

## Features

- Challenges: one medal per month, themed quests, monthly theme, bonus bingo and return mode.
- Weekly checklist on Stats, built from cardio goals and check-in reminders.
- A weekday can count as complete after any one of its routines is trained.
- RIR-based next-load policy, including the outcome of a session and weighted bodyweight loads.
- Programme weeks can advance when their sessions are done, wait for a planned rest day and cascade
  when weeks were trained ahead.
- Archived routines stay in history and can be restored; logged sets can move to the exercise that
  was actually done when swapping.
- Lengthened partial reps can be added to a set, shown in history, kept in CSV and passed to the
  watch and Coach.
- Static stretches start as timed holds; exercise stickers also show the same link as a QR code.
- Custom Coach HTTP headers on the phone, with the same validation as the admin card.
- Health sleep, resting heart rate and HRV can add one explainable recovery note.
- Exercise history shows the newest left/right asymmetry and flags a difference from 10%.
- Diagnostics bundle in Settings → About, with counts and sync state but no notes, names or keys.
- Settings units and speed labels now follow the app language: кг, фунт, км/ч, миль/ч in Russian.
- The weekly checklist and challenge copy use the same local-first data, with no telemetry.

## Fixes

- Unknown imported exercises no longer get an invented `upper legs` body part.
- Challenge volume uses `т` in Russian instead of the English `t`.
- Russian weigh-in and challenge wording follows the app language and correct plural forms.
- Rest checks do not restart an already running rest, and a planned rest day holds a programme week.
- Archived routines are hidden from active lists but remain in print and history.

## Install

This is the **fork-signed Standard APK**, built from the `dagov42/openGym` tree on top of upstream
`v1.4.11`. It is signed with the same local fork key as the previous fork releases, so it installs
over them and keeps the data.

- If you are coming from the **official** openGym app, Android will refuse the APK because the
  signing key differs. Export a backup, uninstall the official app, install this APK and restore
  the backup.
- The APK has 180 px animations built in. Plus/HD variants are not part of this release.
- SHA-256: `c2b5528610ee04f7dcd6dab2d596ad7310d1a2935fc9d9cd5d95588f4378e46b`

## По-русски

Этот релиз завершает второй эшелон переноса upstream и добавляет полный пакет месячных
челленджей: одна медаль за месяц, тематические задания, бонусное бинго и мягкий месяц
возвращения. В нём также есть RIR-политика прогрессии, архив рутин, частичные повторения,
подсказки восстановления из Health, диагностика и большой набор исправлений единиц и формулировок.

### Главное

- Челленджи теперь дают одну медаль за месяц: бронза, серебро или золото, а не значок за каждое
  задание.
- Пять новых заданий и тема месяца складывают три цели в небольшую историю.
- После двух выполненных заданий появляется бонусное бинго 3×3, которое не меняет медаль.
- После 14 дней без тренировок следующий месяц начинается с трёх мягких целей возвращения.
- После подхода с RIR 0 можно добавить 30 секунд отдыха, но таймер сам не меняется.

### Новые функции

- Челленджи: одна медаль за месяц, тематические задания, тема месяца, бонусное бинго и режим
  возвращения.
- Недельный чек-лист в Stats по кардио-целям и напоминаниям о check-in.
- День может считаться закрытым после любой одной из его рутин.
- RIR-политика следующего веса, включая итог тренировки и собственный вес с отягощением.
- Недели программы переходят после выполнения сессий, ждут запланированный отдых и учитывают
  недели, сделанные заранее.
- Архивные рутины остаются в истории и восстанавливаются; записанные подходы можно перенести на
  упражнение, которое реально выполнялось при замене.
- К подходу можно добавить удлинённые частичные повторения; они видны в истории, сохраняются в
  CSV и передаются на часы и в Coach.
- Статические растяжки открываются как удержания по времени; стикер упражнения показывает ту же
  ссылку в виде QR-кода.
- Свои HTTP-заголовки Coach на телефоне с теми же проверками, что в админке.
- Сон, пульс покоя и HRV из Health могут добавить одну объяснимую подсказку восстановления.
- История упражнения показывает свежую асимметрию L/R и отмечает разницу от 10%.
- Диагностика в «Настройки → О приложении»: счётчики и состояние sync без заметок, имён и ключей.
- Единицы и подписи скорости в настройках переводятся: кг, фунт, км/ч, миль/ч.
- Недельный чек-лист и тексты челленджей работают на тех же локальных данных, без телеметрии.

### Исправления

- Неизвестные импортированные упражнения больше не получают выдуманную группу `upper legs`.
- Тоннаж челленджей показывает `т`, а не английскую `t`.
- Русские формулировки взвешивания и челленджей согласованы по роду и числу.
- Повторная отметка не перезапускает уже идущий отдых, а запланированный отдых удерживает неделю
  программы.
- Архивные рутины скрыты из активных списков, но остаются в печати и истории.

### Установка

Это **Standard APK, подписанный ключом форка**, собранный из дерева `dagov42/openGym` поверх
upstream `v1.4.11`. Он подписан тем же локальным ключом, что и прошлые релизы форка, поэтому
ставится поверх них и сохраняет данные.

- Если вы переходите с **официального** openGym, Android откажется ставить APK из-за другого
  ключа. Сделайте резервную копию, удалите официальное приложение, установите этот APK и
  восстановите копию.
- В APK встроены анимации 180 px. Варианты Plus/HD в этот релиз не входят.
- SHA-256: `c2b5528610ee04f7dcd6dab2d596ad7310d1a2935fc9d9cd5d95588f4378e46b`

## Verification

- Frontend: full suite and production build.
- API: full suite.
- Android: release build and signature check.
