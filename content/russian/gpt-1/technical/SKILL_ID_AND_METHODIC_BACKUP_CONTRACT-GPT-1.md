# SKILL_ID_AND_METHODIC_BACKUP_CONTRACT-GPT-1
**Статус:** статический аудит исходников и контракт для интеграции.  
**Дата проверки:** 20.11.2026  
**Основание:** ТЗ GPT №1, ревизия 4.  
**Проверенные файлы:** `01_МЕТОДИКА_CHATGPT/src/methodicSources.js`, основной `src/db.js`, `src/library.js`, `src/intellect.js`, `src/server.js`, `src/backup.js`.

## 1. Итоговые выводы

1. `methodic_fragments.skill_id` — необязательное поле `TEXT`, допускающее `NULL`.
2. Если `skillId` передан при создании или обновлении фрагмента, `methodicSources.js` проверяет его по `skills.id` и `skills.teacher_id = teacherId()` текущего преподавателя.
3. `skill_name` — отдельное обязательное текстовое поле с пустой строкой по умолчанию. Это подпись/название для отображения, а не идентификатор.
4. `skills.id` — первичный ключ. `createSkill()` генерирует его при создании; изменение только `skills.name` не меняет первичный ключ.
5. В текущем приложении нет функции `updateSkill()` и нет API-маршрута переименования навыка. Поэтому стабильность ID при фактическом пользовательском переименовании нельзя считать реализованным и протестированным сценарием.
6. У `methodic_fragments.skill_id` нет внешнего ключа на `skills(id)`. Удаление навыка может оставить фрагмент с устаревшим `skill_id`.
7. В `src/backup.js` массив `TABLES` включает `skills`, но не включает `methodic_sources` и `methodic_fragments`. JSON export/restore и проверка количества строк эти таблицы пропускают. Физический SQLite-снимок `.db` содержит существующие таблицы, но штатный restore использует JSON.

## 2. Контракт skillId / skillName

### 2.1. Таблица skills

В `src/db.js`, миграция `0003_students_assignments`, фактический DDL:

```sql
CREATE TABLE IF NOT EXISTS skills (
  id TEXT PRIMARY KEY,
  teacher_id TEXT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  area TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  UNIQUE (teacher_id, name)
);
```

Следствия:
- `id` — первичный ключ записи навыка.
- `teacher_id` — обязательный владелец.
- `name` — отображаемое название.
- `UNIQUE (teacher_id, name)` запрещает одному преподавателю иметь два навыка с одинаковым именем.
- В таблице нет отдельного `updated_at`.

### 2.2. Создание, переименование и удаление

В `src/library.js`:
- `createSkill({ name, area })` генерирует `rowId = id('skl')` и записывает его в `skills.id`.
- Повторное создание навыка с тем же именем у того же преподавателя возвращает существующий ID.
- `deleteSkill(skillId)` удаляет запись по `id` и `teacher_id`.
- Функции `updateSkill()` нет.

В `src/server.js` зарегистрированы:
- `GET /api/skills`;
- `POST /api/skills`;
- `DELETE /api/skills/:id`.

Маршрута `PATCH` или `PUT` для переименования навыка нет.

**Вывод:** если в будущем реализовать переименование как `UPDATE skills SET name = ? WHERE id = ? AND teacher_id = ?`, ID останется прежним. Но на дату аудита пользовательское переименование не реализовано, поэтому нельзя утверждать, что приложение уже гарантирует это в действующем UI/API.

### 2.3. Проверка skillId в методической библиотеке

В `01_МЕТОДИКА_CHATGPT/src/methodicSources.js` функция `validateSkill(skillId, tid)`:
- возвращает `null`, если ID не передан;
- ищет `skills.id` вместе с `skills.teacher_id`;
- выбрасывает ошибку «Навык не найден у текущего преподавателя», если запись не найдена;
- возвращает канонический ID найденной записи.

При создании фрагмента используется `teacherId()` текущего контекста. При обновлении переданный `skillId` проходит ту же проверку; если поле не передано, сохраняется прежнее значение `skill_id`.

Следовательно, ID необязателен, но если он указан, должен существовать у текущего преподавателя. Чужой ID не принимается.

### 2.4. Нормативное правило для skillName

В `methodic_fragments` существуют два разных поля:
- `skill_id TEXT NULL` — машинная связь с нормализованным навыком;
- `skill_name TEXT NOT NULL DEFAULT ''` — текстовая подпись.

Контракт для GPT №1, GPT №3, отчётов и импорта:
1. Связывать фрагмент с навыком только по валидному `skillId`.
2. `skillName` без `skillId` использовать только как отображаемую подпись, контекст для человека или поисковый текст.
3. Не сопоставлять автоматически `skillName` с `skills.name`.
4. Не строить статистику, группировку, агрегацию или вывод о прогрессе по совпадению названий.
5. При отсутствии `skillId` считать фрагмент непривязанным к нормализованному навыку, даже если `skillName` заполнен.
6. Если `skillId` больше не разрешается, не подменять его автоматически совпадающим названием. Помечать связь как неразрешённую и требовать явного исправления/перепривязки.

**Техническое уточнение по поиску:** `findApprovedMethodicFragments({ skillName })` фильтрует по текстовому полю `f.skill_name` через `LIKE`. Это только поиск по подписи фрагмента; он не разрешает `skillName` в `skills.id`, не доказывает нормализованную связь и не является основанием для статистики по навыку. Для машинной группировки/агрегации использовать только валидный `skillId` и фильтр `skillId`.
### 2.5. Отличие от интеллектуального контура

В `src/intellect.js` функция `resolveSkill(value)` сначала ищет навык по ID, а затем допускает поиск по названию. Это поведение относится к входным значениям API интеллектуального контура и не меняет семантику полей `methodic_fragments.skill_id` и `skill_name`.

Для отчётности и методических фрагментов действует более строгий контракт: связь только по ID.

### 2.6. Риск удаления навыка

В DDL `methodic_fragments.skill_id` объявлен как `TEXT` без `REFERENCES skills(id)`. SQLite не обеспечивает ссылочную целостность этой колонки. Удаление навыка через `deleteSkill()` может оставить исторический фрагмент с несуществующим ID.

Рекомендация для отдельной согласованной задачи:
- выбрать политику: запрет удаления при наличии ссылок, архивирование навыка либо явное обнуление `skill_id` с сохранением `skill_name`;
- до миграции проверить существующие ссылки и графовые таблицы;
- при переименовании никогда не удалять и не пересоздавать навык.

## 3. Фактическая схема methodic_sources

Источник: `ensureMethodicSourcesSchema()` в `methodicSources.js`.

| Поле | Тип | NULL | Ключ / default |
| --- | --- | --- | --- |
| id | TEXT | нет | PRIMARY KEY |
| teacher_id | TEXT | нет | FK teachers(id) ON DELETE CASCADE |
| source_type | TEXT | нет | — |
| subject | TEXT | нет | — |
| title | TEXT | нет | — |
| authors | TEXT | нет | '' |
| publisher | TEXT | нет | '' |
| publication_place | TEXT | нет | '' |
| edition | TEXT | нет | '' |
| publication_year | INTEGER | да | NULL |
| isbn | TEXT | нет | '' |
| series | TEXT | нет | '' |
| grade_min | INTEGER | нет | 4 |
| grade_max | INTEGER | нет | 11 |
| rights_status | TEXT | нет | 'unknown' |
| rights_basis | TEXT | нет | '' |
| source_location | TEXT | нет | '' |
| source_notes | TEXT | нет | '' |
| status | TEXT | нет | 'active' |
| created_at | TEXT | нет | — |
| updated_at | TEXT | нет | — |

Индекс: `idx_methodic_sources_owner (teacher_id, status, subject, grade_min, grade_max)`.

Внешние ключи: `teacher_id → teachers.id ON DELETE CASCADE`. Поле `methodic_fragments.source_id` ссылается на `methodic_sources.id` с `ON DELETE RESTRICT`.

## 4. Фактическая схема methodic_fragments

Источник: `ensureMethodicSourcesSchema()` в `methodicSources.js`.

| Поле | Тип | NULL | Ключ / default |
| --- | --- | --- | --- |
| id | TEXT | нет | PRIMARY KEY |
| teacher_id | TEXT | нет | FK teachers(id) ON DELETE CASCADE |
| source_id | TEXT | нет | FK methodic_sources(id) ON DELETE RESTRICT |
| fragment_type | TEXT | нет | — |
| usage_role | TEXT | нет | — |
| title | TEXT | нет | '' |
| content | TEXT | нет | — |
| subject | TEXT | нет | — |
| grade_min | INTEGER | нет | 4 |
| grade_max | INTEGER | нет | 11 |
| section | TEXT | нет | '' |
| topic | TEXT | нет | '' |
| skill_id | TEXT | да | NULL; FK отсутствует |
| skill_name | TEXT | нет | '' |
| paragraph_ref | TEXT | нет | '' |
| exercise_ref | TEXT | нет | '' |
| page_start | INTEGER | да | NULL |
| page_end | INTEGER | да | NULL |
| tags | TEXT | нет | '[]' |
| teacher_notes | TEXT | нет | '' |
| answer_notes | TEXT | нет | '' |
| transcription_status | TEXT | нет | 'unverified' |
| review_status | TEXT | нет | 'pending' |
| review_note | TEXT | нет | '' |
| verified_at | TEXT | да | NULL |
| approved_at | TEXT | да | NULL |
| created_at | TEXT | нет | — |
| updated_at | TEXT | нет | — |

Индексы:
- `idx_methodic_fragments_owner (teacher_id, source_id, review_status)`;
- `idx_methodic_fragments_grade (teacher_id, subject, grade_min, grade_max, usage_role)`;
- `idx_methodic_fragments_skill (teacher_id, skill_id, review_status)`.

Внешние ключи: `teacher_id → teachers.id ON DELETE CASCADE`, `source_id → methodic_sources.id ON DELETE RESTRICT`. Для `skill_id` внешний ключ отсутствует.

В DDL нет составного FK, который гарантировал бы совпадение `methodic_fragments.teacher_id` и `methodic_sources.teacher_id`; приложение обеспечивает это owner-scoped проверками.

## 5. Создание и восстановление

Схема создаётся лениво функцией `ensureMethodicSourcesSchema()`: сначала `methodic_sources`, затем `methodic_fragments`, затем индексы.

Правильный порядок вставки:
1. `teachers`;
2. `skills`;
3. `methodic_sources`;
4. `methodic_fragments`.

Порядок удаления — обратный.

Владелец при обычном создании должен браться только из `teacherId()` текущей сессии/контекста. Нельзя доверять `teacher_id`, `teacherId`, `owner_id` из пользовательского импортируемого JSON как источнику полномочий. При восстановлении полного backup исходные ID и владельцы сохраняются как данные доверенной резервной копии.

## 6. Что обязательно сохранять в backup

### 6.1. methodic_sources

Включать все поля без фильтрации по статусам:
`id`, `teacher_id`, `source_type`, `subject`, `title`, `authors`, `publisher`, `publication_place`, `edition`, `publication_year`, `isbn`, `series`, `grade_min`, `grade_max`, `rights_status`, `rights_basis`, `source_location`, `source_notes`, `status`, `created_at`, `updated_at`.

### 6.2. methodic_fragments

Включать все поля без фильтрации по статусам:
`id`, `teacher_id`, `source_id`, `fragment_type`, `usage_role`, `title`, `content`, `subject`, `grade_min`, `grade_max`, `section`, `topic`, `skill_id`, `skill_name`, `paragraph_ref`, `exercise_ref`, `page_start`, `page_end`, `tags`, `teacher_notes`, `answer_notes`, `transcription_status`, `review_status`, `review_note`, `verified_at`, `approved_at`, `created_at`, `updated_at`.

### 6.3. Связанные данные и приватные поля

Для целостного восстановления нужны также `teachers` и `skills`. В JSON backup сохранять все строки и поля, включая:
- `teacher_notes`;
- `answer_notes`;
- `review_note`;
- `source_notes`;
- `rights_basis`;
- все статусы проверки и даты.

Эти поля нужны для восстановления и не должны автоматически раскрываться ученику.

### 6.4. Не смешивать резервное хранение с публикацией

Наличие записи в backup не делает её доступной ученику или AI. По проверенной функции `findApprovedMethodicFragments()` для выдачи в AI-контекст требуются активный источник, `rights_status='permitted'`, заполненный `rights_basis`, `transcription_status='checked'`, `review_status='approved'` и принадлежность текущему преподавателю.

Записи `pending`, `unverified`, `rejected`, `archived`, `unknown` и любые записи, не прошедшие условия допуска, сохраняются в backup, но не выдаются как разрешённый первоисточник.

Внешние секреты/токены и сами файлы оригиналов, на которые указывает `source_location`, не включать, если они не хранятся в этих таблицах.

## 7. Обнаруженный дефект backup

В проверенном `src/backup.js` массив `TABLES` включает `teachers`, `skills` и основные таблицы приложения, но не включает `methodic_sources` и `methodic_fragments`.

Поскольку `tableCounts()` и `readAllRows()` используют этот массив:
- JSON `exportFull()` не выгружает методические источники и фрагменты;
- `counts` не считает их строки;
- `restoreFromJson()` не удаляет и не вставляет их;
- `verifyBackup()` не сверяет их количество.

`createBackup()` также создаёт физический SQLite-файл через `VACUUM INTO`, и он содержит таблицы, существующие в БД на момент снимка. Но штатный `restoreFromBackup()` читает `manifest.json` и JSON-файл, а не восстанавливает БД напрямую из `.db`. Поэтому наличие таблиц в физическом снимке не устраняет дефект JSON-пути.

### 7.1. Отдельная задача на исправление

После согласования:
1. Добавить `methodic_sources` в `TABLES` после `teachers`.
2. Добавить `methodic_fragments` сразу после `methodic_sources`.
3. Перед экспортом, подсчётом и восстановлением гарантировать наличие схемы через согласованный вызов `ensureMethodicSourcesSchema()` либо миграцию, не создавая вторую модель данных.
4. Обеспечить совместимость со старыми backup, где этих ключей ещё нет; отсутствие ключей в старом JSON не должно приводить к неожиданному удалению текущих методических данных.
5. Добавить тесты export/restore источника и фрагмента, включая приватные поля, `skill_id`, статусы, даты, кириллицу и точный `content`.
6. Тестировать только на временной SQLite-БД.
7. После восстановления проверять `PRAGMA integrity_check`, `PRAGMA foreign_key_check` и точное количество строк обеих таблиц.
8. Не включать в backup внешние секреты и бинарные файлы первоисточников.

## 8. Проверенные точки реализации

- `01_МЕТОДИКА_CHATGPT/src/methodicSources.js`: `ensureMethodicSourcesSchema()`, `validateSkill()`, `createMethodicFragment()`, `updateMethodicFragment()`, `findApprovedMethodicFragments()`, `mapFragment()`.
- `src/db.js`: миграция `0003_students_assignments`, DDL `skills`.
- `src/library.js`: `listSkills()`, `createSkill()`, `deleteSkill()`; `updateSkill()` отсутствует.
- `src/server.js`: GET/POST/DELETE `/api/skills`; маршрут переименования отсутствует.
- `src/intellect.js`: `resolveSkill()` допускает поиск по имени для собственного API интеллектуального контура; это не контракт методических фрагментов.
- `src/backup.js`: `TABLES`, `tableCounts()`, `readAllRows()`, `exportFull()`, `createBackup()`, `restoreFromJson()`, `restoreFromBackup()`, `verifyBackup()`.

## 9. Статус и границы проверки

### Подтверждено статическим чтением фактических файлов Dropbox:
- nullable `skill_id`;
- проверка ID по `skills.id` и текущему `teacher_id`;
- отдельная текстовая семантика `skill_name`;
- способ создания ID навыка;
- отсутствие функции и API переименования;
- отсутствие FK для `methodic_fragments.skill_id`;
- фактические поля и индексы двух методических таблиц;
- отсутствие этих таблиц в `src/backup.js::TABLES`;
- различие физического `.db`-снимка и JSON export/restore.

- `findApprovedMethodicFragments({ skillName })` использует `LIKE` по `f.skill_name`; это текстовый поиск, не разрешение в `skills.id` и не нормализованная связь.
- `cleanVerbatim()` фактически заменяет `CRLF` и одиночный `CR` на `LF`, хотя комментарий объявляет сохранение исходных переносов. Это подтверждённое расхождение с требованием точного сохранения `content`; исправление не выполнялось.
### Не выполнялось:
- запуск Node.js тестов;
- runtime-инспекция рабочей SQLite-БД;
- изменение исходников, миграций или общего backup;
- проверка UI переименования (соответствующий API отсутствует).

Это статический контракт по текущему коду, а не заявление о прохождении runtime-тестов. Общие файлы `src/backup.js`, `src/db.js`, `src/server.js`, миграции и рабочая база не изменялись.

## 10. Аудит архивного импортёра и границы переноса — 25.11.2026
**Объект аудита:** `/00_ОТЧЕТЫ ОТ МЕНЯ/slovo-methodical-importer/` (изолированный архивный модуль от 19.11.2026), файлы `src/validator.js`, `src/importer.js`, `src/sqlite-adapter.js`, `src/constants.js`, `sql/schema.sql`, `test/importer.test.js`, `examples/valid-package.json`, `README.md`. Архивный ZIP сохранён в `04_КЛАСС/02_КОДЫ/packages/`, но его реализация рассматривается только как источник идей и тестовых сценариев; прямой перенос запрещён.
**Несовместимая схема:** архив создаёт `methodical_sources`, `methodical_fragments`, `methodical_import_batches` и поля `owner_teacher_id`, `raw_text`, `source_fingerprint`, `fragment_fingerprint`, `approval_status`. Целевая модель — только существующие `methodic_sources` / `methodic_fragments` из `src/methodicSources.js`. Новые `methodical_*` таблицы, пакетная таблица и отдельное подключение `dbPath` не добавлять. У существующих целевых таблиц нет полей fingerprint и import_batches; повторения нужно вычислять по имеющимся библиографическим/фрагментным данным, без миграции схемы.
**Несовместимый контракт пакета:** архив принимает `packageLabel` и `sources[]`, где у источника `authors[]`, `copyrightStatus`, `usageBasis`, а у фрагмента `rawText`, `paragraph`, `exerciseNumber`, `fragmentKind`. Действующий `METHODIC_IMPORT_CONTRACT.md` задаёт `schemaVersion: 1`, единичный `source` и массив `fragments`, поля `rightsStatus`/`rightsBasis`, `content`, `paragraphRef`, `exerciseRef`, `kind`, `role`, `skillId`/`skillName`, `teacherNotes`, `answerNotes`. Перед реализацией зафиксировать единую актуальную JSON-схему; не смешивать два формата молча. Варианты `subject` и типы фрагментов/назначений валидировать по перечислениям `methodicSources.js`.
**Владелец и привилегированные поля:** архивный класс импортёра получает `teacherId` аргументом от вызывающей стороны; целевая реализация обязана получать владельца только через `teacherId()` текущей сессии внутри интеграции. Поля из JSON `teacherId`, `teacher_id`, `ownerTeacherId`, `owner_teacher_id`, `ownerId`, `owner_id`, `verified*`, `approved*`, `reviewStatus`, `transcriptionStatus` не должны задавать владельца или статусы; их следует игнорировать с диагностикой либо отклонять по контракту. Не доверять параметру владельца из тела HTTP-запроса.
**Статусы и права:** целевые состояния фрагмента после импорта всегда `transcription_status='unverified'`, `review_status='pending'`, `verified_at=NULL`, `approved_at=NULL`. Поля архивного `verification_status`/`approval_status` не переносятся как есть. Сопоставление прав: `unknown_rights` → `unknown`; `citation_only` → `limited`; `restricted` → `prohibited`; `licensed` → `permitted` только при наличии проверяемого документального `rightsBasis`. `public_domain` не даёт автоматического `permitted` без подтверждённого основания; иначе `unknown`/`pending`. Никогда не выдавать imported source/fragment как approved.
**Связь с навыками:** архивный импортёр не реализует целевой `skillId`/`skillName` контракт. Если передан `skillId`, проверять его через существующую owner-scoped проверку `validateSkill(skillId, teacherId())`. `skillName` без ID хранить только как подпись; не искать и не назначать навык по совпадающему `skills.name`. Недействительный или чужой `skillId` не подменять совпадением названия.
**Сохранение точного текста:** архив хранит `rawText` без изменения, но в целевой `methodicSources.js::cleanVerbatim()` сейчас нормализуются CRLF/CR в LF. До импорта исправить этот целевой helper: `content` сохраняется посимвольно; нормализация переносов допустима только при вычислении fingerprint. Проверить пробелы в начале/конце, двойные пробелы, табуляции, CRLF, одиночный CR, Unicode и кириллицу. Не полагаться на успешный старый тест с LF-only строкой.
**Подтверждённый дефект путей validator.js:** `detectUntrustedFields()` записывает буквальную строку `pathPrefix + '.' + key` вместо вычисленного пути; библиографические ошибки используют буквальную строку `sPath + '.'`; ошибки фрагментов используют `fPath + '.'` как строковую конкатенацию. Исправить формирование путей и написать проверки точных значений `error.path` и `warning.path` на корне, источнике и фрагменте (например `$.sources[0].title`, `$.sources[0].fragments[0].rawText`). Не ограничиваться проверкой наличия кода ошибки.
**Дубликаты и транзакции:** полезные сценарии старого тестового набора — dry-run без записи, повтор пакета, частичный повтор источника/фрагментов, дубликаты внутри пакета, откат после ошибки записи, независимость учителей, недоступность заметок ученику и запрет автоматического утверждения — сохранить как требования. Реализовать их через `getDb()` и транзакцию целевого приложения (`BEGIN IMMEDIATE`/`COMMIT`/`ROLLBACK` через согласованную обёртку), не открывать отдельный SQLite-файл и не создавать пакетную таблицу.
**Текущий фактический состав интеграционной папки:** `src/` содержит только `methodicSources.js`; `tests/` — только `methodic-sources-live.mjs`. `methodicImport.js`, `methodicImportDb.js` и `tests/methodic-import.test.mjs` пока отсутствуют. Архивный `test/importer.test.js` содержит 11 тестов, но работает с отдельной схемой `methodical_*`; это не интеграционные тесты целевой модели. Запуск этих тестов или наличие ZIP не является сдачей.
**Статус аудита:** DRAFT / STATIC REVIEW ONLY. В этом проходе исходники, миграции, общий backup, сервер, UI и рабочая БД не изменялись; Node.js runtime-тесты не запускались. Перед написанием импортёра сначала выполнить точное соответствие полей JSON → существующие колонки `methodic_sources`/`methodic_fragments`, определить правила дубликатов без новых таблиц, затем создать целевые файлы и тестировать только на временной SQLite-БД.
### 10.3. Локальный прототип 0.1.0 — STATIC REVIEW FOLLOW-UP (25.11.2026)
Создан локальный пакет `/mnt/data/SLOVO_methodic_import_prototype_0.1.0.zip` с `src/methodicImport.js`, `src/methodicImportDb.js`, `tests/methodic-import.test.mjs`, README, manifest и патчем к `cleanVerbatim()`. Архив не синхронизирован с Dropbox и не размещён в `04_КЛАСС/02_КОДЫ/`; это прототип для интеграционной проверки, не production-сдача.
**Локальная проверка:** Node.js 22.16.0; `npm run check` — успешно; `npm test` — 18/18 успешно; тестовая SQLite — in-memory fixture с колонками целевых `methodic_sources` / `methodic_fragments`. Проверены dry-run, owner scoping, явный sourceId при совпадении библиографии, дубликаты/частичные повторы, rollback, точные JSON paths и warning paths, привилегированные поля (`teacherId`, `owner_id`, `id`, `sourceId`, `source_id`), `skillId`, права и начальные статусы. Fingerprint нормализует CRLF/CR только для сравнения; тестовое сохранение `content` оставляет исходную строку нетронутой. Отдельным тестом проверено совпадение библиографического fingerprint при `publicationYear=null`.
**Ограничение проверки:** тесты используют контрактный SQLite fixture и injected dependencies; импортёр не загружался вместе с оригинальными `db.js`, `repo.js` и `methodicSources.js` приложения. Патч `0001-preserve-methodic-fragment-content.patch` подготовлен, но не применён к рабочему файлу. Следовательно, фактическое поведение production-каталога, транзакций, skill validation и exact-content после интеграции остаётся НЕ ПРОВЕРЕНО.
**Архив:** SHA-256 `e4f553ac5b544b767b06f556bfafd1de9df0392a9cc3eea69cbeece5651f2a7d`; `unzip -t` — без ошибок. Этот хеш относится только к последней локальной сборке ZIP 0.1.0 после добавления теста round-trip для отсутствующего года издания (`publicationYear=null`). Файлы в Dropbox и их хеши не менялись.
### 10.2. Приёмочные тесты целевой реализации (ещё НЕ запускались)
1. **Валидатор:** точные `error.path`/`warning.path` для корня, источника, фрагмента и каждого запрещённого поля; корректная индексация `sources[0]` / `fragments[0]` в выбранной JSON-схеме; слишком большой пакет, неверные перечисления и диапазоны классов.
2. **Точный текст:** одинаковость исходного и сохранённого `content` для ведущих/замыкающих пробелов, двойных пробелов, табуляции, LF, CRLF, одиночного CR, кавычек, тире, кириллицы, составных Unicode-символов. Fingerprint может использовать отдельное нормализованное представление, но БД хранит оригинал без изменений.
3. **Дедупликация:** дубликат библиографии внутри пакета; существующий источник без явного `sourceId`; явный `sourceId` другого преподавателя; точный дубликат фрагмента; частичный повтор пакета с одним новым и одним повторным фрагментом; похожий, но не идентичный текст/страница/упражнение. Никакой `methodic_import_batches`.
4. **Транзакции:** preview не добавляет ни источник, ни фрагмент; ошибка на втором/последующем фрагменте возвращает полный rollback; после rollback нет частично записанных строк; проверить `PRAGMA integrity_check` и `PRAGMA foreign_key_check` на временной БД.
5. **Владелец и навыки:** JSON с `teacherId`, `teacher_id`, `ownerTeacherId`, `owner_teacher_id`, `ownerId`, `owner_id` не может переназначить владельца; преподаватель B не читает/не изменяет данные A; правильный `skillId` сохраняется только после проверки `skills.id + teacher_id`; чужой/несуществующий ID отклоняется; один `skillName` остаётся подписью и не получает автоматической связи.
6. **Права и статусы:** все импортированные фрагменты `unverified` + `pending`; неизвестные права остаются `unknown`; `licensed` не становится `permitted` без документального основания; `citation_only` → `limited`; `restricted` → `prohibited`; JSON не может передать `verifiedAt`, `approvedAt`, `reviewStatus` или иные привилегированные статусы.
7. **Приватность:** `teacher_notes`, `answer_notes`, `review_note`, `source_notes` сохраняются в библиотеке/backup, но не попадают в ученический DTO/выдачу; ни один фрагмент не появляется в разрешённом AI-контексте до выполнения условий существующей `findApprovedMethodicFragments()`.
8. **Существующая модель:** тестовая SQLite-БД создаётся из текущей схемы `methodicSources.js` и необходимых `teachers`/`skills`; проверяются только `methodic_sources` и `methodic_fragments`; нельзя использовать legacy `methodical_*` schema как тестовый стенд.
### 10.1. Предварительная карта преобразования полей (DRAFT, требует проверки на целевой API)
**Источник:** `sourceType` → `type` (только по явной таблице допустимых типов); `subject` → одно из `russian` / `literature` / `both` без угадывания по свободному тексту; `authors[]` → текстовое `authors` с сохранением порядка, только после проверки каждого элемента; `title`, `publisher`, `publicationYear`, `edition`, `isbn`, `gradeMin`, `gradeMax` → соответствующие поля; `usageBasis` → `rightsBasis`; `copyrightStatus` → `rightsStatus` только по отдельной проверке прав; `publicationPlace`, `series`, `sourceLocation`, `notes` должны быть добавлены в целевой формат, если они доступны, иначе оставаться пустыми/неизвестными, а не выдумываться.
**Фрагмент:** `rawText` → `content` без изменения; `paragraph` → `paragraphRef`; `exerciseNumber` → `exerciseRef`; `fragmentKind` → `kind` только по явной карте (`rule`/`exercise` можно сохранить; `excerpt` рассмотреть как `text_excerpt`; `normative`/`commentary` не маппить автоматически без ручного решения); `pageStart`, `pageEnd`, `gradeMin`, `gradeMax`, `teacherNotes`, `tags` → соответствующие поля. `role` должен быть отдельным явным значением из `METHODIC_ROLES`; не выводить его автоматически только из `kind`. `title`, `subject`, `section`, `topic` проверять по требованиям `createMethodicFragment`. `answerNotes` не смешивать с `teacherNotes`; если отсутствует в старом пакете — оставлять пустым.
**Машинная связь:** `skillId` → только после `validateSkill(skillId, teacherId())`; `skillName` → только текстовая подпись. Никакой автоподстановки `skillId` по имени. Любой старый `owner_teacher_id` не переносится; новый `teacher_id` устанавливается только текущим `teacherId()`.
**Дубликат источника:** совпадение библиографических полей в существующей таблице не означает, что импортёр может сам выбрать запись. Preview должен показать найденный кандидат; импорт фрагментов в него разрешается только после явного `sourceId` от вызывающего кода, проверенного owner-scoped `getMethodicSource(sourceId)`. Новую запись источника создавать только при явном решении, что это другое издание/запись. Не сохранять hash в новой колонке или отдельной таблице.
**Рекомендуемая транзакционная граница:** один подтверждённый импорт — одна транзакция: проверить payload и владельца → определить/проверить sourceId либо создать запись источника → вычислить отпечатки из имеющихся полей для каждой фрагментной записи → пропустить или отклонить дубликаты согласно опции → вызвать существующий `createMethodicFragment()` для каждой новой записи → commit; любая ошибка — rollback всего пакета. `preview` выполняет ту же валидацию и дедупликацию, но не вызывает create/update и не пишет ни в одну таблицу.