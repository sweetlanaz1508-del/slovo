// Живая проверка интеллектуального контура: граф, профиль навыков, попытки, сценарий.
const BASE = process.env.SLOVO_BASE || 'http://127.0.0.1:4173';
let pass = 0;
let fail = 0;
const ok = (n, e = '') => {
  pass += 1;
  console.log(`  ✓ ${n}${e ? ` — ${e}` : ''}`);
};
const no = (n, d) => {
  fail += 1;
  console.log(`  ✗ ${n} — ${d}`);
};

let cookie = '';
async function call(path, { method = 'GET', body } = {}) {
  const headers = {};
  if (body) headers['content-type'] = 'application/json';
  if (cookie) headers.cookie = cookie;
  const res = await fetch(BASE + path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    let text = '';
    try {
      text = await res.text();
    } catch {}
    throw new Error(`${method} ${path} -> ${res.status} ${text.slice(0, 200)}`);
  }
  return res.json();
}

const stamp = Date.now();

console.log('=== Интеллектуальный контур ===');
const session = await call('/api/session');
if (session.authorized) ok('вход преподавателя');
else no('вход преподавателя', JSON.stringify(session).slice(0, 120));

// 1. Граф навыков
const sk1 = await call('/api/skills', { method: 'POST', body: { name: `Предпосылка ${stamp}`, area: 'Синтаксис' } });
const sk2 = await call('/api/skills', { method: 'POST', body: { name: `Целевой ${stamp}`, area: 'Синтаксис' } });
if (sk1.id && sk2.id) ok('навыки созданы');
else no('навыки созданы', JSON.stringify({ sk1, sk2 }));

const edge = await call('/api/intellect/graph/skills', {
  method: 'POST',
  body: { fromSkillId: sk1.id, toSkillId: sk2.id, kind: 'prerequisite' },
});
if (edge.id) ok('связь предпосылки создана', `${edge.from} → ${edge.to}`);
else no('связь предпосылки создана', JSON.stringify(edge));

const graph = await call('/api/intellect/graph/skills');
if (graph.edges.some((e) => e.id === edge.id)) ok('связь видна в графе');
else no('связь видна в графе', `${graph.edges.length} рёбер`);

const self = await fetch(BASE + '/api/intellect/graph/skills', {
  method: 'POST',
  headers: { 'content-type': 'application/json', cookie },
  body: JSON.stringify({ fromSkillId: sk1.id, toSkillId: sk1.id }),
});
if (self.status === 400) ok('связь навыка с самим собой отклонена');
else no('связь навыка с самим собой отклонена', self.status);

// 2. Ученик и профиль
const student = await call('/api/students', {
  method: 'POST',
  body: { fullName: `Проверка Контура ${stamp}`, grade: 8, goals: 'Писать изложение' },
});
if (student.id) ok('ученик создан', student.fullName);
else no('ученик создан', JSON.stringify(student));

const emptyProfile = await call(`/api/students/${student.id}/skills`);
if (emptyProfile.skills.length === 0) ok('профиль пуст до практики');
else no('профиль пуст до практики', `${emptyProfile.skills.length} навыков`);

// 3. Попытки и пересчёт освоения
const wrong = await call(`/api/students/${student.id}/attempts`, {
  method: 'POST',
  body: { skillId: sk2.id, correct: false, errorKind: 'rule_misapplied', seconds: 20 },
});
if (wrong.state && wrong.state.mastery === 0) ok('ошибка не поднимает освоение');
else no('ошибка не поднимает освоение', JSON.stringify(wrong.state));
if (wrong.hypotheses.length > 0) ok('гипотеза о причине предложена', wrong.hypotheses[0].code);
else no('гипотеза о причине предложена', 'пусто');

const right1 = await call(`/api/students/${student.id}/attempts`, {
  method: 'POST',
  body: { skillId: sk2.id, correct: true, seconds: 40 },
});
if (right1.state.mastery > 0) ok('верный ответ поднимает освоение', `${right1.state.mastery}%`);
else no('верный ответ поднимает освоение', JSON.stringify(right1.state));
if (right1.state.intervalDays === 1) ok('первый верный ответ: интервал 1 день');
else no('первый верный ответ: интервал 1 день', right1.state.intervalDays);

const right2 = await call(`/api/students/${student.id}/attempts`, {
  method: 'POST',
  body: { skillId: sk2.id, correct: true, seconds: 35 },
});
if (right2.state.intervalDays === 3) ok('второй верный: интервал 3 дня');
else no('второй верный: интервал 3 дня', right2.state.intervalDays);
if (right2.state.streak === 2) ok('серия верных ответов растёт', right2.state.streak);
else no('серия верных ответов растёт', right2.state.streak);

const hinted = await call(`/api/students/${student.id}/attempts`, {
  method: 'POST',
  body: { skillId: sk2.id, correct: true, hintsUsed: 3, seconds: 60 },
});
if (hinted.hypotheses.some((h) => h.code === 'hint_dependency')) ok('подсказки отмечены как зависимость');
else no('подсказки отмечены как зависимость', JSON.stringify(hinted.hypotheses));

// 4. Профиль после практики
const profile = await call(`/api/students/${student.id}/skills`);
const target = profile.skills.find((s) => s.skillId === sk2.id);
if (target && target.attempts === 4) ok('все попытки учтены', `попыток ${target.attempts}`);
else no('все попытки учтены', JSON.stringify(target));
if (profile.recentAttempts.length === 4) ok('история попыток отдаётся');
else no('история попыток отдаётся', profile.recentAttempts.length);

// 5. Пробелы: предпосылка не освоена
const gaps = await call(`/api/students/${student.id}/skill-gaps`);
if (gaps.some((g) => g.prerequisiteId === sk1.id)) ok('слабый предпосылочный навык виден');
else no('слабый предпосылочный навык виден', JSON.stringify(gaps).slice(0, 200));

// 6. Следующие шаги
const steps = await call(`/api/students/${student.id}/next-steps`);
if (steps.steps.length > 0) ok('следующие шаги предложены', steps.steps[0].kind);
else no('следующие шаги предложены', 'пусто');

// 7. Сценарий занятия
const plan = await call(`/api/students/${student.id}/plans`, {
  method: 'POST',
  body: { durationMin: 60, objective: 'Применять правило в новом контексте', focusSkillIds: [sk2.id] },
});
if (plan.steps.length >= 5) ok('сценарий собран', `шагов ${plan.steps.length}`);
else no('сценарий собран', JSON.stringify(plan).slice(0, 200));
if (plan.steps.some((s) => s.kind === 'practice')) ok('в сценарии есть практика');
else no('в сценарии есть практика', plan.steps.map((s) => s.kind).join(','));
const totalMinutes = plan.steps.reduce((s, x) => s + x.minutes, 0);
if (totalMinutes <= 90) ok('длительность сценария разумна', `${totalMinutes} мин`);
else no('длительность сценария разумна', `${totalMinutes} мин`);
if (plan.status === 'draft') ok('сценарий ждёт утверждения преподавателем');
else no('сценарий ждёт утверждения преподавателем', plan.status);

const approved = await call(`/api/plans/${plan.id}/approve`, { method: 'POST' });
if (approved.status === 'approved' && approved.approvedAt) ok('сценарий утверждён');
else no('сценарий утверждён', approved.status);

const advanced = await call(`/api/plans/${plan.id}/advance`, {
  method: 'POST',
  body: { step: 0, outcome: 'done', note: 'всё верно' },
});
if (advanced.currentStep === 1) ok('шаг отмечен, переход к следующему');
else no('шаг отмечен, переход к следующему', advanced.currentStep);
if (advanced.log.length === 1 && advanced.log[0].note === 'всё верно') ok('ход занятия записан в журнал');
else no('ход занятия записан в журнал', JSON.stringify(advanced.log));

// 8. Связь материала с навыком
const material = await call('/api/materials', {
  method: 'POST',
  body: { title: `Материал контура ${stamp}`, kind: 'note', gradeMin: 8, gradeMax: 8, body: 'Правило' },
});
await call(`/api/materials/${material.id}`, { method: 'PATCH', body: { status: 'ready' } });
const link = await call('/api/intellect/material-links', {
  method: 'POST',
  body: { materialId: material.id, skillId: sk2.id, role: 'practice' },
});
if (link.id) ok('материал связан с навыком', link.role);
else no('материал связан с навыком', JSON.stringify(link));

const plan2 = await call(`/api/students/${student.id}/plans`, {
  method: 'POST',
  body: { durationMin: 45, focusSkillIds: [sk2.id] },
});
const practiceStep = plan2.steps.find((s) => s.kind === 'practice');
if (practiceStep && practiceStep.materials.some((m) => m.id === material.id)) {
  ok('сценарий подобрал материал по навыку');
} else {
  no('сценарий подобрал материал по навыку', JSON.stringify(practiceStep?.materials).slice(0, 200));
}

// 9. Сводка
const overview = await call('/api/intellect/overview');
if (overview.skills >= 2 && overview.plans >= 2) ok('сводка контура считается', JSON.stringify(overview));
else no('сводка контура считается', JSON.stringify(overview));

// 10. Уборка
await call(`/api/intellect/material-links/${link.id}`, { method: 'DELETE' });
await call(`/api/intellect/graph/skills/${edge.id}`, { method: 'DELETE' });
await call(`/api/plans/${plan.id}`, { method: 'DELETE' });
await call(`/api/plans/${plan2.id}`, { method: 'DELETE' });
await call(`/api/skills/${sk1.id}`, { method: 'DELETE' });
await call(`/api/skills/${sk2.id}`, { method: 'DELETE' });
await call(`/api/students/${student.id}`, { method: 'DELETE' });
await call(`/api/materials/${material.id}`, { method: 'DELETE' });
ok('данные проверки убраны');

console.log(`\nИТОГ: успешно ${pass}, ошибок ${fail}`);
if (fail) process.exitCode = 1;
