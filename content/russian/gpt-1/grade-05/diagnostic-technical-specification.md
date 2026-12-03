# Диагностика 5 класса — техническая спецификация
**Код комплекта:** SL-RU-05-PRI-001  
**Версия спецификации:** 1.0.0  
**Статус:** DATA_SPEC_DRAFT · учительский ключ r15 методически скорректирован; спецификация ожидает финального согласования; исполняемое приложение ещё не создано и не протестировано.

**Единственное рабочее место комплекта:** `SLOVO — ЕДИНОЕ РАБОЧЕЕ ПРОСТРАНСТВО/01_МЕТОДИКА/00_ДИАГНОСТИКА/`
## 1. Идентификатор и общие правила
- code: SL-RU-05-PRI-001
- grade: 5
- subject: Русский язык
- diagnostic_type: primary_individual
- estimated_sessions: 2
- points_max: 150
- reading_aloud: qualitative_only
- storage: per_student_session
- no_paid_api: true
- no_external_ai_required: true

## 2. Структура задания и баллов
Общий максимум проверен арифметически: 3+12+4+5+6+6+10+6+6+10+6+8+8+7+5+10+5+5+6+5+5+12 = 150.

| ID | Номер в уроке | Навык | Максимум |
| --- | --- | --- | --- |
| READ_ORAL | 1 | Техника чтения (качественно) | 0 |
| T01_TITLE | 2 | Чтение и понимание: заглавие | 3 |
| T02_BOOK_QUESTIONS | 3 | Чтение и понимание: шесть вопросов учебника | 12 |
| T03_PLAN | 4 | План текста | 4 |
| T04_RETELL | 5 | Близкий к тексту пересказ | 5 |
| T05_TEXT_TYPES | 6 | Описание, повествование, рассуждение | 6 |
| T06_PHONETICS | 7 | Звуко-буквенный анализ | 6 |
| T07_LEXICOLOGY | 8 | Значение слов, переносное значение, паронимы, омонимы | 10 |
| T08_MORPHEMIC | 9 | Состав и образование слова | 6 |
| T09_SUFFIXES | 10 | Суффиксы -чик/-щик, -ек/-ик | 6 |
| T10_ORTHO_CLASSIFY | 11 | Классификация орфограмм | 10 |
| T11_PREFIXES | 12 | Приставки, ы/и после приставок | 6 |
| T12_HUSHING_CYRILLIC | 13 | Шипящие, Ц, разделительные Ъ/Ь | 8 |
| T13_ROOT_ALTERNATION | 14 | Чередующиеся гласные в корне | 8 |
| T14_NOUNS | 15 | Грамматические признаки существительных | 7 |
| T15_ADJECTIVES | 16 | Полные/краткие формы, согласование и падеж | 5 |
| T16_VERBS | 17 | Вид, возвратность, инфинитив, спряжение | 10 |
| T17_PARTS_OF_SPEECH | 18 | Самостоятельные и служебные части речи | 5 |
| T18_PHRASE_TYPES | 19 | Типы словосочетаний, способы связи | 5 |
| T19_GRAMMAR_BASE | 20 | Грамматическая основа, подлежащее, сказуемое | 6 |
| T20_SENTENCE_MEMBERS | 21 | Второстепенные и однородные члены | 5 |
| T21_COMPLEX_DIRECT | 22 | Сложное предложение и прямая речь | 5 |
| T22_DICTATION | 23 | Диктант и самопроверка | 12 |

## 3. Канонический литературный источник
- source: «Родная литература. Хрестоматия для 5 класса», 1968, с. 8–10
- work: «Морозко»
- source_url: https://ru.djvu.online/file/Pz8CfWQv6syr7
- hide_title_until_student_titles: true
- read_mode: student_aloud_individual
- teacher_reads_simultaneously: false
- student_opens_textbook: false
- teacher_displays_scan: true
- book_questions: 6 original questions from source
- plan_and_retelling: use textbook tasks
- avoid_OCR_retyping: true

## 4. Поля сессии ученика
Каждая сессия должна хранить:
- student_id (внутренний случайный код, не ФИО в имени файла);
- class_grade = 5;
- diagnostic_code;
- diagnostic_version;
- session_date and session_part;
- curriculum_line and topics_not_studied;
- responses by task_id;
- score by task_id;
- independence_status: S/U/P/N/I/NP;
- study_status: studied/not_studied/not_checked;
- teacher_observation;
- follow_up_probe and probe_result;
- reading_notes;
- title_before_reveal and title_rationale;
- final_profile and teacher_conclusion;
- created_at / updated_at.

## 5. Типы ответа и отображение
- устный ответ: преподаватель фиксирует краткое содержание или заметку;
- выбор варианта: click/tap;
- классификация: распределить по колонкам/категориям;
- текстовый ответ: поле ввода;
- письменная работа: тетрадь/загрузка фото в будущем;
- диктант: экран учителя скрыт от ученика, преподаватель читает текст, запись ученика фиксируется преподавателем.
Не показывать правильные ответы, баллы или учительские критерии на экране ученика.

## 6. Экран учителя
- карточка ученика и дата;
- отдельная панель наблюдений за чтением вслух;
- список заданий с максимумом;
- поля баллов, самостоятельности, изученности и комментария;
- триггер дополнительной пробы при ошибке/неуверенном ответе;
- сводка по навыкам;
- итоговое заключение и маршрут первых занятий;
- экспорт JSON и CSV.

## 7. Схема итогового профиля
Непересекающиеся группы:
- reading_comprehension: 19;
- written_speech: 5;
- text_types: 6;
- phonetics: 6;
- lexicology: 10;
- morphemics_word_formation: 12;
- orthography: 32;
- morphology: 27;
- syntax_punctuation: 21;
- dictation: 12.
Total = 150. Reading_aloud qualitative, zero score.

## 8. Требования к реализации
Первая версия может быть автономным локальным веб-приложением без платного API, без хостинга и без внешнего ИИ. Не добавлять внешние ключи, платные SDK и сетевые вызовы. Ответы хранятся локально и экспортируются; до полноценной многопользовательской платформы не называть это синхронизированной системой.

## 9. Критерии готовности
Пакет не считается готовым, пока не выполнены:
1. проверка корректности JSON данных и ключей;
2. проверка идентичности task_id в ученических данных, teacher_key и CSV;
3. проверка суммы максимумов 150;
4. запуск на Windows без сети;
5. проверка всех типов ответов;
6. сохранение после обновления страницы;
7. экспорт JSON/CSV и повторный импорт;
8. раздельные сессии учеников;
9. скрытие ключей/авторского заголовка на ученическом экране;
10. функциональное тестирование обеих ролей.

## 10. Черновой machine-readable manifest
Ниже — структурированный реестр заданий для последующей генерации student_data.json, teacher_key.json и CSV. Это спецификация данных, не исполняемое приложение.
```json
{
  "diagnosticCode": "SL-RU-05-PRI-001",
  "version": "1.0.0",
  "grade": 5,
  "subject": "Русский язык",
  "maxScore": 150,
  "reading": {
    "sourceTitle": "Родная литература. Хрестоматия для 5 класса",
    "sourceYear": 1968,
    "sourcePages": "8-10",
    "work": "Морозко",
    "sourceUrl": "https://ru.djvu.online/file/Pz8CfWQv6syr7",
    "hideTitleBeforeStudentNaming": true,
    "oralReadingScored": false
  },
  "independenceStatuses": ["S", "U", "P", "N", "I", "NP"],
  "studyStatuses": ["studied", "not_studied", "not_checked"],
  "tasks": [
    {"id":"T01_TITLE","max":3,"skill":"reading_comprehension"},
    {"id":"T02_BOOK_QUESTIONS","max":12,"skill":"reading_comprehension"},
    {"id":"T03_PLAN","max":4,"skill":"reading_comprehension"},
    {"id":"T04_RETELL","max":5,"skill":"written_speech"},
    {"id":"T05_TEXT_TYPES","max":6,"skill":"text_types"},
    {"id":"T06_PHONETICS","max":6,"skill":"phonetics"},
    {"id":"T07_LEXICOLOGY","max":10,"skill":"lexicology"},
    {"id":"T08_MORPHEMIC","max":6,"skill":"morphemics_word_formation"},
    {"id":"T09_SUFFIXES","max":6,"skill":"morphemics_word_formation"},
    {"id":"T10_ORTHO_CLASSIFY","max":10,"skill":"orthography"},
    {"id":"T11_PREFIXES","max":6,"skill":"orthography"},
    {"id":"T12_HUSHING_CYRILLIC","max":8,"skill":"orthography"},
    {"id":"T13_ROOT_ALTERNATION","max":8,"skill":"orthography"},
    {"id":"T14_NOUNS","max":7,"skill":"morphology"},
    {"id":"T15_ADJECTIVES","max":5,"skill":"morphology"},
    {"id":"T16_VERBS","max":10,"skill":"morphology"},
    {"id":"T17_PARTS_OF_SPEECH","max":5,"skill":"morphology"},
    {"id":"T18_PHRASE_TYPES","max":5,"skill":"syntax_punctuation"},
    {"id":"T19_GRAMMAR_BASE","max":6,"skill":"syntax_punctuation"},
    {"id":"T20_SENTENCE_MEMBERS","max":5,"skill":"syntax_punctuation"},
    {"id":"T21_COMPLEX_DIRECT","max":5,"skill":"syntax_punctuation"},
    {"id":"T22_DICTATION","max":12,"skill":"dictation"}
  ],
  "qualitativeTasks": [
    {"id":"READ_ORAL","score":false,"fields":["accuracy","pace","prosody","selfCorrection","teacherCorrection","comprehension"]}
  ],
  "sessionFields": ["studentId","date","curriculumLine","notStudiedTopics","responses","scores","independence","studyStatus","teacherObservations","followUpProbes","readingNotes","profile","teacherConclusion"]
}
```
## 11. Контракт результата ученика
Каждая запись response должна содержать taskId, answer (или answerSummary для устных ответов), earnedScore, maxScore, independenceStatus, studyStatus, teacherObservation, optional followUpProbe. Не хранить ФИО в имени JSON/CSV-файла: использовать внутренний код ученика; персональные данные вводить только в локальную карточку с соответствующими ограничениями доступа.
## 12. Дополнительные пробы, вне базовой суммы
Эти задания вызываются по педагогической гипотезе и только при подтверждённой изученности темы. Они не добавляют баллы к базовым 150 и не включаются в общий процент.
```json
{
  "optionalProbes": [
    {"id":"PR01_NE_PARTS_OF_SPEECH","topic":"НЕ с существительными, прилагательными и глаголами","score":false},
    {"id":"PR02_SOFT_SIGN_NOUNS","topic":"Ь после шипящих на конце существительных","score":false},
    {"id":"PR03_ADDRESS","topic":"Обращение и пунктуация","score":false},
    {"id":"PR04_GENERALIZING_WORD","topic":"Обобщающее слово при однородных членах","score":false},
    {"id":"PR05_ROOT_ALTERNATION_EXTENDED","topic":"Дополнительные корни с чередованием","score":false},
    {"id":"PR06_WORD_FORMATION_CHAIN","topic":"Словообразовательная цепочка и чередование в морфемах","score":false}
  ]
}
```
## 13. Нормативный источник
ФРП «Русский язык. 5–9 классы», Минпросвещения России, 2025, раздел «5 класс»: https://edsoo.ru/wp-content/uploads/2025/07/2025_ooo_frp_russkij-yazyk_5-9.pdf. Дополнительные пробы предназначены для покрытия отдельных пунктов программы, не представленных в основной выборке или требующих проверки по итогам ответа ученика.
## Источник и визуальная логика предъявления
**Литературный первоисточник:** русская народная сказка «Морозко», «Родная литература. Хрестоматия для 5 класса», В. В. Голубков, А. П. Алексич, С. М. Браиловская, 9-е издание, «Просвещение», 1968, печатные с.8–10. Использовать именно скан страниц; текст не перепечатывать по OCR, чтобы не внести искажения.
**Порядок предъявления:** заголовок «Морозко» и помета «Русская народная сказка» скрыты до самостоятельного чтения и придумывания названия ребёнком; после ответа раскрыть оригинальные сведения. Ребёнок читает вслух самостоятельно, преподаватель слушает. Фрагменты показывать на отдельных последовательных экранах с крупным шрифтом; одна задача — один экран; иллюстрации не должны закрывать текст или раскрывать сюжет заранее. Ключи и подсказки не показывать ученику; режимы ученика и преподавателя разделить.
**Визуальный статус:** в старом реестре `SL05 — 03 Иллюстрации` были только требования и список планируемых активов; отдельные изображения не загружены и не созданы. Не создавать новый вложенный реестр; визуальный набор не считать условием готовности методики. При первом прототипе допустимы устный ответ, чат или запись в тетради с показом камеры.