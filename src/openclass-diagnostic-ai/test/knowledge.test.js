import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateSubmission, createStudentModel, updateStudentModel, applyTeacherReview, analyzeStudent,
  buildHistory, compareWithPrevious, recommendNext, OwnershipError, ValidationError
} from '../src/index.js';
import { work1, work2, sub1, sub2, catalog, bank, clone } from './helpers.js';

const NOW = '2026-11-18T12:00:00Z';
const model1 = () => updateStudentModel(createStudentModel({ studentId: 'student_demo_01', teacherId: 'teacher_demo_A' }), evaluateSubmission(work1, sub1, { catalog }));

// Синтетический набор попыток для точечной проверки порогов.
function modelWith(attempts, { teacherId = 'T', studentId = 'S' } = {}) {
  const m = createStudentModel({ studentId, teacherId });
  m.sessions.push({ sessionId: 's1', workId: 'w', submittedAt: '2026-11-01T00:00:00Z' });
  attempts.forEach((a, i) => m.attempts.push({
    sessionId: 's1', submittedAt: '2026-11-01T00:00:00Z', workId: 'w', taskId: `k${i}`, skillId: 'sk', type: 'numeric', difficulty: 1,
    purpose: null, answered: true, valid: true, correct: a.score >= 1, score: a.score, provisional: false, errorTags: a.tags ?? [], answerRecord: 'x', reviewed: null, ...a
  }));
  return m;
}
const skill = (m, cfg = {}) => analyzeStudent(m, { config: cfg, now: NOW }).skills.sk;

test('нет данных → not_checked; мало данных → insufficient_data, но не вывод об уровне как «освоено»', () => {
  assert.equal(analyzeStudent(createStudentModel({ studentId: 'S', teacherId: 'T' }), { catalog, now: NOW }).skills.s_check.status, 'not_checked');
  const s = skill(modelWith([{ score: 1 }, { score: 1 }]));
  assert.equal(s.status, 'insufficient_data');
  assert.equal(s.level, 1);               // уровень виден, но статус не «освоено»
});

test('«освоено» не определяется одним ответом и требует minTasksForMastered', () => {
  assert.equal(skill(modelWith([{ score: 1 }])).status, 'insufficient_data');
  assert.equal(skill(modelWith([{ score: 1 }, { score: 1 }, { score: 1 }])).status, 'partial'); // 3 < 4
  assert.equal(skill(modelWith([{ score: 1 }, { score: 1 }, { score: 1 }, { score: 1 }])).status, 'mastered');
});

test('пороги настраиваются', () => {
  const m = modelWith([{ score: 1 }, { score: 1 }, { score: 1 }]);
  assert.equal(skill(m, { minTasksForMastered: 3 }).status, 'mastered');
  const m2 = modelWith([{ score: 1 }, { score: 0 }, { score: 1 }, { score: 0 }]); // 0.5
  assert.equal(skill(m2).status, 'forming');
  assert.equal(skill(m2, { partialThreshold: 0.4 }).status, 'partial');
});

test('веса сложности влияют на уровень', () => {
  const m = modelWith([{ score: 1, difficulty: 1 }, { score: 1, difficulty: 1 }, { score: 0, difficulty: 3 }]);
  assert.equal(skill(m).level, 0.5);   // (1+1)/(1+1+2)
});

test('единичная ошибка-заблуждение НЕ считается устойчивой; две в разных заданиях — повторяющаяся', () => {
  const tag = { kind: 'rule_misapplied', misconceptionId: 'm_x' };
  const once = skill(modelWith([{ score: 0, tags: [tag] }, ...Array(6).fill({ score: 1 })]));
  assert.equal(once.misconceptions[0].status, 'single_observation');
  assert.equal(once.misconceptions[0].confirmed, false);
  assert.equal(once.status, 'mastered');            // единичная ошибка не блокирует освоение
  const twice = skill(modelWith([{ score: 0, tags: [tag] }, { score: 0, tags: [tag] }, ...Array(14).fill({ score: 1 })]));
  assert.equal(twice.misconceptions[0].status, 'recurring');
  assert.ok(twice.level >= 0.85);                   // уровень достаточен, но…
  assert.equal(twice.status, 'partial');        // подтверждённое затруднение блокирует «освоено»
});

test('одно и то же задание дважды не создаёт «повторяемость»', () => {
  const tag = { kind: 'rule_misapplied', misconceptionId: 'm_x' };
  const m = modelWith([{ taskId: 'same', score: 0, tags: [tag] }, { taskId: 'same', score: 0, tags: [tag] }, { score: 1 }, { score: 1 }]);
  assert.equal(skill(m).misconceptions[0].distinctTasks, 1);
  assert.equal(skill(m).misconceptions[0].confirmed, false);
});

test('3 разных задания → systematic', () => {
  const tag = { kind: 'concept_confusion', misconceptionId: 'm_x' };
  const s = skill(modelWith([0, 1, 2].map(() => ({ score: 0, tags: [tag] }))));
  assert.equal(s.misconceptions[0].status, 'systematic');
});

test('пропуски и неверный формат — не свидетельства уровня', () => {
  const s = skill(modelWith([{ score: 1 }, { score: 1 }, { score: 1 }, { answered: false, score: 0, errorTags: [{ kind: 'omission' }] }, { valid: false, score: 0 }]));
  assert.equal(s.evidenceCount, 3); assert.equal(s.omitted, 1); assert.equal(s.invalid, 1); assert.equal(s.level, 1);
});

test('единичная ошибка при высоком уровне → только ГИПОТЕЗА о невнимательности', () => {
  const s = skill(modelWith([{ score: 0, tags: [{ kind: 'unclassified' }] }, ...Array(6).fill({ score: 1 })]));
  const h = s.hypotheses.find((x) => x.type === 'possible_inattention');
  assert.ok(h); assert.equal(h.hypothesis, true);
  assert.equal(s.status, 'mastered'); // статус не меняется гипотезой
});

test('давность → needs_recheck; уверенность растёт с числом ответов', () => {
  const m = modelWith(Array(4).fill({ score: 1 }));
  const old = analyzeStudent(m, { now: '2027-03-01T00:00:00Z' }).skills.sk;
  assert.equal(old.status, 'needs_recheck'); assert.equal(old.baseStatus, 'mastered');
  assert.ok(skill(modelWith(Array(8).fill({ score: 1 }))).confidence > skill(modelWith(Array(3).fill({ score: 1 }))).confidence);
});

test('provisional-ответы не влияют на уровень, пока преподаватель не проверит', () => {
  const m = modelWith([{ score: 1 }, { score: 1 }, { score: 1 }, { score: 0, provisional: true, taskId: 'prov' }]);
  assert.equal(skill(m).level, 1);
  assert.equal(skill(m).pendingReview, 1);
  const reviewed = applyTeacherReview(m, { sessionId: 's1', taskId: 'prov', score: 1, reviewerId: 'T', reviewedAt: NOW, note: 'ок' });
  assert.equal(skill(reviewed).evidenceCount, 4);
  assert.equal(reviewed.reviews.length, 1);
  assert.equal(m.attempts[3].provisional, true); // исходная модель не изменена
});

test('проверка преподавателем: чужой преподаватель, неверный score, несуществующая попытка', () => {
  const m = modelWith([{ score: 0, provisional: true, taskId: 'p' }]);
  assert.throws(() => applyTeacherReview(m, { sessionId: 's1', taskId: 'p', score: 1, reviewerId: 'OTHER' }), OwnershipError);
  assert.throws(() => applyTeacherReview(m, { sessionId: 's1', taskId: 'p', score: 2, reviewerId: 'T' }), ValidationError);
  assert.throws(() => applyTeacherReview(m, { sessionId: 's1', taskId: 'nope', score: 1, reviewerId: 'T' }), ValidationError);
});

test('изоляция: модель/результат другого преподавателя или ученика не принимаются', () => {
  const res = evaluateSubmission(work1, sub1, { catalog });
  assert.throws(() => updateStudentModel(createStudentModel({ studentId: 'student_demo_01', teacherId: 'teacher_B' }), res), OwnershipError);
  assert.throws(() => updateStudentModel(createStudentModel({ studentId: 'other', teacherId: 'teacher_demo_A' }), res), OwnershipError);
});

test('повторная отправка той же сессии отклоняется; updateStudentModel не мутирует вход', () => {
  const base = createStudentModel({ studentId: 'student_demo_01', teacherId: 'teacher_demo_A' });
  const res = evaluateSubmission(work1, sub1, { catalog });
  const m1 = updateStudentModel(base, res);
  assert.equal(base.attempts.length, 0);
  assert.throws(() => updateStudentModel(m1, res), ValidationError);
});

test('история и сравнение: динамика между двумя диагностиками', () => {
  const m2 = updateStudentModel(model1(), evaluateSubmission(work2, sub2, { catalog }));
  const h = buildHistory(m2, { catalog, now: NOW });
  assert.equal(h.length, 2);
  assert.ok(h[1].skills.s_check.level > h[0].skills.s_check.level);
  const cmp = compareWithPrevious(m2, { catalog, now: NOW });
  assert.equal(cmp.available, true);
  assert.equal(cmp.skills.s_check.trend, 'улучшение');
  assert.equal(compareWithPrevious(model1(), { catalog, now: NOW }).available, false);
});

test('сильное падение уровня помечается для повторной проверки', () => {
  const m = createStudentModel({ studentId: 'S', teacherId: 'T' });
  const mk = (sid, at, scores) => scores.map((score, i) => ({ sessionId: sid, submittedAt: at, workId: 'w', taskId: `${sid}${i}`, skillId: 'sk', type: 'numeric', difficulty: 1, purpose: null, answered: true, valid: true, correct: score === 1, score, provisional: false, errorTags: [], answerRecord: 1, reviewed: null }));
  m.sessions.push({ sessionId: 'a', workId: 'w', submittedAt: '2026-10-01T00:00:00Z' }, { sessionId: 'b', workId: 'w', submittedAt: '2026-11-01T00:00:00Z' });
  m.attempts.push(...mk('a', '2026-10-01T00:00:00Z', [1, 1, 1, 1]), ...mk('b', '2026-11-01T00:00:00Z', [0, 0, 0, 1]));
  const c = compareWithPrevious(m, { now: NOW }).skills.sk;
  assert.equal(c.trend, 'заметное снижение'); assert.equal(c.recheckSuggested, true);
});

test('рекомендации: не предлагают уже выданные задания; объясняют основание; требуют утверждения', () => {
  const m = model1();
  const recs = recommendNext(m, analyzeStudent(m, { catalog, now: NOW }), bank, { catalog });
  const assigned = new Set(m.attempts.map((a) => a.taskId));
  assert.ok(recs.length > 0);
  for (const r of recs) {
    assert.ok(r.rationale.length > 0);
    assert.equal(r.requiresTeacherApproval, true); assert.equal(r.status, 'proposed');
    for (const id of r.suggestedTaskIds) assert.equal(assigned.has(id), false, `${id} уже выдавалось`);
  }
  // даже для навыка из «insufficient_data» выводов нет — только сбор данных
  assert.equal(recs.find((r) => r.skillId === 's_find').action, 'collect_more_data');
});

test('рекомендации: если в банке нет новых заданий — пустой список и пояснение, а не повтор', () => {
  const m = model1();
  const onlyUsed = work1.tasks;
  const recs = recommendNext(m, analyzeStudent(m, { catalog, now: NOW }), onlyUsed, { catalog });
  assert.ok(recs.every((r) => r.suggestedTaskIds.length === 0 && r.note));
});

test('рекомендация по виду заблуждения: confusion→различение, misapplied→применение, not_understood→правило', () => {
  const mk = (kind) => modelWith([0, 1].map(() => ({ score: 0, tags: [{ kind, misconceptionId: 'm' }] })).concat([{ score: 1 }]));
  const act = (kind) => { const m = mk(kind); return recommendNext(m, analyzeStudent(m, { now: NOW }), [], {}).find((r) => r.rationale.includes('Подтверждённое')).action; };
  assert.equal(act('concept_confusion'), 'discrimination_task');
  assert.equal(act('rule_misapplied'), 'application_task');
  assert.equal(act('rule_not_understood'), 'repeat_rule');
});
