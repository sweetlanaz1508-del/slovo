# SLOVO — модуль пакетного наполнения методической библиотеки

## Назначение

`src/methodicImport.js` — безопасный слой импорта структурированного пакета с библиографической записью и точными фрагментами первоисточника. Он дополняет `src/methodicSources.js`, не заменяя существующий каталог.

Модуль предназначен для следующего шага после ручного транскрибирования/извлечения текста из разрешённого источника. Он не выполняет OCR, не извлекает текст из PDF сам по себе, не перефразирует материал и не размечает его автоматически как проверенный.

## Пакет импорта

JSON-пакет имеет `schemaVersion: 1`, объект `source` и массив `fragments`.

В `source` передаются стандартные поля библиографической записи: `type`, `subject`, `title`, `authors`, `publisher`, `publicationPlace`, `edition`, `publicationYear`, `isbn`, `series`, `gradeMin`, `gradeMax`, `rightsStatus`, `rightsBasis`, `sourceLocation`, `notes`.

В каждом фрагменте передаются точные `content`, `kind`, `role`, `subject`, класс/диапазон класса, `section`, `topic`, `skillId` или `skillName`, `paragraphRef`, `exerciseRef`, `pageStart`, `pageEnd`, `tags`, `teacherNotes`, `answerNotes`.

Пример короткого пакета:

```json
{
  "schemaVersion": 1,
  "source": {
    "type": "textbook",
    "subject": "russian",
    "title": "Название учебника",
    "authors": "Автор(ы)",
    "publisher": "Издательство",
    "publicationPlace": "Москва",
    "edition": "Издание",
    "publicationYear": 1987,
    "gradeMin": 7,
    "gradeMax": 7,
    "rightsStatus": "unknown",
    "rightsBasis": ""
  },
  "fragments": [
    {
      "kind": "rule",
      "role": "explain",
      "title": "Название правила",
      "content": "Точный текст правила, сверенный с оригиналом вручную",
      "subject": "russian",
      "gradeMin": 7,
      "gradeMax": 7,
      "topic": "Тема",
      "paragraphRef": "§ 12",
      "pageStart": 45,
      "pageEnd": 45
    }
  ]
}
```

Пример не содержит реального текста учебника. Поля `rightsStatus` и `rightsBasis` требуют отдельной проверки; загрузка файла не даёт автоматического разрешения воспроизводить материал.

## API модуля

- `validateMethodicSourcePackage(payload)` — проверка формата, диапазонов классов 4–11, предмета, обязательных полей, объёма и запрещённых полей проверки.
- `methodicSourceFingerprint(source)` — отпечаток библиографической записи для защиты от случайного повторного создания одного издания.
- `methodicFragmentFingerprint(fragment)` — отпечаток фрагмента для обнаружения дублей.
- `previewMethodicSourcePackage(payload, { existingSource, existingFragments })` — неизменяющее состояние предварительное резюме пакета.
- `importMethodicSourcePackage(payload, dependencies, options)` — пакетная вставка в транзакции через переданные функции сервиса `methodicSources.js`.

Обязательные зависимости импорта: `createSource`, `getSource`, `findSourceByFingerprint`, `listFragments`, `createFragment`, `transaction`. Интеграционный слой должен передавать существующие функции из `methodicSources.js` и `getDb().exec('BEGIN IMMEDIATE')/COMMIT/ROLLBACK` через обёртку транзакции.

## Безопасность и целостность

1. Пакет не может передать `reviewStatus`, `transcriptionStatus`, `verifiedAt`, `approvedAt` и аналогичные поля. Они всегда остаются `pending` и `unverified`.
2. Права источника не определяются автоматически. Статус `permitted` требует заполненного основания и отдельного подтверждения преподавателя.
3. Текст фрагментов не исправляется и не перефразируется. Нормализуются только окончания строк Windows/Unix.
4. Дубликаты источника не создаются автоматически: при совпадении библиографии требуется явный `sourceId` для добавления фрагментов в существующее издание.
5. По умолчанию повторы фрагментов пропускаются; режим `error` откатывает весь импорт; `allow` допускает повторное создание по явному выбору вызывающей стороны.
6. Все изменения должны выполняться в одной транзакции, если вызывающая сторона пишет в SQLite.
7. Модуль не содержит PDF/OCR-интеграции и внешних API. Текст из PDF/скана должен быть извлечён отдельным доверенным шагом и сверен человеком до допуска к ИИ.

## Интеграция

Модуль пока не подключён в `src/server.js` и не меняет UI. Рекомендуемый следующий API:
- `POST /api/methodic-import/preview` — принять JSON-пакет, вернуть preview без записи.
- `POST /api/methodic-import` — выполнить импорт после подтверждения преподавателя.

При интеграции получать существующие материалы через `listMethodicFragments({ sourceId, reviewStatus: 'all', limit: 500 })`; искать совпадающий источник по отпечатку библиографии на серверной стороне, ограничивая запрос текущим `teacher_id`.

## Тесты

`node --test tests/methodic-import.test.mjs`

Тесты используют in-memory зависимости для транзакционного слоя и не открывают рабочую базу SLOVO.
