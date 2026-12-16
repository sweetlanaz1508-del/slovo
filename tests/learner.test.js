import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PORT = 5500 + Math.floor(Math.random() * 200);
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
  dir = mkdtempSync(join(tmpdir(), 'slovo-lrn-'));
  child = spawn(process.execPath, ['src/server.js'], { cwd: process.cwd(), env: { ...process.env, PORT: String(PORT), SLOVO_DB: join(dir, 't.db') }, stdio: 'pipe' });
  await new Promise((ok, bad) => {
    const t = setTimeout(() => bad(new Error('сервер не поднялся')), 15000);
    child.stdout.on('data', (c) => { if (String(c).includes('запущена')) { clearTimeout(t); ok(); } });
    child.on('exit', (c) => bad(new Error(`сервер завершился: ${c}`)));
  });
});
after(() => { child?.kill(); rmSync(dir, { recursive: true, force: true }); });

test('ребёнок сам занимается: урок, проверка, родитель видит ответы, подписка закрывает доступ', async () => {
  const reg = await call('/api/parent/register', { method: 'POST', body: { contact: 'p@x.ru', password: '12345678', consent: true } });
  const kid = await call('/api/parent/children', { method: 'POST', cookie: reg.cookie, body: { alias: 'Лис', grade: 6 } });
  const setup = await call('/api/student/setup', { method: 'POST', body: { invite: kid.data.inviteCode, login: 'lis6', password: 'secret12' } });
  assert.equal(setup.status, 200); assert.ok(setup.cookie);
  assert.equal((await call('/api/student/session/start', { method: 'POST', body: {} })).status, 401);
  const st = await call('/api/student/session/start', { method: 'POST', cookie: setup.cookie, body: {} });
  assert.equal(st.status, 200);
  const blocks = st.data.blocks || (st.data.options && st.data.options[0].blocks);
  assert.ok(blocks.length > 0);
  const n = blocks[0].n;
  const it = await call(`/api/student/session/topics/${n}/items?limit=5`, { cookie: setup.cookie });
  assert.equal(it.status, 200);
  assert.ok(it.data.items.length > 0);
  assert.ok(it.data.items.every((x) => x.teacher === ''));
  const first = it.data.items.find((x) => x.mode !== 'self');
  assert.ok(first);
  const chk = await call('/api/student/session/check', { method: 'POST', cookie: setup.cookie, body: { n, ex: first.ex, i: first.i, answer: 'zzz' } });
  assert.equal(chk.status, 200);
  // учебный режим: ошибка даёт вопрос и скрывает ключ; вторая попытка не пишется в статистику
  const g1 = await call('/api/student/session/check', { method: 'POST', cookie: setup.cookie, body: { n, ex: first.ex, i: first.i, answer: 'zzz', guided: true } });
  assert.equal(g1.data.retry, true); assert.equal(g1.data.key, undefined); assert.ok(g1.data.question);
  const g2 = await call('/api/student/session/check', { method: 'POST', cookie: setup.cookie, body: { n, ex: first.ex, i: first.i, answer: 'zzz', retry: true } });
  assert.equal(g2.data.retried, true); assert.ok('key' in g2.data);
  const me = await call('/api/parent/me', { cookie: reg.cookie });
  assert.equal(me.data.children[0].today.answers, 2);
  assert.equal(me.data.children[0].hasData, true);
  // подписка закончилась: ребёнок получает 402
  const { DatabaseSync } = await import('node:sqlite');
  const db = new DatabaseSync(join(dir, 't.db'));
  db.prepare('UPDATE family_subscriptions SET period_end = ?').run(new Date(Date.now() - 1000).toISOString());
  db.close();
  const late = await call('/api/student/session/start', { method: 'POST', cookie: setup.cookie, body: {} });
  assert.equal(late.status, 402);
});

test('владелец: список семей, заявки, отметка оплаты', async () => {
  const reg = await call('/api/parent/register', { method: 'POST', body: { contact: 'o@x.ru', password: '12345678', consent: true } });
  const kid = await call('/api/parent/children', { method: 'POST', cookie: reg.cookie, body: { alias: 'Сова', grade: 5 } });
  await call(`/api/parent/children/${kid.data.child.studentId}/lesson-request`, { method: 'POST', cookie: reg.cookie, body: { topic: 'причастия', tried: 'таблица' } });
  const list = await call('/api/admin/families');
  assert.equal(list.status, 200);
  assert.equal(list.data.newRequests >= 1, true);
  const f = list.data.families.find((x) => x.contact === 'o@x.ru');
  assert.equal(f.children.length, 1);
  assert.equal(f.requests[0].topic, 'причастия');
  const paid = await call(`/api/admin/families/${f.id}/paid`, { method: 'POST', body: { days: 30, priceRub: 590 } });
  assert.equal(paid.status, 200);
  const me = await call('/api/parent/me', { cookie: reg.cookie });
  assert.equal(me.data.subscription.state, 'active');
  // Отчёт для родителя: календарь 14 дней, критерии показаны, заявка видна в истории занятий.
  assert.equal(me.data.children[0].calendar.length, 14);
  assert.match(me.data.criteria.mastered, /85%/);
  assert.ok(Array.isArray(me.data.children[0].advice) && Array.isArray(me.data.children[0].review));
  assert.equal(me.data.children[0].lessons[0].topic, 'причастия');
  const st = await call(`/api/admin/lesson-requests/${f.requests[0].id}`, { method: 'PUT', body: { status: 'accepted' } });
  assert.equal(st.status, 200);
  assert.equal((await call(`/api/admin/lesson-requests/${f.requests[0].id}`, { method: 'PUT', body: { status: 'nope' } })).status, 400);
});
