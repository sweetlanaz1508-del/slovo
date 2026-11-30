# API v0.1.0

Все функции — чистые (без ввода-вывода, без сети). Входные объекты не изменяются. Данные — JSON.

## Входные структуры

**catalog** — справочник преподавателя
```json
{ "topics": [{"id","name"}], "skills": [{"id","name","topicId"}], "misconceptions": [{"id","label","kind","studentHint?"}] }
```
`kind` ∈ `slip | inattention | term_unknown | rule_not_understood | rule_misapplied | concept_confusion | systematic_misconception | unclassified`. **Вид ошибки задаёт преподаватель**, система его не выдумывает. `studentHint` — единственный текст заблуждения, который может попасть к ученику.

**work** — диагностическая работа
```json
{ "id","title","teacherId", "misconceptions?": [...], "tasks": [ Task ] }
```
**Task (общие поля):** `id, type, skillId, difficulty (1|2|3), prompt, purpose? (basic|application|discrimination|explanation|transfer)`

| type | Поля проверки | Ответ ученика |
|---|---|---|
| `single_choice` | `options[{id,text}], correct, distractorMisconceptions?{optId:miscId}` | `"id"` |
| `multi_choice` | `options, correct[], distractorMisconceptions?` | `["id",…]` |
| `short_text` | `accepted[], knownWrong?[{text,misconceptionId}], slipDistance? (0–2), slipCredit?, matchMode? exact`, `normalization?` | строка |
| `error_correction` | как `short_text`, `matchMode` по умолчанию `contains` | строка |
| `numeric` | `correct, tolerance?, toleranceType? abs\|rel, knownWrong?[{value,misconceptionId}]` | число или строка («2,5») |
| `matching` | `left[], right[], correct{leftId:rightId}` | `{leftId:rightId}` |
| `classification` | `items[], categories[{id,label}], correct{itemId:catId}` | `{itemId:catId}` |
| `sequence` | `items[]` (в порядке показа ≠ правильному), `correctOrder[]` | `["id",…]` |
| `explanation` | `criteria[{id,label,anyOf[основы],weight?,required?}], passThreshold?` | строка |
| `extended` | как `explanation`; **всегда** предварительная оценка | строка |

Текст нормализуется: регистр, ё/е, пунктуация, пробелы. Критерии `anyOf` сравниваются как **основы слов** (подстрока): `"провероч"` ловит «проверочное», «проверочного».

**submission**: `{ studentId, sessionId, submittedAt (ISO), answers: { taskId: ответ } }`. Отсутствующий/пустой ответ = пропуск (не ошибка).

## Функции

| Функция | Назначение |
|---|---|
| `validateWork(work,{catalog})` → `{valid,errors[],warnings[]}` | Структурная и смысловая проверка заданий |
| `validateSubmission(work,submission)` | Проверка отправки |
| `evaluateSubmission(work,submission,{config,catalog})` → **SessionResult** | Проверка ответов; бросает `ValidationError` при плохом входе |
| `createStudentModel({studentId,teacherId})` | Пустая модель |
| `updateStudentModel(model,sessionResult)` → новая модель | Добавляет сессию; бросает `OwnershipError` при чужом преподавателе/ученике |
| `applyTeacherReview(model,{sessionId,taskId,score,reviewerId,reviewedAt?,note?})` | Единственный способ засчитать «ответ на проверке»; пишет аудит в `model.reviews` |
| `analyzeStudent(model,{catalog,config,now,upToSessionIndex?})` | Уровни, статусы, заблуждения, гипотезы, темы |
| `buildHistory(model,…)` / `compareWithPrevious(model,…)` | Динамика / сравнение двух последних диагностик |
| `recommendNext(model,analysis,bank,{catalog,config})` | Предложения (`status:"proposed"`, `requiresTeacherApproval:true`) |
| `buildTeacherReport(…)` / `renderTeacherReportMarkdown(report)` | Отчёт преподавателя |
| `buildStudentFeedback({analysis,sessionResult,catalog,work,publish})` | `published:false`, пока `publish !== true` |
| `toStudentView(work)` | Ученический вид (белый список полей) |
| `annotateWithHypotheses(sessionResult,work,provider,opts)` | Необязательный ИИ-слой; только гипотезы |
| `runDiagnostic({work,submission,catalog,model,bank,config,now,publishStudentFeedback,aiHypotheses})` | Сквозной вызов |

## SessionResult.results[i]
`taskId, skillId, type, difficulty, answered, valid, correct, score (0..1), completeness, provisional, criteriaMet[], criteriaMissed[], errorTags[{kind,misconceptionId?,hypothesis}], answerRecord`.
- `provisional:true` — предварительная оценка (развёрнутые/неполно совпавшие объяснения): **не влияет** на уровень навыка до `applyTeacherReview`.
- Свидетельство уровня = `answered && valid && !provisional`. Пропуски и неверный формат уровень не снижают.

## Статусы навыка
`not_checked → insufficient_data → forming → partial → mastered`, а также `needs_recheck` (давность > `recheckAfterDays`). Подтверждённое заблуждение не даёт статуса «освоено».

## Конфигурация (`DEFAULT_CONFIG`)
`minTasksForLevel 3`, `minTasksForMastered 4`, `masteredThreshold 0.85`, `partialThreshold 0.6`, `recheckAfterDays 30`, `dropThreshold 0.25`, `difficultyWeights {1:1,2:1.5,3:2}`, `misconceptionRecurringMin 2`, `misconceptionSystematicMin 3`, `maxStoredAnswerLength 500`, `maxRecommendationsPerSkill 3`. Неизвестные ключи и несогласованные значения отклоняются. Значения — стартовые, не научно калиброванные.

## Хранение
Модуль ничего не хранит. `model` (JSON) сохраняет платформа. `schemaVersion` = 1 — при изменении формата будет увеличен.

## Ошибки
`ValidationError{issues:[{path,code,message}]}`, `OwnershipError`.

---
## Изменения v0.1.1 (актуальные сигнатуры)
- `toStudentView(work, {secret, salt})` — секрет платформы ≥16 символов обязателен для работ с `sequence`/`matching`; `salt` — например `studentId:sessionId`.
- `auditStudentView(work, view)`; `validateStudentSubmission(view, submission)` → только коды.
- `validateWork(work, {catalog, checkRefs=true})`; `validateBank`; `validateStudentModel`; `validateSessionResult` (внутри `updateStudentModel`).
- `applyTeacherReview(model, review, {config})` — порог `reviewPassThreshold` (0.7, предварительный).
- `decideRecommendation(rec, {decision, reviewerId, decidedAt, edit, note})`: `reviewerId === rec.teacherId`; подлинность reviewerId — забота платформы.
- `buildStudentFeedback({analysis, sessionResult, catalog, work, bank, publish})`: без `publish:true` → `published:false`; `publish:true` требует `work`.
- Новое действие рекомендации `teacher_review`; `recommendNext` помечает рекомендации `preliminary:true`.
- `buildLessonDesignerSnapshot` / `validateLessonDesignerSnapshot` — см. LESSON_DESIGNER_INTERFACE.md.
- Все публичные функции бросают только `ValidationError`/`OwnershipError`; `EXPORT_AUDIENCE` классифицирует выход как teacher/student/neutral.
- Новые ключи конфигурации: `maxAnswerLength` (20000), `reviewPassThreshold`; неизвестные ключи отклоняются. `THRESHOLDS_STATUS.validated=false`.
