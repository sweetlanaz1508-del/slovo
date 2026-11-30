// Запуск: node examples/run-example.js   (из корня проекта)
// Данные синтетические. Результаты пишутся в examples/output/.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { runDiagnostic, toStudentView, auditStudentView, decideRecommendation, buildLessonDesignerSnapshot } from '../src/index.js';

// Секрет платформы для порядка ответов в ученическом виде. В примере — демонстрационная константа; в продукте хранится в секретах платформы.
const SECRET = 'demo-secret-only-for-examples-0001';
const dir = dirname(fileURLToPath(import.meta.url));
const load = (f) => JSON.parse(readFileSync(join(dir, f), 'utf8'));
const out = join(dir, 'output');
mkdirSync(out, { recursive: true });
const save = (f, data) => writeFileSync(join(out, f), typeof data === 'string' ? data : JSON.stringify(data, null, 2));

const catalog = load('catalog.json');
const work1 = load('work-1-initial.json');
const work2 = load('work-2-recheck.json');
const extra = load('bank-extra.json').tasks;
const bank = [...work1.tasks, ...work2.tasks, ...extra];

save('student-view-work-1.json', toStudentView(work1, { secret: SECRET }));
const audit = auditStudentView(work1, toStudentView(work1, { secret: SECRET }));
if (!audit.ok) throw new Error('Ученический вид раскрывает ответы: ' + JSON.stringify(audit.issues));

// Сессия 1 (первичная диагностика)
const r1 = runDiagnostic({ work: work1, submission: load('submission-1.json'), catalog, bank, now: '2026-10-01T12:00:00Z' });
save('report-1.md', r1.teacherReportMarkdown);
save('report-1.json', r1.teacherReport);

// Сессия 2 (повторная), модель продолжается
const r2 = runDiagnostic({
  work: work2, submission: load('submission-2.json'), catalog, bank, model: r1.model,
  now: '2026-11-18T12:00:00Z', publishStudentFeedback: true
});
save('report-2.md', r2.teacherReportMarkdown);
save('report-2.json', r2.teacherReport);
save('student-feedback-2.json', r2.studentFeedback);
save('student-model.json', r2.model);

// Контракт для AI Lesson Designer: только утверждённые преподавателем рекомендации (интеграция не выполняется).
const approved = decideRecommendation(r2.recommendations[0], { decision: 'approved', reviewerId: work2.teacherId, decidedAt: '2026-11-18T12:30:00Z' });
save('lesson-designer-snapshot.json', buildLessonDesignerSnapshot({ model: r2.model, analysis: r2.analysis, recommendations: [approved, ...r2.recommendations.slice(1)], catalog }));

console.log(r2.teacherReportMarkdown);
console.log('--- Обратная связь ученику ---');
console.log(r2.studentFeedback.lines.join('\n'));
