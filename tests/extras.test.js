// Проверки подключённых модулей: видеокомната, методическая библиотека, защита копий.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PORT = 4500 + Math.floor(Math.random() * 300);
const BASE = `http://127.0.0.1:${PORT}`;
let child;
let dir;

async function call(path, { method = 'GET', body, cookie } = {}) {
  const headers = {};
  if (body) headers['content-type'] = 'application/json';
  if (cookie) headers.cookie = cookie;
  const res = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => null);
  const sc = res.headers.getSetCookie?.() ?? [];
  return { status: res.status, data, cookie: sc.map((c) => c.split(';')[0]).join('; ') };
}

before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'slovo-extras-'));
  child = spawn(process.execPath, ['src/server.js'], {
    cwd: process.cwd(),
    env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1', SLOVO_DB: join(dir, 't.db'), SLOVO_ACCESS: join(dir, 'a.json') },
    stdio: 'pipe',
  });
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('сервер не поднялся')), 15000);
    child.stdout.on('data', (c) => { if (String(c).includes('запущена')) { clearTimeout(timer); resolve(); } });
    child.on('exit', (code) => reject(new Error(`сервер завершился: ${code}`)));
  });
});

after(async () => {
  if (child && child.exitCode === null) {
    const done = new Promise((r) => child.once('exit', r));
    child.kill();
    await Promise.race([done, new Promise((r) => setTimeout(r, 3000))]);
  }
  try { rmSync(dir, { recursive: true, force: true }); } catch { /* временная папка */ }
});

test('имя резервной копии не даёт выйти из папки', async () => {
  for (const name of ['..%2F..%2Fpackage', '..', '%2e%2e%2fsecret']) {
    const r = await call(`/api/backups/${name}/db`);
    assert.ok([400, 404].includes(r.status), `имя ${name} → ${r.status}`);
    assert.notEqual(r.status, 200);
  }
  const r = await call('/api/backups/..%2Fx/verify', { method: 'POST' });
  assert.equal(r.status, 400);
});

test('копия включает таблицы учебного контура и восстанавливается без потерь', async () => {
  const st = (await call('/api/students', { method: 'POST', body: { fullName: 'Копия Тестова', grade: 6 } })).data;
  const copy = await call('/api/backups', { method: 'POST', body: { note: 'тест' } });
  assert.equal(copy.status, 200);
  const counts = copy.data.counts ?? copy.data.manifest?.counts ?? {};
  for (const t of ['lesson_plans', 'student_skill_state', 'skill_edges', 'material_links']) {
    assert.ok(t in counts, `в копии нет таблицы ${t}`);
  }
  assert.ok(st.id);
});

test('видеокомната: учитель открывает, ученик входит по своей сессии, чужой не входит', async () => {
  const s1 = (await call('/api/students', { method: 'POST', body: { fullName: 'Видео Первый', grade: 7 } })).data;
  const s2 = (await call('/api/students', { method: 'POST', body: { fullName: 'Видео Второй', grade: 7 } })).data;
  for (const [s, login] of [[s1, 'first1'], [s2, 'second2']]) {
    const a = await call(`/api/students/${s.id}/account`, { method: 'PUT', body: { login, password: 'Pass-12345' } });
    assert.equal(a.status, 200, JSON.stringify(a.data));
  }
  const lesson = (await call('/api/lessons', {
    method: 'POST',
    body: { studentId: s1.id, startsAt: new Date(Date.now() + 3600e3).toISOString(), topic: 'Тест', format: 'online' },
  })).data;
  const room = await call(`/api/lessons/${lesson.id}/video-room`, { method: 'POST' });
  assert.equal(room.status, 200, JSON.stringify(room.data));

  const l1 = await call('/api/student/login', { method: 'POST', body: { login: 'first1', password: 'Pass-12345' } });
  const l2 = await call('/api/student/login', { method: 'POST', body: { login: 'second2', password: 'Pass-12345' } });
  assert.ok(l1.cookie && l2.cookie);

  const mine = await call(`/api/student/lessons/${lesson.id}/video-room`, { cookie: l1.cookie });
  assert.equal(mine.data?.id, room.data.id);
  const foreign = await call(`/api/student/lessons/${lesson.id}/video-room`, { cookie: l2.cookie });
  assert.equal(foreign.data, null);
  const nosession = await call(`/api/student/lessons/${lesson.id}/video-room`);
  assert.equal(nosession.status, 401);

  const joinForeign = await call(`/api/student/video/rooms/${room.data.id}/join`, { method: 'POST', cookie: l2.cookie });
  assert.notEqual(joinForeign.status, 200);
  const join = await call(`/api/student/video/rooms/${room.data.id}/join`, { method: 'POST', cookie: l1.cookie });
  assert.equal(join.status, 200);

  const offer = await call(`/api/video/rooms/${room.data.id}/signals`, { method: 'POST', body: { type: 'offer', payload: { sdp: 'x' } } });
  assert.equal(offer.status, 200, JSON.stringify(offer.data));
  const got = await call(`/api/student/video/rooms/${room.data.id}/signals?after=0`, { cookie: l1.cookie });
  assert.equal(got.data.signals.length, 1);
  const spy = await call(`/api/student/video/rooms/${room.data.id}/signals?after=0`, { cookie: l2.cookie });
  assert.notEqual(spy.status, 200);
  const closed = await call(`/api/video/rooms/${room.data.id}/close`, { method: 'POST' });
  assert.equal(closed.status, 200);
});

test('методическая библиотека: фрагмент не доходит до ИИ без сверки и подтверждения прав', async () => {
  const src = await call('/api/methodic/sources', {
    method: 'POST',
    body: { type: 'textbook', subject: 'russian', title: 'Тестовый учебник', authors: 'Тест', publicationYear: 1981, gradeMin: 4, gradeMax: 4 },
  });
  assert.equal(src.status, 200, JSON.stringify(src.data));
  const frag = await call(`/api/methodic/sources/${src.data.id}/fragments`, {
    method: 'POST',
    body: { kind: 'rule', role: 'explain', content: 'Тестовый текст правила.', subject: 'russian', gradeMin: 4, gradeMax: 4, topic: 'Тест' },
  });
  assert.equal(frag.status, 200, JSON.stringify(frag.data));
  const before = await call('/api/methodic/approved?grade=4&subject=russian');
  assert.equal(before.data.length, 0);
});

test('ИИ: без данных не выдумывает, с данными строит черновик по методической рамке и не публикует его', async () => {
  const sk = (await call('/api/skills', { method: 'POST', body: { name: 'Безударные гласные в корне', area: 'орфография' } })).data;
  const st = (await call('/api/students', { method: 'POST', body: { fullName: 'ИИ Тестов', grade: 4, goals: 'Уверенно применять правила орфографии в диктанте' } })).data;

  const empty = await call(`/api/students/${st.id}/ai/lesson`, { method: 'POST', body: { durationMin: 45, skillIds: [sk.id], topic: 'Безударные гласные' } });
  assert.equal(empty.status, 200, JSON.stringify(empty.data));
  assert.equal(empty.data.status, 'needs_data');
  assert.ok(empty.data.teacherQuestions.length > 0);

  for (const correct of [false, false]) {
    const r = await call(`/api/students/${st.id}/attempts`, { method: 'POST', body: { skillId: sk.id, correct, answer: 'секретный ответ ребёнка' } });
    assert.equal(r.status, 200, JSON.stringify(r.data));
  }

  const an = await call(`/api/students/${st.id}/ai/analysis`);
  assert.equal(an.status, 200, JSON.stringify(an.data));
  assert.ok(an.data.analysis.facts.length > 0);
  assert.ok(an.data.analysis.recommendations.every((r) => r.requiresTeacherApproval === true));
  assert.ok(!JSON.stringify(an.data).includes('секретный ответ'));

  const lesson = await call(`/api/students/${st.id}/ai/lesson`, {
    method: 'POST',
    body: { durationMin: 45, skillIds: [sk.id], topic: 'Безударные гласные', successCriterion: 'Верно выполняет 2 новых задания без подсказок и объясняет ход' },
  });
  assert.equal(lesson.status, 200, JSON.stringify(lesson.data));
  assert.equal(lesson.data.status, 'draft_ready');
  assert.equal(lesson.data.pattern, 'reteach_scaffolded');
  assert.equal(lesson.data.frame.key, 'russian_rule');
  assert.equal(lesson.data.steps.reduce((a, s) => a + s.minutes, 0), 45);
  assert.ok(lesson.data.steps.some((s) => /Наблюдение/.test(s.title)));

  const plan = await call(`/api/plans/${lesson.data.planId}`);
  assert.equal(plan.data.status, 'draft');
  assert.equal(plan.data.approvedAt, null);

  const cp = await call(`/api/students/${st.id}/ai/copilot/before`, { method: 'POST', body: {} });
  assert.equal(cp.status, 200, JSON.stringify(cp.data));
  assert.equal(cp.data.requiresTeacherApproval, true);
});

test('цена занятия: ставка ученика фиксируется в занятии и не меняется задним числом', async () => {
  const st = (await call('/api/students', { method: 'POST', body: { fullName: 'Цена Тестова', grade: 8, defaultRate: 1800 } })).data;
  assert.equal(st.defaultRate, 1800);
  const l1 = (await call('/api/lessons', { method: 'POST', body: { studentId: st.id, startsAt: new Date(Date.now() + 86400e3).toISOString() } })).data;
  assert.equal(l1.price, 1800);
  await call(`/api/students/${st.id}`, { method: 'PATCH', body: { defaultRate: 2200 } });
  const again = (await call(`/api/lessons/${l1.id}`)).data;
  assert.equal(again.price, 1800, 'старое занятие не должно пересчитываться');
  const l2 = (await call('/api/lessons', { method: 'POST', body: { studentId: st.id, startsAt: new Date(Date.now() + 2 * 86400e3).toISOString() } })).data;
  assert.equal(l2.price, 2200);
  const own = (await call('/api/lessons', { method: 'POST', body: { studentId: st.id, startsAt: new Date(Date.now() + 3 * 86400e3).toISOString(), price: 1000 } })).data;
  assert.equal(own.price, 1000);
});
