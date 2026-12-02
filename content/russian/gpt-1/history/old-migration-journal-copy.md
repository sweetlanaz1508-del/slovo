<!-- Source: Dropbox Paper/file. Original Dropbox ID: id:GeLKtLAWXVIAAAAAAAAFoQ. Original title: GPT1_MIGRATION_JOURNAL_OLD_COPY. Source revision: not confirmed. Imported 2026-12-02. Status: historical code/schema audit; not the current journal. Content preserved as a historical snapshot; not an approval. -->

# GPT1_MIGRATION_JOURNAL_OLD_COPY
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

### Не выполнялось:
- запуск Node.js тестов;
- runtime-инспекция рабочей SQLite-БД;
- изменение исходников, миграций или общего backup;
- проверка UI переименования (соответствующий API отсутствует).

Это статический контракт по текущему коду, а не заявление о прохождении runtime-тестов. Общие файлы `src/backup.js`, `src/db.js`, `src/server.js`, миграции и рабочая база не изменялись.

