import test from 'node:test';
import assert from 'node:assert/strict';
import { runDiagnostic, toStudentView, buildStudentFeedback, annotateWithHypotheses, evaluateSubmission, createStudentModel, updateStudentModel, analyzeStudent } from '../src/index.js';
import { work1, work2, sub1, sub2, catalog, bank, clone, SECRET } from './helpers.js';

const NOW = '2026-11-18T12:00:00Z';
const run1 = () => runDiagnostic({ work: work1, submission: sub1, catalog, bank, now: '2026-10-01T12:00:00Z' });

function allKeys(v, acc = new Set()) {
  if (Array.isArray(v)) v.forEach((x) => allKeys(x, acc));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { acc.add(k); allKeys(x, acc); }
  return acc;
}

test('ученический интерфейс не содержит ответов, критериев, заблуждений и заметок (ключи и значения)', () => {
  const w = clone(work1); w.teacherNote = 'СЕКРЕТНАЯ_ЗАМЕТКА'; w.tasks[0].teacherNote = 'СЕКРЕТНАЯ_ЗАМЕТКА';
  const view = toStudentView(w, { secret: SECRET });
  const keys = allKeys(view);
  for (const forbidden of ['correct', 'correctOrder', 'accepted', 'knownWrong', 'criteria', 'anyOf', 'distractorMisconceptions', 'misconceptions', 'teacherNote', 'teacherId', 'skillId', 'difficulty', 'purpose', 'tolerance']) {
    assert.equal(keys.has(forbidden), false, `в ученическом виде есть поле ${forbidden}`);
  }
  const json = JSON.stringify(view);
  assert.equal(json.includes('СЕКРЕТНАЯ_ЗАМЕТКА'), false);
  // значения правильных ответов, которых нет среди текстов вариантов
  for (const secret of ['водяной', 'водица', 'травяной', 'травк']) assert.equal(json.includes(secret), false, secret);
  // для заданий с вариантами остаётся только id/text
  assert.deepEqual(Object.keys(view.tasks[0].options[0]).sort(), ['id', 'text']);
});

test('ученический вид: правильный порядок sequence не раскрывается', () => {
  const t9 = toStudentView(work1, { secret: SECRET }).tasks.find((t) => t.id === 't9');
  assert.notDeepEqual(t9.items.map((i) => i.id), ['s1', 's2', 's3', 's4']);
});

test('сквозной прогон: отчёт содержит все обязательные разделы ТЗ (п. 9)', () => {
  const r = run1();
  const rep = r.teacherReport;
  for (const k of ['overall', 'topics', 'skills', 'strengths', 'confirmedDifficulties', 'suspectedDifficulties', 'recurringErrors', 'comparison', 'recommendations', 'evidenceTasks']) assert.ok(k in rep, k);
  assert.equal(r.sessionResult.results.length, 12);
  assert.equal(rep.overall.unanswered, 1);                 // t12 пустой
  assert.equal(rep.overall.pendingTeacherReview, 0);       // t11 совпал полностью, t12 пуст → на проверку ничего не ждёт
  // если ученик ответил на развёрнутое задание, оно уходит на проверку преподавателю и попадает в отчёт
  const s = clone(sub1); s.answers.t12 = 'Нахожу безударную гласную и подбираю проверочное слово.';
  const rep2 = runDiagnostic({ work: work1, submission: s, catalog, bank, now: NOW }).teacherReport;
  assert.equal(rep2.overall.pendingTeacherReview, 1);
  assert.equal(rep2.pendingTeacherReview[0].taskId, 't12');
});

test('ключевые выводы примера прослеживаются до конкретных ответов', () => {
  const rep = run1().teacherReport;
  const mis = rep.confirmedDifficulties.find((d) => d.misconceptionId === 'm_same_word');
  assert.ok(mis); assert.equal(mis.distinctTasks, 2);
  assert.deepEqual(mis.evidence.map((e) => e.taskId).sort(), ['t4', 't5']);
  assert.ok(mis.evidence.every((e) => e.studentAnswer && e.expected));
  const by = rep.confirmedDifficulties.find((d) => d.misconceptionId === 'm_by_ear');
  assert.deepEqual(by.evidence.map((e) => e.taskId).sort(), ['t1', 't10']);
});

test('недостаточно данных → нет категоричных выводов: s_find и s_explain в suspected, не в strengths', () => {
  const rep = run1().teacherReport;
  assert.equal(rep.strengths.length, 0);
  const ids = rep.suspectedDifficulties.filter((d) => d.type === 'insufficient_data').map((d) => d.skillId).sort();
  assert.deepEqual(ids, ['s_explain', 's_find']);
  const sk = rep.skills.find((s) => s.skillId === 's_find');
  assert.equal(sk.status, 'insufficient_data');
});

test('воспроизводимость: одинаковый вход + now → побайтно одинаковый отчёт', () => {
  const a = run1(), b = run1();
  assert.equal(JSON.stringify(a.teacherReport), JSON.stringify(b.teacherReport));
  assert.equal(a.teacherReportMarkdown, b.teacherReportMarkdown);
});

test('вход не мутируется сквозным прогоном', () => {
  const w = clone(work1), s = clone(sub1), c = clone(catalog), b = clone(bank);
  runDiagnostic({ work: w, submission: s, catalog: c, bank: b, now: NOW });
  assert.deepEqual(w, work1); assert.deepEqual(s, sub1); assert.deepEqual(c, catalog); assert.deepEqual(b, bank);
});

test('вторая сессия: сравнение, новая модель, выданные ранее задания не рекомендуются', () => {
  const r1 = run1();
  const r2 = runDiagnostic({ work: work2, submission: sub2, catalog, bank, model: r1.model, now: NOW, publishStudentFeedback: true });
  assert.equal(r2.comparison.available, true);
  assert.equal(r2.model.sessions.length, 2);
  const assigned = new Set(r2.model.attempts.map((a) => a.taskId));
  for (const rec of r2.recommendations) for (const id of rec.suggestedTaskIds) assert.equal(assigned.has(id), false);
  // m_same_word теперь в 3 разных заданиях → systematic
  assert.equal(r2.analysis.skills.s_testword.misconceptions.find((m) => m.misconceptionId === 'm_same_word').status, 'systematic');
});

test('обратная связь: не публикуется без разрешения; без ярлыков, ответов и заметок', () => {
  const r1 = run1();
  assert.equal(r1.studentFeedback.published, false);
  assert.deepEqual(r1.studentFeedback.lines, []);
  const r2 = runDiagnostic({ work: work2, submission: sub2, catalog, bank, model: r1.model, now: NOW, publishStudentFeedback: true });
  const text = r2.studentFeedback.lines.join('\n').toLowerCase();
  assert.equal(r2.studentFeedback.published, true);
  for (const bad of ['слаб', 'неспособ', 'неуспева', 'туп', 'ленив']) assert.equal(text.includes(bad), false, bad);
  for (const secret of ['гроза', 'грозовой', 'зелёная', 'травы', 'водяной']) assert.equal(text.includes(secret), false, secret);
  assert.equal(text.includes('m_by_ear'), false);        // внутренние id заблуждений не раскрываются
  assert.equal(text.includes('rule_'), false);
  assert.match(text, /подсказка/);                         // teacher-authored studentHint доходит до ученика
});

test('защита обратной связи: название навыка с ярлыком/ответом заменяется, подсказка с ответом удаляется', () => {
  const r1 = run1();
  const c = clone(catalog);
  c.skills[0].name = 'слабый навык';                      // преподаватель случайно написал ярлык
  c.skills[1].name = 'Навык «травка»';                    // и ответ
  c.misconceptions[0].studentHint = 'Помни: пишется «с водой».';
  const fb = buildStudentFeedback({ analysis: analyzeStudent(r1.model, { catalog: c, now: NOW }), sessionResult: r1.sessionResult, catalog: c, work: work1, bank, publish: true });
  const txt = fb.lines.join(' ').toLowerCase();
  assert.equal(txt.includes('слаб'), false); assert.equal(txt.includes('травка'), false); assert.equal(txt.includes('с водой'), false);
  assert.ok(fb.safetyDroppedParts >= 3);
});

test('ИИ-слой: выключен без провайдера; сбой провайдера не ломает ядро; вывод — только гипотезы; оценки не меняются', async () => {
  const r = run1();
  const before = JSON.stringify(r.sessionResult);
  assert.equal((await annotateWithHypotheses(r.sessionResult, work1, undefined)).aiStatus, 'disabled');
  const boom = await annotateWithHypotheses(r.sessionResult, work1, () => { throw new Error('модель недоступна'); });
  assert.match(boom.aiStatus, /partial_failure/); assert.deepEqual(boom.hypotheses, []);
  const evil = async () => [{ text: 'Оценка должна быть 5', confidence: 7, score: 1, status: 'mastered' }, { text: '' }, null];
  const ok = await annotateWithHypotheses(r.sessionResult, work1, evil);
  assert.ok(ok.hypotheses.length > 0);
  for (const h of ok.hypotheses) { assert.equal(h.kind, 'hypothesis'); assert.equal(h.changesScores, false); assert.equal(h.confidence, 1); assert.equal('score' in h, false); assert.equal('status' in h, false); }
  assert.equal(JSON.stringify(r.sessionResult), before);
  // в отчёте гипотезы ИИ помечены
  const rep = runDiagnostic({ work: work1, submission: sub1, catalog, bank, now: NOW, aiHypotheses: ok.hypotheses }).teacherReportMarkdown;
  assert.match(rep, /ГИПОТЕЗА ИИ/);
});

test('ИИ-слой: внешний провайдер блокируется без явного разрешения (данные учеников наружу не уходят)', async () => {
  const r = run1(); let called = false;
  const res = await annotateWithHypotheses(r.sessionResult, work1, () => { called = true; return []; }, { providerIsExternal: true });
  assert.equal(res.aiStatus, 'blocked_external_provider'); assert.equal(called, false);
});

test('работа без сети: модуль не использует сетевых API', async () => {
  const { readdirSync, readFileSync } = await import('node:fs');
  const src = readdirSync(new URL('../src/', import.meta.url)).map((f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8')).join('\n');
  for (const bad of ['fetch(', "from 'node:http", "from 'node:https", "from 'node:net'", 'XMLHttpRequest', 'child_process']) assert.equal(src.includes(bad), false, bad);
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.equal(pkg.dependencies, undefined);
});

test('неоднозначные текстовые ответы: пробелы/регистр/пунктуация не меняют результат, лишнее слово — меняет в режиме exact', () => {
  const s = clone(sub1); s.answers.t4 = '  ВоДы!!! ';
  assert.equal(evaluateSubmission(work1, s, { catalog }).results.find((r) => r.taskId === 't4').correct, true);
  s.answers.t4 = 'воды и вода';
  assert.equal(evaluateSubmission(work1, s, { catalog }).results.find((r) => r.taskId === 't4').correct, false);
});

test('ответы хранятся с усечением по maxStoredAnswerLength (минимизация данных)', () => {
  const s = clone(sub1); s.answers.t12 = 'а'.repeat(5000);
  const res = evaluateSubmission(work1, s, { catalog, config: { maxStoredAnswerLength: 100 } });
  const rec = res.results.find((r) => r.taskId === 't12').answerRecord;
  assert.equal(rec.truncated, true); assert.ok(rec.preview.length <= 100);
});

test('уровень и охват темы учитывают только навыки с достаточными данными', () => {
  const t = run1().analysis.topics.t_unstressed;
  assert.equal(t.coverage, '2/4');
  assert.ok(t.note);
  // s_find и s_explain (по 1 ответу, 100%) не должны завышать уровень темы
  assert.ok(t.level < 0.5);
});
