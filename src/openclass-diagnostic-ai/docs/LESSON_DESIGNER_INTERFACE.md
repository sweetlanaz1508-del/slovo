# Интерфейс для будущей интеграции с AI Lesson Designer (контракт v1, предлагаемый)

Интеграция **не выполнена**. Модуль самостоятелен; AI Lesson Designer не заменяется. Это только совместимый формат данных и требования.

## Поток данных (односторонний: Diagnostic → Lesson Designer)
1. Платформа: `toStudentView(work, {secret, salt})` → ученик → `validateStudentSubmission(view, submission)`.
2. `runDiagnostic(...)` или `evaluateSubmission` → `updateStudentModel` → `analyzeStudent` → `recommendNext`.
3. Преподаватель: `decideRecommendation(rec, {decision:'approve'|..., reviewerId, decidedAt, edit?, note?})` (reviewerId обязан совпасть с владельцем).
4. `buildLessonDesignerSnapshot({model, analysis, recommendations, catalog, generatedAt})` → Lesson Designer проверяет `validateLessonDesignerSnapshot(snapshot)`.

## Выход: `openclass.diagnostic-snapshot` v1
```
contract {name, version:1}; generatedAt; source {module, moduleVersion, modelSchemaVersion, sessionIds[]}
methodology {…, preliminary:true}; owner {teacherId}; student {studentId}
skills[] {skillId, topicId, status, level, confidence, evidenceCount, lastCheckedAt, pendingTeacherReview,
          confirmedDifficulties[{misconceptionId, kind, status, distinctTasks}], hypotheses[{type, hypothesis:true}]}
approvedRecommendations[] {skillId, action, rationale, suggestedTaskIds[], decidedAt}   // только утверждённые владельцем
excludedTaskIds[]   // что уже выдавалось — не повторять
notIncluded: ответы учеников, правильные ответы, критерии, заметки преподавателя, неутверждённые рекомендации
```
Статусы навыка: `no_data`, `insufficient_data`, `needs_work`/`partial`/`mastered`, `needs_recheck` (см. API.md). `level` и `confidence` — предварительные эвристики.

## Входы со стороны Lesson Designer (предложение, не реализовано)
Банк заданий `bank[]` (с `id`, `skillId`, `difficulty`) и каталог навыков/тем/заблуждений. Идентификаторы заданий и навыков должны быть стабильными.

## Правила потребителя
- Проверять `contract.name/version`; неизвестную версию отклонять; поля добавлять только с новой версией контракта.
- Не использовать `level` как оценку/отметку; не показывать снимок ученику.
- `hypotheses` — только справка, не основание для решений.
- Хранить `moduleVersion` и `generatedAt` вместе с производными материалами; при смене версии контракта — миграция на стороне платформы.
- Снимок содержит данные о ребёнке (`studentId`): передача только внутри платформы, без внешних сервисов; тестовые данные — только синтетические.
