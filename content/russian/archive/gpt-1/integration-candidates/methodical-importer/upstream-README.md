# slovo-methodical-importer

Автономный программный модуль безопасного пакетного импорта методических источников и фрагментов первоисточников для образовательной платформы **SLOVO** (4–11 классы, подготовка к ОГЭ и ЕГЭ).

## 1. Архитектура и состав файлов

- `sql/schema.sql` — SQL-схема таблиц `methodical_sources`, `methodical_fragments` и `methodical_import_batches` для SQLite.
- `src/constants.js` — ограничения размеров пакета/текста, допустимые классы (4–11), перечисления статусов и список недоверенных полей.
- `src/validator.js` — независимый модуль проверки JSON-пакета, детекции внутренних дубликатов, вычисления SHA-256 отпечатков и санитизации.
- `src/sqlite-adapter.js` — изолированный слой работы с SQLite (`node:sqlite`), строгими транзакциями (`BEGIN IMMEDIATE` / `ROLLBACK`) и разграничением доступа по `owner_teacher_id`.
- `src/importer.js` — бизнес-логика предварительного просмотра (`preview`), транзакционного импорта (`importPackage`), ручной верификации/утверждения человеком и сброса статусов при редактировании.
- `src/index.js` — единая точка входа и фабрика `createMethodicalImportModule`.
- `examples/valid-package.json` — эталонный JSON-пакет для импорта.
- `test/importer.test.js` — набор из 11 автоматических тестов на изолированной базе `:memory:`.

## 2. Установка и запуск тестов

Внешние платные зависимости не требуются. Используются встроенные модули Node.js (`node:sqlite`, `node:crypto`, `node:test`).

```bash
cd "C:\Users\AI-Work\Dropbox\САЙТ, версия Яндекса — копия\00_ОТЧЕТЫ ОТ МЕНЯ\slovo-methodical-importer"
npm run check
npm test
```

## 3. Программный API модуля

### Инициализация
```js
const { createMethodicalImportModule } = require('./src/index');

const mod = createMethodicalImportModule({
  dbPath: 'path/to/database.sqlite', // или ':memory:' для тестов
  autoInitSchema: true
});
```

### Основные методы `mod.importer`
1. `preview(teacherId, rawPackage)` — предварительный просмотр (dry-run). Не изменяет БД. Возвращает:
   - `canImport` (boolean)
   - `summary` (сколько источников/фрагментов будет создано, переиспользовано или пропущено как дубликаты)
   - `sourcesToAdd`, `existingSources`, `fragmentsToImport`
   - `duplicates` (внутри пакета и уже в БД)
   - `missingInfo` (отсутствующие необязательные сведения: ISBN, `usageBasis`, `teacherNotes`)
   - `warnings`, `errors`
2. `importPackage(teacherId, rawPackage, options)` — транзакционный импорт в библиотеку конкретного преподавателя. При любой ошибке выполняет полный `ROLLBACK`. Все записи создаются строго со статусами `verification_status = 'unverified'` и `approval_status = 'pending'`.
3. `verifySource(teacherId, sourceId, verifierId, usageBasisOverride)` — фиксация ручной библиографической проверки источника человеком.
4. `approveSource(teacherId, sourceId, approverId)` — утверждение источника (возможно только после `verifySource`, при наличии `usage_basis` и отсутствии статуса `restricted`).
5. `verifyFragment(teacherId, fragmentId, verifierId)` — фиксация ручной сверки текста фрагмента с первоисточником.
6. `approveFragment(teacherId, fragmentId, approverId)` — утверждение фрагмента (возможно только после утверждения его источника и ручной сверки текста).
7. `updateFragmentRawText(teacherId, fragmentId, newRawText)` — обновление текста фрагмента; при любом изменении текста автоматически сбрасывает `verification_status` в `unverified` и отзывает утверждение (`approval_status = 'revoked'`).
8. `updateSourceBibliography(teacherId, sourceId, updatedBiblio)` — изменение библиографических данных источника; при изменении существенных полей автоматически отзывает утверждение.

### Методы выборки `mod.adapter`
- `listTeacherSources(teacherId)` / `listTeacherFragments(teacherId, sourceId)` — доступ только к записям конкретного преподавателя.
- `listStudentAccessibleFragments(teacherId, { subject, grade })` — безопасная выборка для ученического контура (возвращает только `approved` материалы, исключает `restricted` и физически не включает колонку `teacher_notes`).

## 4. Предположения и пункты проверки перед интеграцией в платформу SLOVO

1. **Драйвер SQLite в основном приложении:** Модуль использует встроенный в Node.js (>=22.5) драйвер `node:sqlite` (`DatabaseSync`). Если в основном приложении `slovo` (`src/db.js`) используется `better-sqlite3` или `sqlite3`, потребуется либо использовать общее подключение к файлу БД в режиме WAL (`PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;`), либо адаптировать методы `prepare().get/all/run` в `src/sqlite-adapter.js` (их сигнатуры полностью совместимы с `better-sqlite3`).
2. **Идентификаторы пользователей (`teacherId`, `verifierId`, `approverId`):** В модуле они реализованы как строковые идентификаторы (`TEXT`), чтобы не зависеть от формата первичных ключей таблицы пользователей в `slovo` (INTEGER или UUID). При интеграции необходимо связать их с реальной таблицей преподавателей/администраторов и проверять роли прав доступа на уровне HTTP-роутов.
3. **Ученический контур и маршруты API:** Модуль разработан автономно и не содержит HTTP-маршрутов Express/Fastify. При подключении к `src/server.js` необходимо закрыть эндпоинты `verify*` и `approve*` проверкой прав модератора/методиста, а ученическим роутам разрешить чтение исключительно через `listStudentAccessibleFragments`.
4. **Совместимость таблиц:** Имена таблиц (`methodical_sources`, `methodical_fragments`, `methodical_import_batches`) выбраны с префиксом `methodical_`, чтобы избежать конфликтов с существующими таблицами в `src/db.js`. Перед запуском миграции на рабочей БД необходимо проверить отсутствие одноимённых таблиц и обновить резервную копию `SLOVO_RABOCHAYA_VERSIYA`.

