import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PORT = 4300 + Math.floor(Math.random() * 200);
const BASE = `http://127.0.0.1:${PORT}`;
let child;
let dir;

const call = async (path, options = {}) => {
  const res = await fetch(BASE + path, {
    method: options.method || 'GET',
    headers: options.body ? { 'content-type': 'application/json' } : undefined,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json().catch(() => null);
  return { status: res.status, data };
};

before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'slovo-test-'));
  child = spawn(process.execPath, ['src/server.js'], {
    cwd: process.cwd(),
    env: { ...process.env, PORT: String(PORT), SLOVO_DB: join(dir, 'test.db') },
    stdio: 'pipe',
  });
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('сервер не поднялся')), 15000);
    child.stdout.on('data', (chunk) => {
      if (String(chunk).includes('запущена')) {
        clearTimeout(timer);
        resolve();
      }
    });
    child.stderr.on('data', (chunk) => process.stderr.write(chunk));
    child.on('exit', (code) => reject(new Error(`сервер завершился с кодом ${code}`)));
  });
});

after(async () => {
  if (child && child.exitCode === null) {
    const exited = new Promise((resolve) => child.once('exit', resolve));
    child.kill();
    await Promise.race([exited, new Promise((r) => setTimeout(r, 3000))]);
  }
  if (dir) {
    try {
      rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    } catch {
      // Windows может держать файл БД ещё мгновение — тесты от этого не зависят.
    }
  }
});

test('health отвечает ok', async () => {
  const { status, data } = await call('/api/health');
  assert.equal(status, 200);
  assert.equal(data.status, 'ok');
});

test('ученик создаётся, читается и обновляется', async () => {
  const created = await call('/api/students', {
    method: 'POST',
    body: { fullName: 'Тестовый Ученик', grade: 8, goals: 'подтянуть пунктуацию' },
  });
  assert.equal(created.status, 200);
  assert.equal(created.data.fullName, 'Тестовый Ученик');
  assert.equal(created.data.grade, 8);
  const id = created.data.id;

  const list = await call('/api/students');
  assert.ok(list.data.some((s) => s.id === id));

  const patched = await call(`/api/students/${id}`, {
    method: 'PATCH',
    body: { notes: 'внимателен, но спешит' },
  });
  assert.equal(patched.status, 200);
  assert.equal(patched.data.notes, 'внимателен, но спешит');

  const single = await call(`/api/students/${id}`);
  assert.equal(single.data.id, id);
});

test('ученик без класса отклоняется', async () => {
  const res = await call('/api/students', { method: 'POST', body: { fullName: 'Без класса' } });
  assert.equal(res.status, 400);
});

test('занятие создаётся с привязкой к ученику', async () => {
  const student = await call('/api/students', {
    method: 'POST',
    body: { fullName: 'Ученик Занятий', grade: 9 },
  });
  const startsAt = new Date(Date.now() + 3600_000).toISOString();
  const lesson = await call('/api/lessons', {
    method: 'POST',
    body: { studentId: student.data.id, startsAt, topic: 'Обособленные члены', durationMin: 60 },
  });
  assert.equal(lesson.status, 200);
  assert.equal(lesson.data.studentName, 'Ученик Занятий');
  assert.equal(lesson.data.durationMin, 60);

  const patched = await call(`/api/lessons/${lesson.data.id}`, {
    method: 'PATCH',
    body: { status: 'done', attendance: 'present', paid: true },
  });
  assert.equal(patched.data.status, 'done');
  assert.equal(patched.data.attendance, 'present');
  assert.equal(patched.data.paid, true);
});

test('диагностика считает средний балл', async () => {
  const student = await call('/api/students', {
    method: 'POST',
    body: { fullName: 'Ученик Диагностики', grade: 10 },
  });
  const diag = await call(`/api/students/${student.data.id}/diagnostics`, {
    method: 'POST',
    body: {
      title: 'Входная',
      sections: [
        { skill: 'Пунктуация', score: 40 },
        { skill: 'Орфография', score: 80 },
      ],
    },
  });
  assert.equal(diag.status, 200);
  assert.equal(diag.data.overall, 60);
  assert.equal(diag.data.sections.length, 2);

  const list = await call(`/api/students/${student.data.id}/diagnostics`);
  assert.equal(list.data.length, 1);
});

test('маршрут: создание, шаг, прогресс', async () => {
  const student = await call('/api/students', {
    method: 'POST',
    body: { fullName: 'Ученик Маршрута', grade: 7 },
  });
  const route = await call(`/api/students/${student.data.id}/routes`, {
    method: 'POST',
    body: { title: 'Пунктуация к концу четверти', steps: [{ title: 'Повторить правила' }, { title: 'Разобрать 10 заданий' }] },
  });
  assert.equal(route.status, 200);
  assert.equal(route.data.steps.length, 2);
  assert.equal(route.data.progress, 0);

  const first = route.data.steps[0];
  const updated = await call(`/api/steps/${first.id}`, { method: 'PATCH', body: { status: 'done' } });
  assert.equal(updated.data.progress, 50);

  const added = await call(`/api/routes/${route.data.id}/steps`, {
    method: 'POST',
    body: { title: 'Написать изложение' },
  });
  assert.equal(added.data.steps.length, 3);
});

test('библиотека: материал и фильтр по классу', async () => {
  const created = await call('/api/materials', {
    method: 'POST',
    body: {
      title: 'Карточки по обособленным членам',
      kind: 'exercise',
      gradeMin: 8,
      gradeMax: 9,
      tags: ['пунктуация', 'ОГЭ'],
      body: 'Двадцать предложений с пропусками.',
    },
  });
  assert.equal(created.status, 200);
  assert.deepEqual(created.data.tags, ['пунктуация', 'ОГЭ']);

  const filtered = await call('/api/materials?grade=8');
  assert.ok(filtered.data.some((m) => m.id === created.data.id));

  const notMatching = await call('/api/materials?grade=11');
  assert.ok(!notMatching.data.some((m) => m.id === created.data.id));
});

test('помощник отвечает на запрос о слабых местах', async () => {
  const student = await call('/api/students', {
    method: 'POST',
    body: { fullName: 'Ученик Помощника', grade: 11 },
  });
  await call(`/api/students/${student.data.id}/diagnostics`, {
    method: 'POST',
    body: { title: 'Срез', sections: [{ skill: 'Речь и стиль', score: 35 }] },
  });
  const res = await call('/api/assistant', { method: 'POST', body: { message: 'кто отстаёт по речи' } });
  assert.equal(res.status, 200);
  assert.match(res.data.reply, /Речь и стиль/);
});

test('обзор отдаёт счётчики и экспорт содержит данные', async () => {
  const dash = await call('/api/dashboard');
  assert.equal(dash.status, 200);
  assert.ok(dash.data.counts.students >= 1);

  const exported = await call('/api/export');
  assert.ok(Array.isArray(exported.data.students));
  assert.ok(exported.data.students.length >= 1);
});

test('статический интерфейс отдаётся', async () => {
  const res = await fetch(BASE + '/');
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /Слово/);
});

test('несуществующий метод API даёт 404', async () => {
  const res = await call('/api/nothing-here');
  assert.equal(res.status, 404);
});


test('учебная база разделяет русский язык и литературу по предмету', async () => {
  const literature = await call('/api/materials', {
    method: 'POST',
    body: {
      title: 'Тестовый литературный материал',
      subject: 'literature',
      kind: 'note',
      gradeMin: 4,
      gradeMax: 4,
      section: 'analysis_algorithms',
      tags: ['литература'],
      body: 'Материал только для проверки предметного фильтра.',
    },
  });
  assert.equal(literature.status, 200);
  assert.equal(literature.data.subject, 'literature');

  const litLibrary = await call('/api/library/materials?subject=literature');
  assert.ok(litLibrary.data.some((m) => m.id === literature.data.id));
  const ruLibrary = await call('/api/library/materials?subject=russian');
  assert.ok(!ruLibrary.data.some((m) => m.id === literature.data.id));

  const litCatalog = await call('/api/base/catalog?subject=literature');
  assert.ok(litCatalog.data.some((m) => m.id === literature.data.id));
  assert.ok(litCatalog.data.every((m) => !m.subject || m.subject === 'literature' || m.subject === 'both'));
  const litOverview = await call('/api/base/overview?subject=literature');
  assert.equal(litOverview.data.subject, 'literature');
  assert.equal(litOverview.data.sections.length, 6);
});

test('карты литературы 7–11 классов открываются отдельным маршрутом и остаются черновиками', async () => {
  const grade7 = await call('/api/base/literature/plan/7');
  assert.equal(grade7.status, 200);
  assert.equal(grade7.data.subject, 'literature');
  assert.equal(grade7.data.status, 'DRAFT / FWP_CONTENT_IMPORTED');
  const grade11 = await call('/api/base/literature/plan/11');
  assert.equal(grade11.status, 200);
  assert.equal(grade11.data.contentElementCount, 34);
  assert.equal(grade11.data.registeredDraftContentSpecificModules, 15);
  assert.equal(grade11.data.completedContentSpecificModules, 0);
});


test('литература и литературное чтение доступны во всех классах навигации', async () => {
  const overview = await call('/api/base/overview?subject=literature');
  assert.deepEqual(overview.data.plans, [1,2,3,4,5,6,7,8,9,10,11]);
  for (let grade = 1; grade <= 11; grade += 1) {
    const plan = await call(`/api/base/literature/plan/${grade}`);
    assert.equal(plan.status, 200);
    assert.equal(plan.data.grade, grade);
    assert.equal(plan.data.subject, 'literature');
    assert.ok(Array.isArray(plan.data.contentElements));
    assert.ok(plan.data.contentElements.length > 0);
    assert.ok(Array.isArray(plan.data.readerSkills));
    assert.ok(plan.data.readerSkills.length > 0);
    if (grade <= 4) {
      assert.match(plan.data.currentMethodicalLetter.url, /nachalnoe-obshhee-obrazovanie\.pdf/);
      assert.equal(plan.data.readerActivityGuidance.activityLevels.length, 3);
      assert.ok(plan.data.officialResources.some((item) => item.category === 'Методические пособия'));
    } else {
      assert.match(plan.data.currentMethodicalLetter.url, /literatura2-2\.pdf/);
      assert.equal(plan.data.readerActivityGuidance, null);
    }
  }
});
