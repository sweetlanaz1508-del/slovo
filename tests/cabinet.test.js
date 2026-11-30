import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PORT = 4900 + Math.floor(Math.random() * 200);
const BASE = `http://127.0.0.1:${PORT}`;
let child; let dir;
const call = async (path, o = {}) => {
  const headers = {};
  if (o.body) headers['content-type'] = 'application/json';
  if (o.cookie) headers.cookie = o.cookie;
  const res = await fetch(BASE + path, { method: o.method || 'GET', headers, body: o.body ? JSON.stringify(o.body) : undefined });
  const setc = res.headers.get('set-cookie');
  return { status: res.status, data: await res.json().catch(() => null), cookie: setc ? setc.split(';')[0] : undefined };
};
before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'slovo-cab-'));
  child = spawn(process.execPath, ['src/server.js'], { cwd: process.cwd(), env: { ...process.env, PORT: String(PORT), SLOVO_DB: join(dir, 't.db') }, stdio: 'pipe' });
  await new Promise((ok, bad) => {
    const t = setTimeout(() => bad(new Error('сервер не поднялся')), 15000);
    child.stdout.on('data', (c) => { if (String(c).includes('запущена')) { clearTimeout(t); ok(); } });
    child.on('exit', (c) => bad(new Error(`сервер завершился: ${c}`)));
  });
});
after(() => { child?.kill(); rmSync(dir, { recursive: true, force: true }); });

const iso = (h) => new Date(Date.now() + h * 3600e3).toISOString();

test('перенос занятия: пересечение блокируется, перенос сохраняет данные и отменяется', async () => {
  const sid = (await call('/api/students', { method: 'POST', body: { fullName: 'Перенос Тест', grade: 6, defaultRate: 1200 } })).data.id;
  const a = (await call('/api/lessons', { method: 'POST', body: { studentId: sid, startsAt: iso(24), topic: 'А', durationMin: 60 } })).data;
  const b = (await call('/api/lessons', { method: 'POST', body: { studentId: sid, startsAt: iso(48), topic: 'Б', durationMin: 60 } })).data;
  const clash = await call(`/api/lessons/${b.id}/conflicts?startsAt=${encodeURIComponent(iso(24.5))}`);
  assert.equal(clash.data.conflicts.length, 1);
  const blocked = await call(`/api/lessons/${b.id}/move`, { method: 'POST', body: { startsAt: iso(24.5) } });
  assert.equal(blocked.status, 409);
  const target = iso(72);
  const ok = await call(`/api/lessons/${b.id}/move`, { method: 'POST', body: { startsAt: target, reason: 'перетаскиванием' } });
  assert.equal(ok.status, 200);
  assert.equal(ok.data.topic, 'Б');
  assert.equal(ok.data.durationMin, 60);
  assert.equal(ok.data.price, b.price);
  const back = await call(`/api/lessons/${b.id}/move`, { method: 'POST', body: { startsAt: b.startsAt, force: true } });
  assert.equal(back.data.startsAt, b.startsAt);
  assert.ok(a.id);
});

test('права на материал: по умолчанию только преподавателю; ученик видит только разрешённое', async () => {
  const s = (await call('/api/students', { method: 'POST', body: { fullName: 'Кабинет Тест', grade: 5 } })).data;
  const acc = await call(`/api/students/${s.id}/account`, { method: 'PUT', body: { login: 'cab1', password: 'Pass-12345' } });
  assert.equal(acc.status, 200);
  const m = (await call('/api/materials', { method: 'POST', body: { title: 'Правило про ударение', kind: 'note', gradeMin: 5, gradeMax: 6, body: 'текст' } })).data;
  await call(`/api/materials/${m.id}`, { method: 'PATCH', body: { status: 'ready' } });
  const login = await call('/api/student/login', { method: 'POST', body: { login: 'cab1', password: 'Pass-12345' } });
  assert.ok(login.cookie);
  let seen = (await call('/api/student/materials', { cookie: login.cookie })).data;
  assert.equal(seen.length, 0, 'без разрешения ученик материал не видит');
  const acs = await call(`/api/materials/${m.id}/access`, { method: 'PUT', body: { publishOk: true } });
  assert.equal(acs.data.publishOk, true);
  assert.equal(acs.data.aiAllowed, false, 'ИИ не получил доступ сам');
  seen = (await call('/api/student/materials', { cookie: login.cookie })).data;
  assert.equal(seen.length, 1);
});

test('кабинет ученика: темы, страница темы, прогресс без процентов, оформление', async () => {
  const login = await call('/api/student/login', { method: 'POST', body: { login: 'cab1', password: 'Pass-12345' } });
  const c = login.cookie;
  const t = await call('/api/student/topics', { cookie: c });
  assert.equal(t.status, 200);
  assert.ok(Array.isArray(t.data.items)); // тем столько, сколько заведено преподавателем; выдуманных нет
  assert.ok(t.data.items.every((i) => ['todo', 'learning', 'review', 'done'].includes(i.status) && i.reason));
  if (t.data.items.length) {
    const page = await call(`/api/student/topics/${t.data.items[0].key}`, { cookie: c });
    assert.equal(page.status, 200);
    assert.ok(Array.isArray(page.data.skills));
  }
  const p = await call('/api/student/progress', { cookie: c });
  assert.ok(!JSON.stringify(p.data).includes('accuracy'));
  assert.ok(p.data.badges.length >= 5);
  const prefs = await call('/api/student/prefs', { method: 'PUT', body: { theme: 'dark', wallpaper: 'night' }, cookie: c });
  assert.equal(prefs.data.wallpaper, 'night');
  assert.equal((await call('/api/student/prefs', { cookie: c })).data.theme, 'dark');
  assert.equal((await call('/api/student/prefs', { method: 'PUT', body: { wallpaper: 'evil' }, cookie: c })).status, 400);
  assert.equal((await call('/api/student/topics')).status, 401);
});

test('перестроить урок по словам преподавателя', async () => {
  const s = (await call('/api/students', { method: 'POST', body: { fullName: 'План Тест', grade: 7, goals: 'уверенно писать н и нн' } })).data;
  const plan = (await call(`/api/students/${s.id}/plans`, { method: 'POST', body: { objective: 'н и нн', durationMin: 60 } })).data;
  const r = await call(`/api/plans/${plan.id}/revise`, { method: 'POST', body: { request: 'короче, без теории и добавь контроль' } });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.ok(r.data.changes.length >= 3);
  assert.ok(!r.data.plan.steps.some((x) => x.kind === 'explain'));
  assert.ok(r.data.plan.steps.some((x) => x.kind === 'control'));
  assert.equal((await call(`/api/plans/${r.data.plan.id}/revise`, { method: "POST", body: { request: "" } })).status, 400);
});
