# SL06_04_КОД_СПЕЦИФИКАЦИЯ
**Код комплекта:** SL-RU-06-PRI-001  
**Версия спецификации:** 1.0.0  
**Статус:** DATA_SPEC_DRAFT · учительский ключ r8 методически сверён и исправлен; максимум 150 и профиль 111/150 согласованы. Исполняемое приложение и мастер ZIP ещё не созданы.

**Единственное рабочее место комплекта:** `SLOVO — ЕДИНОЕ РАБОЧЕЕ ПРОСТРАНСТВО/01_МЕТОДИКА/00_ДИАГНОСТИКА/`
## 1. Идентификатор и общие параметры
- diagnosticCode: SL-RU-06-PRI-001
- grade: 6
- subject: Русский язык
- type: primary_individual
- estimatedSessions: 2
- pointsMax: 150
- oralReading: qualitative_only
- noPaidApi: true
- noExternalAiRequired: true

## 2. Machine-readable manifest
Ниже перечислены 18 оцениваемых заданий; сумма максимумов должна быть равна 150. Чтение вслух хранится отдельно и не имеет балла.

JSON: НАЧАЛО
{
  "diagnosticCode": "SL-RU-06-PRI-001",
  "version": "1.0.0",
  "grade": 6,
  "subject": "Русский язык",
  "pointsMax": 150,
  "source": {
    "work": "Хамелеон",
    "author": "А. П. Чехов",
    "reader": "Родная литература. Хрестоматия для 6 класса",
    "year": 1960,
    "pages": "256-260",
    "url": "https://ru.djvu.online/file/LNKTZi9JYgQnR",
    "hideTitleUntilStudentNaming": true,
    "studentReadsAloudAlone": true,
    "teacherReadsSimultaneously": false
  },
  "independenceStatuses": ["S", "U", "P", "N", "I", "NP"],
  "studyStatuses": ["studied", "not_studied", "not_checked"],
  "tasks": [
    {"id":"T01_TITLE","max":3,"skill":"reading_comprehension"},
    {"id":"T02_TEXT_QUESTIONS","max":10,"skill":"reading_comprehension"},
    {"id":"T03_COMPOSITION","max":8,"skill":"reading_comprehension"},
    {"id":"T04_RETELL","max":5,"skill":"written_speech"},
    {"id":"T05_STORY_WORDS","max":5,"skill":"lexicology"},
    {"id":"T06_LEXICAL_GROUPS","max":5,"skill":"lexicology"},
    {"id":"T07_PHRASEOLOGY_FIGURES","max":6,"skill":"lexicology"},
    {"id":"T08_WORD_FORMATION","max":10,"skill":"word_formation"},
    {"id":"T09_ROOTS_PREFIXES","max":8,"skill":"roots_prefixes"},
    {"id":"T10_NOUNS_POL_HALF","max":7,"skill":"morphology"},
    {"id":"T11_ADJECTIVES","max":9,"skill":"morphology"},
    {"id":"T12_NUMERALS","max":10,"skill":"morphology"},
    {"id":"T13_PRONOUNS","max":10,"skill":"morphology"},
    {"id":"T14_VERBS","max":15,"skill":"morphology"},
    {"id":"T15_NUMERAL_PRONOUN_SPELLING","max":8,"skill":"orthography"},
    {"id":"T16_FUNCTIONAL_STYLES","max":12,"skill":"functional_styles"},
    {"id":"T17_DICTATION","max":14,"skill":"dictation"},
    {"id":"T18_WRITTEN_CONCLUSION","max":5,"skill":"written_speech"}
  ],
  "qualitativeTasks": [
    {
      "id":"READ_ORAL",
      "scored":false,
      "fields":["accuracy","omissions","substitutions","pace","prosody","selfCorrection","teacherCorrection","comprehension"]
    }
  ],
  "optionalProbes": [
    {"id":"PR01_WORD_ORIGIN","scored":false},
    {"id":"PR02_COMPOUND_AND_ABBREVIATIONS","scored":false},
    {"id":"PR03_ADJECTIVE_SUFFIXES_COMPOUND","scored":false},
    {"id":"PR04_NUMERAL_ORTHOGRAPHY_SOFT_SIGN","scored":false},
    {"id":"PR05_PRONOUNS_AS_TEXT_LINK","scored":false},
    {"id":"PR06_VERB_ASPECT_AND_TENSE_COHERENCE","scored":false}
  ]
}
JSON: КОНЕЦ

## 3. Схема результатов по навыкам
Максимумы без пересечения:
- reading_comprehension: 21 (3+10+8);
- written_speech: 10 (5+5);
- lexicology: 16 (5+5+6);
- word_formation: 10;
- roots_prefixes: 8;
- morphology: 51 (7+9+10+10+15);
- orthography: 8;
- functional_styles: 12;
- dictation: 14.
Total = 150.

## 4. Поля ученической сессии
- studentId — внутренний ID, не ФИО в имени файла;
- diagnosticCode, version, grade;
- sessionDate, sessionPart;
- curriculumLine, topicsNotStudied;
- responses по taskId;
- earnedScore/maxScore;
- independenceStatus: S/U/P/N/I/NP;
- studyStatus: studied/not_studied/not_checked;
- teacherObservation;
- followUpProbe и probeResult;
- readingNotes;
- titleBeforeReveal и titleRationale;
- finalProfile, teacherConclusion;
- createdAt, updatedAt.

## 5. Типы ответа
- устный ответ: краткое содержание записывает преподаватель;
- выбор/классификация: клик или распределение по категориям;
- развёрнутый текст: поле ввода;
- диктант, изложение, заявление, расписка: запись в тетради, преподаватель фиксирует балл и комментарии; фото/вложения можно предусмотреть позднее.
Ученический экран не показывает ключи, баллы и служебные пояснения.

## 6. Экран преподавателя
- карточка ученика и даты двух встреч;
- отдельная панель качественного наблюдения за чтением;
- ответы по taskId, баллы, изученность, самостоятельность, комментарии;
- ключи и критерии недоступны в ученической роли;
- сводка профиля по навыкам;
- поле дополнительной пробы;
- итоговое заключение и маршрут первых занятий;
- экспорт JSON/CSV.

## 7. Требования к первой реализации
Первая версия — автономное локальное приложение, без платного API, хостинга, внешних ключей и внешнего ИИ. Сохранение локально в одном браузере допустимо для прототипа; после каждого занятия нужен экспорт. Не называть локальный прототип межустройственной синхронизированной платформой.

## 8. Критерии готовности
1. JSON проходит парсинг; все 18 taskId уникальны.
2. student_data, teacher_key и CSV имеют один и тот же набор taskId.
3. Сумма максимумов равна 150.
4. Запуск на Windows без сети.
5. Ученик читает текст без показа заголовка/автора до озаглавливания.
6. Проверены все типы ответа и обе роли.
7. Ответы сохраняются после обновления и раздельны для разных учеников.
8. Экспорт JSON/CSV и повторный импорт проверены.
9. Ключи не попадают на экран ученика.
10. Веб-приложение прошло функциональный прогон.

## Источник и визуальная логика предъявления
**Литературный первоисточник:** А. П. Чехов, «Хамелеон», «Родная литература. Хрестоматия для 6 класса», П. А. Шевченко, С. М. Флоринский, 1960, печатные с.256–260. На ученическом экране использовать скан с.256–259; вопросы по рассказу и материал «Развитие действия в рассказе» предъявлять отдельно по с.260.
**Порядок предъявления:** заголовок «Хамелеон» и имя А. П. Чехова скрыты до самостоятельного чтения и озаглавливания ребёнком. Не перепечатывать текст по OCR: важны авторская пунктуация, диалоги и интонационные детали. Литературный текст разбивать на последовательные экраны, не обрезая абзацы; заголовок и автора раскрывать только после собственного ответа. Не показывать на ученическом экране учительские ключи, баллы и комментарии.
**Визуальный статус:** в старом реестре `SL06 — 03 Иллюстрации` сканы источника отмечены как найденные, но отдельными файлами Dropbox не загружены; иллюстрации и иконки не созданы. Не создавать отдельную папку или дублирующий реестр изображений. Сначала завершить методическую и источниковую приёмку; визуальное оформление остаётся отдельной последующей задачей.