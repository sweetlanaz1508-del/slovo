# Архитектура v0.1.1 (изменения v0.1.1 — см. AUDIT_REPORT.md и API.md)

```
                    ┌────────────── Integration API (src/index.js) ──────────────┐
 work, catalog ──►  │ validation ─► Assessment Engine ─► SessionResult           │
 submission    ──►  │                         │                                   │
                    │                         ▼                                   │
                    │   Knowledge Model  (updateStudentModel, applyTeacherReview) │
                    │        │                                                    │
                    │        ▼                                                    │
                    │   Learning Progress + Error Analyzer (analyzeStudent,       │
                    │        │      buildHistory, compareWithPrevious)            │
                    │        ├──► Adaptive Recommendation Engine                  │
                    │        ├──► Teacher AI Report   (содержит ответы/критерии)  │
                    │        └──► Student Feedback    (только по разрешению)      │
                    └────────────────────────────────────────────────────────────┘
        toStudentView(work) — отдельный белый список для ученика
        ai-layer (уровень B) ──► только гипотезы ──► отчёт (с пометкой), НЕ ядро
```

## Соответствие компонентам ТЗ (п. 3)
| Компонент ТЗ | Файл | Состояние |
|---|---|---|
| Assessment Engine | `assessment.js`, `validation.js`, `text.js` | реализован (10 типов) |
| Knowledge Model | `knowledge.js` | реализован (модель, история, статусы) |
| Error & Misconception Analyzer | `assessment.js` (разметка) + `knowledge.js` (агрегация) | базовый, по правилам преподавателя |
| Learning Progress Engine | `knowledge.js` | динамика и сравнение |
| Adaptive Recommendation Engine | `recommendations.js` | правила; автоматического назначения нет (этап 4) |
| Teacher AI Report | `report.js` | реализован |
| Student Feedback Engine | `feedback.js`, `student-view.js` | реализован (шаблонный) |
| Integration API | `index.js` | функции JS; HTTP/сервис — не реализованы |

## Границы
- Нет ввода-вывода, БД, сети, времени (кроме `Date.now()` при отсутствии `now`).
- Компоненты связаны только структурами данных (JSON) — любой заменяется отдельно.
- Владельческая проверка (`teacherId`) в `updateStudentModel`/`applyTeacherReview` — страховка, **не** замена изоляции данных на уровне платформы.

## Добавлено в v0.1.1
Модули `secrets.js` (фильтр утечек для обратной связи), `shuffle.js` (HMAC-перемешивание), `lesson-designer.js` (контракт снимка), `errors.js` (`guarded`), `student-view.js` (вид ученика + аудит). Граница доверия: teacher-экспорты не отдавать ученику (`EXPORT_AUDIENCE`).
