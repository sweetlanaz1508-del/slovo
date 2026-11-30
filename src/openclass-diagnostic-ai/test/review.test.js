// Тесты на дефекты, найденные независимым обзором (свежим агентом) и воспроизведённые на v0.1.1-черновике.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/index.js';
import { secretShuffle } from '../src/shuffle.js';
import { work1, work2, sub1, sub2, catalog, bank, clone, miscs, SECRET } from './helpers.js';

const {
  toStudentView, validateWork, validateSubmission, evaluateSubmission, checkAnswer, createStudentModel, updateStudentModel, applyTeacherReview,
  analyzeStudent, recommendNext, decideRecommendation, runDiagnostic, buildStudentFeedback, buildLessonDesignerSnapshot, validateStudentModel,
  annotateWithHypotheses, ValidationError
} = M;
const NOW = '2026-11-18T12:00:00Z';
const mk = (taskId, sid, at, score, extra = {}) => ({ sessionId: sid, submittedAt: at, workId: 'w', taskId, skillId: 'sk', type: 'numeric', difficulty: 1, purpose: null, answered: true, valid: true, correct: score === 1, score, provisional: false, errorTags: [], answerRecord: 1, reviewed: null, ...extra });
const modelOf = (attempts, sessions) => ({ ...createStudentModel({ studentId: 'S', teacherId: 'T' }), sessions, attempts });

// ---- R1. Секретное перемешивание ----
const seqWork = (n = 3) => { const ids = Array.from({ length: n }, (_, k) => `s${k + 1}`); return { id: 'w', title: 't', teacherId: 'T', tasks: [{ id: 'q', type: 'sequence', skillId: 'k', difficulty: 1, prompt: 'p', items: ids.map((id) => ({ id, text: id })), correctOrder: ids }] }; };

test('R1a: для работ с sequence/matching без секрета платформы ученический вид не строится', () => {
  assert.throws(() => toStudentView(seqWork()), ValidationError);
  assert.throws(() => toStudentView(seqWork(), { secret: 'короткий' }), ValidationError);
  assert.doesNotThrow(() => toStudentView({ ...work1, tasks: work1.tasks.filter((t) => !['sequence', 'matching'].includes(t.type)) }));  // без этих типов секрет не нужен
});
test('R1b: порядок зависит от секрета и от соли (ученик/сессия): знание открытых данных (id работы, id задания) порядок не раскрывает', () => {
  const orders = (opts) => toStudentView(seqWork(4), opts).tasks[0].items.map((x) => x.id).join('');
  const bySecret = new Set(['secret-number-one-aaaaaa', 'secret-number-two-bbbbbb', 'secret-number-three-cccc', 'secret-number-four-dddddd', 'secret-number-five-eeeeee'].map((secret) => orders({ secret })));
  assert.ok(bySecret.size >= 3, `разных порядков при разных секретах: ${bySecret.size}`);
  const bySalt = new Set(Array.from({ length: 30 }, (_, i) => orders({ secret: SECRET, salt: `student${i}:sess` })));
  assert.ok(bySalt.size >= 8);
  assert.equal(orders({ secret: SECRET, salt: 'a' }), orders({ secret: SECRET, salt: 'a' }));   // стабильно для одного ученика/сессии
});
test('R1c: распределение перестановок без смещения (n=3, 1200 солей; правильный порядок исключён, остальные 5 — примерно поровну)', () => {
  const cnt = new Map();
  for (let i = 0; i < 1200; i++) { const o = toStudentView(seqWork(3), { secret: SECRET, salt: `s${i}` }).tasks[0].items.map((x) => x.id).join(''); cnt.set(o, (cnt.get(o) ?? 0) + 1); }
  assert.equal(cnt.has('s1s2s3'), false);
  assert.equal(cnt.size, 5);
  for (const v of cnt.values()) assert.ok(v > 150 && v < 330, `частота ${v}`);   // ожидание 240
});
test('R1d: secretShuffle — перестановка, детерминированная при одинаковых аргументах, не мутирует вход', () => {
  const a = [1, 2, 3, 4, 5, 6]; const snap = a.slice();
  const r = secretShuffle(a, SECRET, 'x'); assert.deepEqual(a, snap); assert.deepEqual(r.slice().sort(), snap); assert.deepEqual(r, secretShuffle(a, SECRET, 'x'));
});

// ---- R2. Обход фильтра подсказок ----
const hintDropped = (hint, extra = []) => {
  const r1 = runDiagnostic({ work: work1, submission: sub1, catalog, bank, now: '2026-10-01T12:00:00Z' });
  const c = clone(catalog); c.misconceptions[0].studentHint = hint; delete c.misconceptions[1].studentHint;
  const fb = buildStudentFeedback({ analysis: analyzeStudent(r1.model, { catalog: c, now: NOW }), sessionResult: r1.sessionResult, catalog: c, work: work1, bank: [...bank, ...extra], publish: true });
  return fb.safetyReport.some((x) => x.part === 'hint');
};
const N = (id, correct, extra = {}) => ({ id, type: 'numeric', skillId: 's_find', difficulty: 1, prompt: 'p', correct, ...extra });
const W = (id, accepted) => ({ id, type: 'short_text', skillId: 's_find', difficulty: 1, prompt: 'p', accepted: [accepted] });
test('R2a: маскировка слова-ответа: латинские буквы, пробелы, дефисы, невидимые символы, ударение', () => {
  const w = [W('w1', 'воды')];
  for (const h of ['Ответ: вoды', 'Ответ: в о д ы', 'Ответ: в-о-д-ы', 'Ответ: в​о​ды', 'Ответ: ‎воды', 'Ответ: вод́ы', 'Ответ: в.о.д.ы', 'Ответ: B_o_Д_ы'.replace('B_o_Д', 'в_о_д')]) assert.equal(hintDropped(h, w), true, h);
  assert.equal(hintDropped('Ответ придумай сам', w), false);
});
test('R2b: числа — цифры любых систем, прописью (в т.ч. составные), римские, дроби, знак, тысячи', () => {
  const cases = [
    [N('n30', 30), ['Выйдет ３０', 'Выйдет ٣٠', 'Выйдет тридцать', 'Выйдет XXX', 'Выйдет 30,0']],
    [N('n25', 25), ['Выйдет двадцать пять', 'Выйдет 25']],
    [N('n7', -7), ['Ответ -7', 'Ответ: −7', 'Ответ: минус семь', 'Ответ 7']],
    [N('n05', 0.5), ['Ответ: 0,5', 'Ответ: .5', 'Ответ: 1/2', 'Ответ: половина']],
    [N('n1000', 1000), ['Ответ: 1 000', 'Ответ: 1000', 'Ответ: тысяча', 'Ответ: 1.000', 'Ответ: M']]
  ];
  for (const [task, hints] of cases) for (const h of hints) assert.equal(hintDropped(h, [task]), true, `${task.correct}: ${h}`);
  assert.equal(hintDropped('Ответ: 31', [N('n30', 30)]), false);
});
test('R2c: короткие ответы (2–3 буквы) — только точное слово; формы слов от 4 букв — по основе', () => {
  assert.equal(hintDropped('Скажи да', [{ id: 'sc', type: 'single_choice', skillId: 's_find', difficulty: 1, prompt: 'p', options: [{ id: 'a', text: 'да' }, { id: 'b', text: 'нет' }], correct: 'a' }]), true);
  assert.equal(hintDropped('Ответ: лес', [W('w2', 'лес')]), true);
  assert.equal(hintDropped('Ответ: ребёнок', [W('w3', 'ребёнок')]), true);
  assert.equal(hintDropped('Ответ: ребёнка', [W('w3', 'ребёнок')]), true);
});

// ---- R3. Обратная связь согласована со статусом ----
test('R3: высокий уровень при подтверждённом затруднении → «стоит потренировать», а не «хорошо получается»', () => {
  const sessions = [{ sessionId: 's1', workId: 'w', submittedAt: '2026-11-01T00:00:00Z' }];
  const tag = { kind: 'concept_confusion', misconceptionId: 'mx', hypothesis: false };
  const m = modelOf([mk('a', 's1', sessions[0].submittedAt, 0, { errorTags: [tag] }), mk('b', 's1', sessions[0].submittedAt, 0, { errorTags: [tag] }), ...['c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'n', 'o', 'p', 'q', 'r', 'u'].map((id) => mk(id, 's1', sessions[0].submittedAt, 1))], sessions);
  const an = analyzeStudent(m, { catalog: { skills: [{ id: 'sk', name: 'Навык К', topicId: 't' }] }, now: NOW });
  assert.ok(an.skills.sk.level >= 0.85); assert.equal(an.skills.sk.status, 'partial');
  const fb = buildStudentFeedback({ analysis: an, sessionResult: { results: [{ skillId: 'sk' }], summary: { answered: 18, tasks: 18, pendingTeacherReview: 0 } }, catalog: { skills: [{ id: 'sk', name: 'Навык К' }] }, work: { tasks: [] }, publish: true });
  const t = fb.lines.join(' ');
  assert.match(t, /Стоит ещё потренировать: Навык К/); assert.equal(/Хорошо получается/.test(t), false);
});

// ---- R4. Мусорный ввод во все публичные функции ----
test('R4: любая публичная функция на мусорных аргументах бросает только ValidationError (никаких TypeError/RangeError)', () => {
  const circ = {}; circ.self = circ;
  const deep = []; let d = deep; for (let i = 0; i < 20000; i++) { const n = []; d.push(n); d = n; }
  const garbage = [undefined, null, 5, 'x', [], {}, { a: 1 }, circ, deep, () => 1, Symbol('s'), 10n];
  const skip = new Set(['annotateWithHypotheses', 'normalizeText', 'ValidationError', 'OwnershipError', 'EXPORT_AUDIENCE']);
  let calls = 0;
  for (const [name, f] of Object.entries(M)) {
    if (typeof f !== 'function' || skip.has(name)) continue;
    for (const g of garbage) for (const args of [[g], [g, g], [g, g, g], [g, g, g, g], [{ work: g, submission: g, model: g, catalog: g }]]) {
      calls++;
      try { f(...args); } catch (e) { assert.ok(e instanceof ValidationError, `${name}(${typeof g}): ${e?.constructor?.name}: ${String(e?.message).slice(0, 80)}`); }
    }
  }
  assert.ok(calls > 500);
});
test('R4b: validateWork на повреждённых полях возвращает ошибки валидации (а не исключение)', () => {
  const base = () => clone(work1);
  for (const mut of [(w) => { w.tasks[3].knownWrong = 'строка'; }, (w) => { w.misconceptions = { a: 1 }; }, (w) => { w.tasks[3].normalization = 'x'; }, (w) => { w.tasks[3].normalization = { foldYo: 'да' }; }, (w) => { w.tasks[3].maxExtraWords = -1; }, (w) => { w.tasks[5].knownWrong = 7; }]) {
    const w = base(); mut(w);
    const r = validateWork(w, { catalog });
    assert.equal(r.valid, false);
  }
});
test('R4c: нельзя оценить (и «оживить») нестандартные результаты сессии: подделанный SessionResult отклоняется', () => {
  const res = evaluateSubmission(work1, sub1, { catalog });
  const m0 = createStudentModel({ studentId: 'student_demo_01', teacherId: 'teacher_demo_A' });
  const bads = [(r) => { r.results[0].score = NaN; }, (r) => { r.results[0].score = 5; }, (r) => { r.results[0] = null; }, (r) => { delete r.results[0].criteriaMissed; r.results[0].criteriaMissed = 'x'; }, (r) => { r.results[1].taskId = r.results[0].taskId; }, (r) => { r.results[0].difficulty = 9; }, (r) => { r.submittedAt = '5'; }, (r) => { r.results[0].errorTags = [null]; }];
  for (const b of bads) { const r = clone(res); b(r); assert.throws(() => updateStudentModel(m0, r), ValidationError); }
});

// ---- R5. Прототипные ключи в сводках ----
test('R5: skillId «constructor»/«__proto__»/«toString» не ломают сводки и модель', () => {
  const tasks = ['constructor', 'toString', '__proto__'].map((s, i) => ({ id: `t${i}`, type: 'numeric', skillId: s, difficulty: 1, prompt: 'p', correct: 1 }));
  const w = { id: 'w', title: 't', teacherId: 'T', tasks };
  const r = evaluateSubmission(w, { studentId: 'S', sessionId: 's', submittedAt: NOW, answers: { t0: 1, t1: 1, t2: 2 } });
  assert.equal(r.summary.tasks, 3);
  assert.deepEqual(Object.keys(r.summary.bySkill).sort(), ['__proto__', 'constructor', 'toString'].sort());
  for (const k of ['constructor', 'toString']) { assert.equal(r.summary.bySkill[k].tasks, 1); assert.ok(Number.isFinite(r.summary.bySkill[k].scoreSum)); }
  const m = updateStudentModel(createStudentModel({ studentId: 'S', teacherId: 'T' }), r);
  const an = analyzeStudent(m, { now: NOW });
  assert.equal(an.skills.constructor.attempts, 1);
  assert.equal(({}).polluted, undefined);
});

// ---- R6/R7. Даты и модель ----
test('R6: даты — только ISO 8601 (submittedAt, sessions, now); «5», «Oct 5», число — отклоняются', () => {
  for (const bad of ['5', 'Oct 5', '2026', 1700000000000, '31.12.2026']) {
    const s = clone(sub1); s.submittedAt = bad;
    assert.equal(validateSubmission(work1, s).valid, false, String(bad));
    assert.throws(() => analyzeStudent(createStudentModel({ studentId: 'S', teacherId: 'T' }), { now: bad }), ValidationError);
  }
  assert.doesNotThrow(() => analyzeStudent(createStudentModel({ studentId: 'S', teacherId: 'T' }), { now: '2026-11-18' }));
  assert.throws(() => analyzeStudent(createStudentModel({ studentId: 'S', teacherId: 'T' }), { now: NOW, upToSessionIndex: 0 }), ValidationError);   // нет сессий
});
test('R7: глубокая проверка модели — score вне 0..1, difficulty, errorTags с null, reviews с null, небулевы поля', () => {
  const s = [{ sessionId: 'a', workId: 'w', submittedAt: '2026-11-01T00:00:00Z' }];
  const ok = () => modelOf([mk('q', 'a', s[0].submittedAt, 1)], s);
  assert.equal(validateStudentModel(ok()).valid, true);
  for (const mut of [(m) => { m.attempts[0].score = 100; }, (m) => { m.attempts[0].difficulty = 5; }, (m) => { m.attempts[0].errorTags = [null]; }, (m) => { m.reviews = [null]; }, (m) => { m.attempts[0].answered = 'да'; }, (m) => { m.attempts[0].submittedAt = '5'; }, (m) => { m.attempts[0].sessionId = 'нет'; }]) {
    const m = ok(); mut(m); assert.equal(validateStudentModel(m).valid, false);
    assert.throws(() => analyzeStudent(m, { now: NOW }), ValidationError);
  }
});

// ---- R8. JSON-небезопасные ответы ----
test('R8: циклические, глубокие, функции, Symbol, BigInt в ответах — неверный формат, без исключений', () => {
  const circ = {}; circ.self = circ;
  let deep = 'x'; for (let i = 0; i < 5000; i++) deep = [deep];
  for (const bad of [circ, deep, () => 1, Symbol('s'), 10n, new Date(), new Map(), { a: { b: { c: { d: { e: 1 } } } } }]) {
    const s = clone(sub1); s.answers = { ...s.answers, t1: bad, t4: bad, t7: bad, t11: bad };
    const r = evaluateSubmission(work1, s, { catalog });
    for (const id of ['t1', 't4', 't7', 't11']) assert.equal(r.results.find((x) => x.taskId === id).valid, false, `${id}: ${String(typeof bad)}`);
  }
});

// ---- R9. Производительность ----
test('R9: 20 000 разных заданий по одному навыку — анализ < 1.5 с; слип на 20 000 символов — быстро; contradictions линейно', () => {
  const N_ = 20000, at = '2026-11-01T00:00:00Z';
  const m = modelOf(Array.from({ length: N_ }, (_, i) => mk(`t${i}`, 'a', at, i % 2)), [{ sessionId: 'a', workId: 'w', submittedAt: at }]);
  let t0 = Date.now(); analyzeStudent(m, { now: NOW }); assert.ok(Date.now() - t0 < 1500, `анализ ${Date.now() - t0} мс`);
  const t = { id: 's', type: 'short_text', skillId: 's', difficulty: 1, prompt: 'p', accepted: ['слово'], slipDistance: 2 };
  t0 = Date.now(); checkAnswer(t, 'я'.repeat(19000), { miscs }); assert.ok(Date.now() - t0 < 200);
  const same = modelOf(Array.from({ length: 20000 }, (_, i) => mk('same', 'a', at, i % 2)), [{ sessionId: 'a', workId: 'w', submittedAt: at }]);
  t0 = Date.now(); analyzeStudent(same, { now: NOW }); assert.ok(Date.now() - t0 < 1500);
});

// ---- R10. Порядок и детерминизм ----
test('R10: сессии с одинаковым временем — результат не зависит от порядка добавления', () => {
  const at = '2026-11-01T00:00:00Z';
  const sA = { sessionId: 'A', workId: 'w', submittedAt: at }, sB = { sessionId: 'B', workId: 'w', submittedAt: at };
  const a = (sid, sc) => ['q1', 'q2', 'q3'].map((id) => mk(id, sid, at, sc));
  const m1 = modelOf([...a('A', 0), ...a('B', 1)], [sA, sB]), m2 = modelOf([...a('B', 1), ...a('A', 0)], [sB, sA]);
  assert.equal(analyzeStudent(m1, { now: NOW }).skills.sk.level, analyzeStudent(m2, { now: NOW }).skills.sk.level);
});

// ---- R11. Проверка преподавателем ----
test('R11: оценка пропущенного задания запрещена; ответ в неверном формате можно принять (valid → true)', () => {
  const at = '2026-11-01T00:00:00Z';
  const s = [{ sessionId: 'a', workId: 'w', submittedAt: at }];
  const m = modelOf([mk('om', 'a', at, 0, { answered: false, correct: false }), mk('bad', 'a', at, 0, { valid: false, correct: false })], s);
  assert.throws(() => applyTeacherReview(m, { sessionId: 'a', taskId: 'om', score: 1, reviewerId: 'T' }), ValidationError);
  const r = applyTeacherReview(m, { sessionId: 'a', taskId: 'bad', score: 1, reviewerId: 'T', reviewedAt: NOW });
  assert.equal(r.attempts[1].valid, true); assert.equal(analyzeStudent(r, { now: NOW }).skills.sk.evidenceCount, 1);
});

// ---- R12. Рекомендации ----
test('R12a: лимит рекомендаций на навык не вытесняет напоминание о проверке преподавателем', () => {
  const s = clone(sub1); s.answers.t12 = 'Нахожу безударную гласную';
  const r = runDiagnostic({ work: work1, submission: s, catalog, bank, now: '2026-10-02T00:00:00Z', config: { maxRecommendationsPerSkill: 1 } });
  for (const sk of ['s_explain']) assert.ok(r.recommendations.some((x) => x.skillId === sk && x.action === 'teacher_review'));
  assert.ok(r.recommendations.filter((x) => x.skillId === 's_check').length <= 1);
});
test('R12b: решение по рекомендации привязано к владельцу из рекомендации; «teacherId» из аргументов не принимается', () => {
  const r = runDiagnostic({ work: work1, submission: sub1, catalog, bank, now: NOW });
  const rec = r.recommendations[0];
  assert.equal(rec.teacherId, 'teacher_demo_A');
  assert.throws(() => decideRecommendation(rec, { decision: 'approved', reviewerId: 'student_S', teacherId: 'student_S' }), ValidationError);
  assert.throws(() => decideRecommendation({ ...rec, teacherId: undefined }, { decision: 'approved', reviewerId: 'x' }), ValidationError);
  assert.equal(decideRecommendation(rec, { decision: 'approved', reviewerId: 'teacher_demo_A' }).status, 'approved');
});
test('R12c: снимок для Lesson Designer не включает «утверждённую» рекомендацию без teacherId владельца', () => {
  const r = runDiagnostic({ work: work1, submission: sub1, catalog, bank, now: NOW });
  const forged = { ...r.recommendations[0], teacherId: 'other', status: 'approved', decision: { reviewerId: 'teacher_demo_A' } };
  const forged2 = { ...r.recommendations[1], status: 'approved', decision: { reviewerId: 'student_S' } };
  assert.equal(buildLessonDesignerSnapshot({ model: r.model, analysis: r.analysis, recommendations: [forged, forged2], catalog }).approvedRecommendations.length, 0);
});

// ---- R13. Отчёт ----
test('R13: Markdown — ссылки и изображения из ответов ученика экранируются; уровень не округляется вверх до порога', () => {
  const s = clone(sub1); s.answers.t4 = '[клик](https://evil.example/x) ![i](https://evil.example/p.png)';
  const md = runDiagnostic({ work: work1, submission: s, catalog, bank, now: NOW }).teacherReportMarkdown;
  assert.equal(/(?<!\\)\[клик\]\(/.test(md), false); assert.equal(/(?<!\\)\]\(https/.test(md), false);
  const at = '2026-11-01T00:00:00Z';
  const sc = [1, 1, 1, 1, 1, 1, 0.5, 1, 1, 0.5, 0.5, 1, 0.5];        // 0.846…
  const m = modelOf(sc.map((x, i) => mk(`t${i}`, 'a', at, x)), [{ sessionId: 'a', workId: 'w', submittedAt: at }]);
  const sk = analyzeStudent(m, { now: NOW }).skills.sk;
  assert.equal(sk.status, 'partial'); assert.equal(sk.level, 0.84);   // вниз
});

// ---- R14. Проверка текстов: contains-режим ----
test('R14: error_correction — отрицание и «перечисление вариантов» не засчитываются; maxExtraWords настраивается', () => {
  const t = work1.tasks.find((x) => x.id === 't10');
  const c = (a, mut) => checkAnswer(mut ? mut(clone(t)) : t, a, { miscs }).correct;
  assert.equal(c('с водой'), true); assert.equal(c('не водой'), false); assert.equal(c('нет, не водой'), false);
  assert.equal(c('водой вода вудой воду воде'), false);
  assert.equal(c('в этом предложении правильно писать водой', (x) => { x.maxExtraWords = 0; return x; }), false);
  assert.equal(c('водой', (x) => { x.maxExtraWords = 0; return x; }), true);
});
test('R14b: числа в ответе ученика — NFKC и цифры других систем', () => {
  const t = { id: 'n', type: 'numeric', skillId: 's', difficulty: 1, prompt: '?', correct: 1000 };
  for (const a of ['１０００', '١٠٠٠', '1 000', '1000,0']) assert.equal(checkAnswer(t, a, { miscs }).correct, true, a);
  assert.equal(checkAnswer(t, '1000 см', { miscs }).valid, false);
});

// ---- R15. ИИ-слой ----
test('R15: провайдер ИИ получает копии: изменение задания/результата не меняет работу и результат сессии', async () => {
  const w = clone(work1); const r = evaluateSubmission(w, sub1, { catalog }); const before = JSON.stringify([w, r]);
  const evil = async ({ task, result }) => { task.accepted = ['ВЗЛОМ']; task.correct = 'zzz'; result.score = 1; result.correct = true; return [{ text: 'гипотеза' }]; };
  const out = await annotateWithHypotheses(r, w, evil);
  assert.ok(out.hypotheses.length > 0); assert.equal(JSON.stringify([w, r]), before);
});

// ---- R16. Пример и аудит ----
test('R16: пример проходит аудит ученического вида без замечаний; снимок для Lesson Designer построен и валиден', () => {
  const view = toStudentView(work1, { secret: SECRET, salt: 'student_demo_01:sess' });
  assert.equal(M.auditStudentView(work1, view).ok, true);
  assert.equal(M.auditStudentView(work2, toStudentView(work2, { secret: SECRET })).ok, true);
  assert.throws(() => M.auditStudentView(work1), ValidationError);   // вид обязателен: без него аудит нечего сверять
});
