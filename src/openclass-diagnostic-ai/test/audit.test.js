import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import * as M from '../src/index.js';
import { work1, work2, sub1, sub2, catalog, bank, clone, miscs, SECRET } from './helpers.js';

const {
  toStudentView, auditStudentView, validateStudentSubmission, validateWork, validateBank, buildStudentFeedback, screenTeacherText,
  evaluateSubmission, checkAnswer, createStudentModel, updateStudentModel, applyTeacherReview, analyzeStudent, compareWithPrevious, buildHistory,
  recommendNext, decideRecommendation, runDiagnostic, buildLessonDesignerSnapshot, validateLessonDesignerSnapshot, resolveConfig, ValidationError, EXPORT_AUDIENCE
} = M;
const NOW = '2026-11-18T12:00:00Z';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');

// ---------- A. Утечки ответов ----------
const rnd = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

test('A1: sequence — порядок в ученическом виде никогда не равен правильному (300 случайных заданий, n=2..8)', () => {
  const r = rnd(7);
  for (let i = 0; i < 300; i++) {
    const n = 2 + Math.floor(r() * 7);
    const ids = Array.from({ length: n }, (_, k) => `s${k + 1}`);
    // худший случай: преподаватель перечислил шаги ровно в правильном порядке
    const w = { id: `w${i}`, title: 't', teacherId: 'T', tasks: [{ id: `q${i}`, type: 'sequence', skillId: 'k', difficulty: 1, prompt: 'p', items: ids.map((id) => ({ id, text: `шаг ${id}` })), correctOrder: ids }] };
    const v = toStudentView(w, { secret: SECRET }).tasks[0].items.map((x) => x.id);
    assert.notDeepEqual(v, ids, `n=${n}, i=${i}`);
    assert.deepEqual(v.slice().sort(), ids.slice().sort());                 // тот же набор шагов
    assert.deepEqual(toStudentView(w, { secret: SECRET }).tasks[0].items.map((x) => x.id), v);  // детерминированно
    assert.equal(auditStudentView(w, toStudentView(w, { secret: SECRET })).ok, true);
  }
});

test('A2: matching — правая колонка не повторяет порядок правильных пар (n=2..6)', () => {
  const r = rnd(11);
  for (let i = 0; i < 200; i++) {
    const n = 2 + Math.floor(r() * 5);
    const L = Array.from({ length: n }, (_, k) => ({ id: `l${k}`, text: `л${k}` }));
    const R = Array.from({ length: n }, (_, k) => ({ id: `r${k}`, text: `п${k}` }));
    const correct = Object.fromEntries(L.map((l, k) => [l.id, R[k].id]));      // правая колонка ровно «по порядку»
    const w = { id: `w${i}`, title: 't', teacherId: 'T', tasks: [{ id: 'q', type: 'matching', skillId: 'k', difficulty: 1, prompt: 'p', left: L, right: R, correct }] };
    const v = toStudentView(w, { secret: SECRET }).tasks[0];
    assert.equal(L.every((l, k) => v.right[k].id === correct[l.id]), false, `n=${n}`);
    assert.equal(auditStudentView(w, toStudentView(w, { secret: SECRET })).ok, true);
  }
});

test('A3: ученический вид — только белый список; посторонние поля задания не просачиваются', () => {
  const w = clone(work1);
  for (const t of w.tasks) Object.assign(t, { hint: 'СЕКРЕТ', solution: 'СЕКРЕТ', explanation: 'СЕКРЕТ', answerKey: 'СЕКРЕТ', notes: 'СЕКРЕТ', metadata: { a: 'СЕКРЕТ' } });
  w.tasks[0].options[0].isCorrect = true; w.tasks[0].options[0].note = 'СЕКРЕТ';
  const view = toStudentView(w, { secret: SECRET });
  assert.equal(JSON.stringify(view).includes('СЕКРЕТ'), false);
  assert.equal(JSON.stringify(view).includes('isCorrect'), false);
  assert.equal(auditStudentView(w, toStudentView(w, { secret: SECRET })).ok, true);
});

test('A4: auditStudentView ловит подделанный вид (лишнее поле, правильный порядок, правильное выравнивание, ответ в тексте)', () => {
  const view = toStudentView(work1, { secret: SECRET });
  const bad = clone(view);
  bad.tasks[0].correct = 'a';
  bad.tasks.find((t) => t.id === 't9').items = work1.tasks.find((t) => t.id === 't9').correctOrder.map((id) => ({ id, text: 'x' }));
  const t7 = work1.tasks.find((t) => t.id === 't7');
  bad.tasks.find((t) => t.id === 't7').right = t7.left.map((l) => ({ id: t7.correct[l.id], text: 'x' }));
  bad.tasks.find((t) => t.id === 't4').prompt = 'Напишите слово «воды»';
  const codes = auditStudentView(work1, bad).issues.map((i) => i.code);
  for (const c of ['forbidden_field', 'sequence_order_leak', 'matching_alignment_leak', 'answer_visible_in_text']) assert.ok(codes.includes(c), c);
});

test('A5: значения, известные только преподавателю, не встречаются в ученическом виде', () => {
  const j = JSON.stringify(toStudentView(work1, { secret: SECRET }));
  for (const secret of ['водяной', 'водица', 'травяной', 'травка', 'm_by_ear', 'm_same_word', 'distractor', 'knownWrong', 'teacher_demo_A']) assert.equal(j.includes(secret), false, secret);
});

test('A6: validateWork предупреждает о принимаемом ответе в тексте задания и о пустых/коротких основах критериев', () => {
  const w = clone(work1);
  w.tasks[3].prompt = 'Напишите проверочное слово «воды».';
  const v = validateWork(w, { catalog });
  assert.ok(v.warnings.some((x) => x.code === 'answer_in_prompt'));
  const w2 = clone(work1); w2.tasks[10].criteria[0].anyOf = ['!!!'];
  assert.ok(validateWork(w2, { catalog }).errors.some((x) => x.code === 'empty_stem'));
  const w3 = clone(work1); w3.tasks[10].criteria[0].anyOf = ['а'];
  assert.ok(validateWork(w3, { catalog }).warnings.some((x) => x.code === 'short_stem'));
});

test('A7: validateStudentSubmission не использует данные преподавателя и не раскрывает их в ошибках', () => {
  const view = toStudentView(work1, { secret: SECRET });
  assert.equal(validateStudentSubmission(view, sub1).valid, true);
  const garbage = { answers: { t1: 'zzz', t3: 'a', t7: { l9: 'r1' }, t9: ['s1', 's1'], nope: 1 } };
  const r = validateStudentSubmission(view, garbage);
  assert.equal(r.valid, false);
  for (const e of r.errors) assert.deepEqual(Object.keys(e).sort(), ['code', 'taskId']);
  const j = JSON.stringify(r);
  for (const secret of ['"a"', 'correct', 'водой', 'r3']) assert.equal(j.includes(secret.replace(/"/g, '')) && secret !== '"a"', false, secret);
  assert.equal(validateStudentSubmission(view, null).valid, false);
});

test('A8: неверный формат ответа не раскрывает правильный (результат содержит только служебный тег)', () => {
  const t = work1.tasks[0];
  const r = checkAnswer(t, { evil: 1 }, { miscs });
  assert.equal(r.valid, false);
  assert.equal(JSON.stringify(r).includes('"correct":"a"'), false);
  assert.deepEqual(r.errorTags.map((x) => x.kind), ['invalid_format']);
});

test('A9: каждый экспорт модуля классифицирован (teacher/student/neutral); ученическим функциям запрещено принимать закрытые данные без work', () => {
  for (const name of Object.keys(M)) assert.ok(Object.hasOwn(EXPORT_AUDIENCE, name), `экспорт ${name} не классифицирован в EXPORT_AUDIENCE`);
  for (const name of Object.keys(EXPORT_AUDIENCE)) assert.ok(name in M, `лишняя запись ${name}`);
  assert.deepEqual(Object.entries(EXPORT_AUDIENCE).filter(([, v]) => v === 'student').map(([k]) => k).sort(), ['buildStudentFeedback', 'toStudentView', 'validateStudentSubmission']);
  for (const v of Object.values(EXPORT_AUDIENCE)) assert.ok(['teacher', 'student', 'neutral'].includes(v));
});

// ---------- Б. Безопасность обратной связи ----------
const feedbackWith = (mut) => {
  const r1 = runDiagnostic({ work: work1, submission: sub1, catalog, bank, now: '2026-10-01T12:00:00Z' });
  const c = clone(catalog); mut(c);
  return buildStudentFeedback({ analysis: analyzeStudent(r1.model, { catalog: c, now: NOW }), sessionResult: r1.sessionResult, catalog: c, work: work1, bank, publish: true });
};
const hintDropped = (hint, extraTasks = []) => {
  const r1 = runDiagnostic({ work: work1, submission: sub1, catalog, bank, now: '2026-10-01T12:00:00Z' });
  const c = clone(catalog); c.misconceptions[0].studentHint = hint; delete c.misconceptions[1].studentHint;   // изолируем проверяемую подсказку
  const fb = buildStudentFeedback({ analysis: analyzeStudent(r1.model, { catalog: c, now: NOW }), sessionResult: r1.sessionResult, catalog: c, work: work1, bank: [...bank, ...extraTasks], publish: true });
  return { dropped: fb.safetyReport.some((x) => x.part === 'hint'), text: fb.lines.join(' ') };
};

test('Б1: подсказка с многословным принимаемым ответом удаляется', () => {
  assert.equal(hintDropped('Правильно: с водой.').dropped, true);
});
test('Б2: подсказка с формой слова-ответа и однословным ответом удаляется (воды / вода / водой)', () => {
  for (const h of ['Ответ — воды.', 'Подумай про вода и воды', 'Правильно «водой»', 'Напиши травку']) assert.equal(hintDropped(h).dropped, true, h);
});
test('Б3: числовой ответ в подсказке (цифрой, запятой, прописью, в допуске) удаляется', () => {
  const t = (c, tol, type) => ({ id: 'nn', type: 'numeric', skillId: 's_find', difficulty: 1, prompt: 'p', correct: c, tolerance: tol, toleranceType: type });
  assert.equal(hintDropped('Там две буквы.').dropped, true);       // молоко: 2 (прописью)
  assert.equal(hintDropped('Получится 2').dropped, true);
  assert.equal(hintDropped('Получится 2,0').dropped, true);
  assert.equal(hintDropped('Около 10,4', [t(10, 0.5, 'abs')]).dropped, true);   // в допуске
  assert.equal(hintDropped('Около 11', [t(10, 0.5, 'abs')]).dropped, false);    // вне допуска
  assert.equal(hintDropped('Возьми 205', [t(200, 0.05, 'rel')]).dropped, true);
});
test('Б4: пересказ рубрики (≥2 критериев одного задания) удаляется; единичное общее слово — нет', () => {
  assert.equal(hintDropped('Назови слово травы и вспомни про ударную гласную').dropped, true);
  assert.equal(hintDropped('Подумай, где падает ударение.').dropped, false);
});
test('Б5: отношение «пара целиком» (сопоставление / классификация / последовательность) удаляется', () => {
  // классификация: «собака» + «словарная» вместе = пара из ключа; по отдельности — нет
  assert.equal(hintDropped('Запомни: собака — словарная.').dropped, true);
  assert.equal(hintDropped('Запомни: собака бывает разной.').dropped, false);
  // последовательность: два соседних шага вместе
  assert.equal(hintDropped('Сначала найди безударную гласную в корне, потом измени слово так, чтобы гласная стала ударной.').dropped, true);
  const w = { id: 'wx', title: 't', teacherId: 'T', tasks: [{ id: 'mm', type: 'matching', skillId: 's_find', difficulty: 1, prompt: 'p', left: [{ id: 'l1', text: 'котёнок' }, { id: 'l2', text: 'щенок' }], right: [{ id: 'r1', text: 'кошка' }, { id: 'r2', text: 'собака' }], correct: { l1: 'r1', l2: 'r2' } }] };
  assert.equal(hintDropped('Помни: котёнок — кошка.', w.tasks).dropped, true);
  assert.equal(hintDropped('Помни: котёнок маленький.', w.tasks).dropped, false);
});
test('Б6: подсказка, раскрывающая ответ ДРУГОГО задания из банка, тоже удаляется', () => {
  assert.equal(hintDropped('Например, руки.').dropped, true);       // ответ из банка x3
});
test('Б7: ярлыки — по началу слова: «слабый», «неуспевающий» удаляются; «ступень», «отступ» — нет', () => {
  for (const h of ['Ты слабый', 'Ты неуспевающий ученик', 'Не будь ленивым']) assert.equal(hintDropped(h).dropped, true, h);
  for (const h of ['Сделай ещё одну ступень', 'Сделай отступ слева']) assert.equal(hintDropped(h).dropped, false, h);
});
test('Б8: обычная безопасная подсказка проходит; публикация без work запрещена; без разрешения не публикуется', () => {
  assert.equal(hintDropped('Прежде чем писать букву, подумай о правиле.').dropped, false);
  const r1 = runDiagnostic({ work: work1, submission: sub1, catalog, bank, now: NOW });
  assert.throws(() => buildStudentFeedback({ analysis: r1.analysis, sessionResult: r1.sessionResult, catalog, publish: true }), ValidationError);
  assert.equal(buildStudentFeedback({ analysis: r1.analysis, sessionResult: r1.sessionResult, catalog, work: work1, publish: false }).published, false);
  assert.equal(buildStudentFeedback({ analysis: r1.analysis, sessionResult: r1.sessionResult, catalog, work: work1, publish: 'true' }).published, false);
});
test('Б9: название навыка с ответом заменяется; в отчёте о безопасности нет текста секретов', () => {
  const fb = feedbackWith((c) => { c.skills[0].name = 'Навык: воды'; });
  assert.equal(fb.lines.join(' ').includes('воды'), false);
  assert.ok(fb.safetyReport.every((x) => Object.keys(x).sort().join() === 'part,reasons'));
  assert.equal(JSON.stringify(fb).includes('воды'), false);
});
test('Б10: обратная связь не содержит внутренних идентификаторов, видов ошибок и критериев', () => {
  const r1 = runDiagnostic({ work: work1, submission: sub1, catalog, bank, now: NOW, publishStudentFeedback: true });
  const t = JSON.stringify(r1.studentFeedback);
  for (const bad of ['m_by_ear', 'm_same_word', 'rule_', 'insufficient', 'criteriaMissed', 'teacher_demo', 'student_demo', 't4', 't10']) assert.equal(t.includes(bad), false, bad);
});
test('Б11: граница: ответ из ≤3 букв сравнивается только точно (задокументированное ограничение)', () => {
  const w = [{ id: 'sh', type: 'short_text', skillId: 's_find', difficulty: 1, prompt: 'p', accepted: ['дом'] }];
  assert.equal(hintDropped('Это дом', w).dropped, true);
  assert.equal(hintDropped('Это домашний', w).dropped, false);   // форма слова из 3 букв не ловится — ограничение
});

// ---------- Г. Корректность ----------
const mk = (taskId, sid, at, score, extra = {}) => ({ sessionId: sid, submittedAt: at, workId: 'w', taskId, skillId: 'sk', type: 'numeric', difficulty: 1, purpose: null, answered: true, valid: true, correct: score === 1, score, provisional: false, errorTags: [], answerRecord: 1, reviewed: null, ...extra });
const modelOf = (attempts, sessions) => ({ ...createStudentModel({ studentId: 'S', teacherId: 'T' }), sessions, attempts });

test('Г1: одно и то же задание, выполненное 5 раз, — это ОДНО свидетельство; статус не «освоено»', () => {
  const sessions = [1, 2, 3, 4, 5].map((i) => ({ sessionId: `s${i}`, workId: 'w', submittedAt: `2026-11-0${i}T00:00:00Z` }));
  const m = modelOf(sessions.map((s) => mk('q', s.sessionId, s.submittedAt, 1)), sessions);
  const sk = analyzeStudent(m, { now: NOW }).skills.sk;
  assert.equal(sk.evidenceCount, 1); assert.equal(sk.status, 'insufficient_data');
});
test('Г2: повтор задания с противоречивым результатом — берётся последний, противоречие отмечено', () => {
  const sessions = [{ sessionId: 'a', workId: 'w', submittedAt: '2026-11-01T00:00:00Z' }, { sessionId: 'b', workId: 'w', submittedAt: '2026-11-05T00:00:00Z' }];
  const m = modelOf([mk('q', 'a', sessions[0].submittedAt, 0), mk('q', 'b', sessions[1].submittedAt, 1)], sessions);
  const sk = analyzeStudent(m, { now: NOW }).skills.sk;
  assert.equal(sk.level, 1); assert.equal(sk.contradictions.length, 1);
});
test('Г3: порядок добавления сессий не влияет на результат (анализ по датам)', () => {
  const a = { sessionId: 'a', workId: 'w', submittedAt: '2026-10-01T00:00:00Z' }, b = { sessionId: 'b', workId: 'w', submittedAt: '2026-11-01T00:00:00Z' };
  const att = (sid, at, ids, sc) => ids.map((i) => mk(i, sid, at, sc));
  const m1 = modelOf([...att('a', a.submittedAt, ['q1', 'q2', 'q3'], 0), ...att('b', b.submittedAt, ['q1', 'q2', 'q3'], 1)], [a, b]);
  const m2 = modelOf([...att('b', b.submittedAt, ['q1', 'q2', 'q3'], 1), ...att('a', a.submittedAt, ['q1', 'q2', 'q3'], 0)], [b, a]);
  assert.equal(JSON.stringify(analyzeStudent(m1, { now: NOW }).skills.sk), JSON.stringify(analyzeStudent(m2, { now: NOW }).skills.sk));
  assert.equal(analyzeStudent(m1, { now: NOW }).skills.sk.level, 1);
});
test('Г4: сравнение по навыкам с недостаточными данными не показывает «динамики»', () => {
  const r1 = runDiagnostic({ work: work1, submission: sub1, catalog, bank, now: '2026-10-02T00:00:00Z' });
  const r2 = runDiagnostic({ work: work2, submission: sub2, catalog, bank, model: r1.model, now: NOW });
  assert.equal(r2.comparison.skills.s_find.trend, 'недостаточно данных для сравнения');
  assert.equal(r2.comparison.skills.s_find.delta, null);
  assert.equal(r2.comparison.skills.s_check.trend, 'улучшение');
});
test('Г5: числа — юникод-минус, NBSP, запятая; запись с буквами — неверный формат', () => {
  const t = { id: 'n', type: 'numeric', skillId: 's', difficulty: 1, prompt: '?', correct: -3 };
  const ok = (a) => checkAnswer(t, a, { miscs }).correct;
  assert.equal(ok('−3'), true); assert.equal(ok('-3'), true); assert.equal(ok('- 3'), true);
  const t2 = { ...t, correct: 1000 }; assert.equal(checkAnswer(t2, '1 000', { miscs }).correct, true);
  assert.equal(checkAnswer(t, '3e0', { miscs }).valid, false); assert.equal(checkAnswer(t, '1.2.3', { miscs }).valid, false);
});
test('Г6: критерий с пустой основой не засчитывает произвольный текст', () => {
  const t = { id: 'e', type: 'explanation', skillId: 's', difficulty: 1, prompt: '?', criteria: [{ id: 'c', label: 'x', anyOf: ['!!!', '   '] }] };
  const r = checkAnswer(t, 'абракадабра', { miscs }); assert.equal(r.score, 0); assert.equal(r.provisional, true);
});
test('Г7: прототипные id (constructor, __proto__, toString) не ломают проверку', () => {
  const t = { id: 'p', type: 'single_choice', skillId: 'k', difficulty: 1, prompt: '?', options: [{ id: 'a', text: '1' }, { id: 'toString', text: '2' }, { id: 'constructor', text: '3' }], correct: 'a', distractorMisconceptions: {} };
  for (const ans of ['toString', 'constructor']) { const r = checkAnswer(t, ans, { miscs }); assert.equal(r.errorTags[0].misconceptionId, undefined); assert.equal(r.errorTags[0].kind, 'unclassified'); }
  const bad = { id: 'm', type: 'matching', skillId: 'k', difficulty: 1, prompt: '?', left: [{ id: 'toString', text: '1' }, { id: 'b', text: '2' }], right: [{ id: 'x', text: '1' }, { id: 'y', text: '2' }], correct: { b: 'x', y: 'y' } };
  assert.equal(validateWork({ id: 'w', title: 't', teacherId: 'T', tasks: [bad] }).valid, false);
  const sub = JSON.parse('{"studentId":"S","sessionId":"s","submittedAt":"2026-11-01T00:00:00Z","answers":{"__proto__":"x","constructor":"y"}}');
  assert.ok(M.validateSubmission(work1, sub).errors.length >= 2);
  assert.equal(({}).polluted, undefined);
});
test('Г8: слишком длинные ответы — неверный формат (защита от перегруза)', () => {
  const t = { id: 'e', type: 'explanation', skillId: 's', difficulty: 1, prompt: '?', criteria: [{ id: 'c', label: 'x', anyOf: ['слово'] }] };
  const r = checkAnswer(t, 'я'.repeat(30000), { miscs, maxAnswerLength: 20000 }); assert.equal(r.valid, false);
  const m = { id: 'mm', type: 'multi_choice', skillId: 's', difficulty: 1, prompt: '?', options: [{ id: 'a', text: '1' }, { id: 'b', text: '2' }], correct: ['a'] };
  assert.equal(checkAnswer(m, Array(2000).fill('a'), { miscs }).valid, false);
  const sub = clone(sub1); sub.answers.t12 = 'я'.repeat(30000);
  assert.equal(evaluateSubmission(work1, sub, { catalog }).results.find((x) => x.taskId === 't12').valid, false);
});
test('Г9: пропуск ≠ неверно; проверка преподавателем с порогом из конфигурации; повторная проверка пишет аудит', () => {
  const sessions = [{ sessionId: 'a', workId: 'w', submittedAt: '2026-11-01T00:00:00Z' }];
  const m = modelOf([mk('q', 'a', sessions[0].submittedAt, 0.6, { provisional: true })], sessions);
  const r = applyTeacherReview(m, { sessionId: 'a', taskId: 'q', score: 0.6, reviewerId: 'T', reviewedAt: NOW }, { config: { reviewPassThreshold: 0.5 } });
  assert.equal(r.attempts[0].correct, true);
  const r2 = applyTeacherReview(r, { sessionId: 'a', taskId: 'q', score: 0.2, reviewerId: 'T', reviewedAt: NOW });
  assert.equal(r2.reviews.length, 2); assert.equal(r2.attempts[0].score, 0.2); assert.equal(r2.attempts[0].correct, false);
});
test('Г10: давность считается по проверяемым ответам; пропуски не «освежают» навык', () => {
  const sessions = [{ sessionId: 'a', workId: 'w', submittedAt: '2026-08-01T00:00:00Z' }, { sessionId: 'b', workId: 'w', submittedAt: '2026-11-17T00:00:00Z' }];
  const att = [1, 2, 3, 4].map((i) => mk(`q${i}`, 'a', sessions[0].submittedAt, 1));
  att.push(mk('q9', 'b', sessions[1].submittedAt, 0, { answered: false, correct: false }));
  const sk = analyzeStudent(modelOf(att, sessions), { now: NOW }).skills.sk;
  assert.equal(sk.status, 'needs_recheck');
});
test('Г11: рекомендации — ожидание проверки даёт teacher_review (не «объяснить своими словами»); падение уровня → recheck', () => {
  const s = clone(sub1); s.answers.t12 = 'Нахожу безударную гласную';
  const r = runDiagnostic({ work: work1, submission: s, catalog, bank, now: '2026-10-02T00:00:00Z' });
  const acts = r.recommendations.filter((x) => x.skillId === 's_explain').map((x) => x.action);
  assert.ok(acts.includes('teacher_review')); assert.equal(acts.includes('explain_in_own_words'), false);
  const rec = r.recommendations.find((x) => x.action === 'teacher_review'); assert.equal(rec.suggestedTaskIds.length, 0);
  // падение уровня
  const sessions = [{ sessionId: 'a', workId: 'w', submittedAt: '2026-10-01T00:00:00Z' }, { sessionId: 'b', workId: 'w', submittedAt: '2026-11-01T00:00:00Z' }];
  const m = modelOf([...[1, 2, 3, 4].map((i) => mk(`q${i}`, 'a', sessions[0].submittedAt, 1)), ...[5, 6, 7, 8].map((i) => mk(`q${i}`, 'b', sessions[1].submittedAt, 0))], sessions);
  const an = analyzeStudent(m, { now: NOW }), cmp = compareWithPrevious(m, { now: NOW });
  assert.ok(recommendNext(m, an, [], { comparison: cmp }).some((x) => x.action === 'recheck' && /снизился/.test(x.rationale)));
});
test('Г12: decideRecommendation — только владелец; решение фиксируется; исходная рекомендация не меняется', () => {
  const rec = { teacherId: 'T', skillId: 's', action: 'repeat_rule', suggestedTaskIds: ['x1'], status: 'proposed', requiresTeacherApproval: true };
  assert.throws(() => decideRecommendation(rec, { decision: 'approved', reviewerId: 'other' }), ValidationError);
  assert.throws(() => decideRecommendation(rec, { decision: 'maybe', reviewerId: 'T' }), ValidationError);
  const ok = decideRecommendation(rec, { decision: 'approved', reviewerId: 'T', decidedAt: NOW });
  assert.equal(ok.status, 'approved'); assert.equal(rec.status, 'proposed');
  const ed = decideRecommendation(rec, { decision: 'edited', reviewerId: 'T', edit: { suggestedTaskIds: ['x9'] } });
  assert.deepEqual(ed.suggestedTaskIds, ['x9']); assert.equal(ed.status, 'approved');
  assert.equal(decideRecommendation(rec, { decision: 'rejected', reviewerId: 'T' }).status, 'rejected');
});
test('Г13: пороги и эвристики помечены как предварительные (анализ, отчёт, Markdown, рекомендации)', () => {
  const r = runDiagnostic({ work: work1, submission: sub1, catalog, bank, now: NOW });
  assert.equal(r.analysis.methodology.validated, false);
  assert.equal(r.teacherReport.methodology.validated, false);
  assert.match(r.teacherReportMarkdown, /Предварительные пороги/);
  assert.ok(r.recommendations.every((x) => x.preliminary === true && x.requiresTeacherApproval === true));
});
test('Г14: Markdown-отчёт экранирует данные ученика (таблицы, HTML, переводы строк)', () => {
  const s = clone(sub1); s.answers.t4 = 'вода|</td><script>alert(1)</script>\n## ВЗЛОМ `x`';
  const md = runDiagnostic({ work: work1, submission: s, catalog, bank, now: NOW }).teacherReportMarkdown;
  assert.equal(md.includes('<script>'), false); assert.equal(/^## ВЗЛОМ/m.test(md), false);
  const rows = md.split('\n').filter((l) => l.startsWith('| t'));
  assert.ok(rows.every((l) => l.split(/(?<!\\)\|/).length === 9));   // 7 колонок → 9 фрагментов
});

// ---------- Д. Надёжность ----------
test('Д1: некорректный now → ValidationError (а не RangeError); Date принимается', () => {
  const m = createStudentModel({ studentId: 'S', teacherId: 'T' });
  for (const bad of ['вчера', '2026-13-45', {}, 'NaN']) assert.throws(() => analyzeStudent(m, { now: bad }), ValidationError);
  assert.doesNotThrow(() => analyzeStudent(m, { now: new Date('2026-11-18T00:00:00Z') }));
});
test('Д2: мусорные модели/результаты → ValidationError во всех публичных функциях (не TypeError)', () => {
  const garbage = [null, undefined, 5, 'x', [], {}, { schemaVersion: 1 }, { schemaVersion: 99, studentId: 'S', sessions: [], attempts: [], reviews: [] }, { schemaVersion: 1, studentId: 'S', sessions: [], attempts: [{}], reviews: [] }];
  const calls = {
    updateStudentModel: (m) => updateStudentModel(m, { results: [], sessionId: 's', studentId: 'S', submittedAt: NOW }),
    analyzeStudent: (m) => analyzeStudent(m, { now: NOW }), buildHistory: (m) => buildHistory(m, { now: NOW }), compareWithPrevious: (m) => compareWithPrevious(m, { now: NOW }),
    applyTeacherReview: (m) => applyTeacherReview(m, { sessionId: 'a', taskId: 'b', score: 1, reviewerId: 'T' }),
    recommendNext: (m) => recommendNext(m, { skills: {} }, []), snapshot: (m) => buildLessonDesignerSnapshot({ model: m, analysis: { skills: {}, sessionsUsed: [], asOf: NOW } })
  };
  for (const [name, f] of Object.entries(calls)) for (const g of garbage) assert.throws(() => f(g), (e) => e instanceof ValidationError, `${name}(${JSON.stringify(g)})`);
  const m = createStudentModel({ studentId: 'S', teacherId: 'T' });
  for (const g of [null, {}, { results: 1 }, { results: [], sessionId: 's' }]) assert.throws(() => updateStudentModel(m, g), ValidationError);
});
test('Д3: evaluateSubmission/runDiagnostic на мусоре → ValidationError; дубли id в банке → ValidationError', () => {
  for (const [w, s] of [[null, sub1], [work1, null], [work1, 5], [{}, {}], [work1, { ...sub1, answers: [] }]]) assert.throws(() => evaluateSubmission(w, s, { catalog }), ValidationError);
  const dup = [...bank, clone(bank[0])];
  assert.throws(() => runDiagnostic({ work: work1, submission: sub1, catalog, bank: dup, now: NOW }), ValidationError);
  assert.equal(validateBank(dup).valid, false); assert.equal(validateBank('x').valid, false);
});
test('Д4: модель не делится ссылками с результатом сессии (мутация результата не портит модель)', () => {
  const res = evaluateSubmission(work1, sub1, { catalog });
  const m = updateStudentModel(createStudentModel({ studentId: 'student_demo_01', teacherId: 'teacher_demo_A' }), res);
  const snap = JSON.stringify(m);
  res.results[0].errorTags.push({ kind: 'HACK' }); res.results[3].answerRecord = 'HACK'; res.results[10].criteriaMissed.push('HACK');
  assert.equal(JSON.stringify(m), snap);
});
test('Д5: конфигурация — null, массив, неверные ключи весов, NaN', () => {
  for (const bad of [null, [], 5]) assert.throws(() => resolveConfig(bad), ValidationError);
  assert.throws(() => resolveConfig({ difficultyWeights: { 4: 1 } }), ValidationError);
  assert.throws(() => resolveConfig({ difficultyWeights: { 1: NaN } }), ValidationError);
  assert.throws(() => resolveConfig({ reviewPassThreshold: 2 }), ValidationError);
  assert.throws(() => resolveConfig({ maxAnswerLength: 0 }), ValidationError);
  assert.doesNotThrow(() => resolveConfig(resolveConfig({})));      // повторное разрешение уже разрешённой конфигурации
});
test('Д6: повторные вызовы идемпотентны; дубликат сессии отклоняется, модель не портится', () => {
  const a = runDiagnostic({ work: work1, submission: sub1, catalog, bank, now: NOW });
  const b = runDiagnostic({ work: work1, submission: sub1, catalog, bank, now: NOW });
  assert.equal(JSON.stringify(a.model), JSON.stringify(b.model));
  assert.throws(() => runDiagnostic({ work: work1, submission: sub1, catalog, bank, model: a.model, now: NOW }), ValidationError);
  assert.equal(a.model.sessions.length, 1);
});
test('Д7: схема модели — неподдерживаемая версия отклоняется с кодом unsupported_version', () => {
  const m = { ...createStudentModel({ studentId: 'S', teacherId: 'T' }), schemaVersion: 2 };
  assert.ok(M.validateStudentModel(m).errors.some((e) => e.code === 'unsupported_version'));
});

// ---------- Контракт Lesson Designer ----------
test('LD1: снимок для AI Lesson Designer — только утверждённые владельцем рекомендации; без закрытых данных; валидируется', () => {
  const r = runDiagnostic({ work: work1, submission: sub1, catalog, bank, now: NOW });
  const [first, second, ...rest] = r.recommendations;
  const approved = decideRecommendation(first, { decision: 'approved', reviewerId: 'teacher_demo_A', decidedAt: NOW });
  const rejected = decideRecommendation(second, { decision: 'rejected', reviewerId: 'teacher_demo_A' });
  const forged = { ...rest[0], status: 'approved', decision: { decision: 'approved', reviewerId: 'someone_else' } };
  const snap = buildLessonDesignerSnapshot({ model: r.model, analysis: r.analysis, recommendations: [approved, rejected, forged, ...rest.slice(1)], catalog });
  assert.equal(snap.approvedRecommendations.length, 1);
  assert.equal(snap.approvedRecommendations[0].skillId, first.skillId);
  assert.equal(validateLessonDesignerSnapshot(snap).valid, true);
  const j = JSON.stringify(snap);
  for (const bad of ['answerRecord', 'accepted', 'criteria', 'вадой', 'teacherNote', '"correct"']) assert.equal(j.includes(bad), false, bad);
  assert.equal(snap.methodology.preliminary, true);
  assert.deepEqual(snap.excludedTaskIds, work1.tasks.map((t) => t.id).sort());
  assert.equal(JSON.stringify(buildLessonDesignerSnapshot({ model: r.model, analysis: r.analysis, recommendations: [approved], catalog })), JSON.stringify(buildLessonDesignerSnapshot({ model: r.model, analysis: r.analysis, recommendations: [approved], catalog })));
});
test('LD2: потребитель отклоняет снимок с чужой версией контракта и с закрытыми полями', () => {
  const r = runDiagnostic({ work: work1, submission: sub1, catalog, bank, now: NOW });
  const snap = buildLessonDesignerSnapshot({ model: r.model, analysis: r.analysis, catalog });
  assert.equal(validateLessonDesignerSnapshot({ ...snap, contract: { name: snap.contract.name, version: 2 } }).valid, false);
  assert.equal(validateLessonDesignerSnapshot({ ...snap, extra: { accepted: ['x'] } }).valid, false);
  assert.equal(validateLessonDesignerSnapshot({ ...snap, methodology: { preliminary: false } }).valid, false);
  assert.equal(validateLessonDesignerSnapshot(null).valid, false);
});

// ---------- Сеть ----------
test('NET1: пример выполняется при заблокированной сети — 0 попыток сетевого доступа; блокировщик работоспособен (канарейка)', () => {
  const pre = join(root, 'test', 'fixtures', 'block-network.mjs');
  const run = spawnSync(process.execPath, ['--import', pre, join(root, 'examples', 'run-example.js')], { cwd: root, encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
  assert.match(run.stdout, /NET_ATTEMPTS=0/);
  const canary = spawnSync(process.execPath, ['--import', pre, '-e', 'console.log("ok")'], { cwd: root, encoding: 'utf8', env: { ...process.env, NET_CANARY: '1' } });
  assert.match(canary.stdout, /NET_ATTEMPTS=1/);   // блокировщик действительно ловит fetch
});
test('NET2: нет зависимостей, сетевых/процессных API и динамического кода в src/', async () => {
  const { readdirSync, readFileSync } = await import('node:fs');
  const files = readdirSync(join(root, 'src')).filter((f) => f.endsWith('.js'));
  const src = files.map((f) => readFileSync(join(root, 'src', f), 'utf8')).join('\n');
  for (const bad of ['fetch(', 'node:http', 'node:https', 'node:net', 'node:dns', 'node:child_process', 'node:dgram', 'node:tls', 'XMLHttpRequest', 'WebSocket', 'eval(', 'new Function', 'process.env', 'require(']) assert.equal(src.includes(bad), false, bad);
  const imports = [...src.matchAll(/from '([^']+)'/g)].map((m) => m[1]);
  assert.ok(imports.every((i) => i.startsWith('./') || i === 'node:crypto'), `внешние импорты: ${imports.filter((i) => !i.startsWith('./'))}`);
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  assert.equal(pkg.dependencies, undefined); assert.equal(pkg.devDependencies, undefined); assert.equal(pkg.optionalDependencies, undefined); assert.equal(pkg.peerDependencies, undefined);
  assert.equal(pkg.scripts.install, undefined); assert.equal(pkg.scripts.postinstall, undefined); assert.equal(pkg.scripts.preinstall, undefined);
});
