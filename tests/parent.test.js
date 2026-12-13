import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PORT = 5200 + Math.floor(Math.random() * 200);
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
  dir = mkdtempSync(join(tmpdir(), 'slovo-par-'));
  child = spawn(process.execPath, ['src/server.js'], { cwd: process.cwd(), env: { ...process.env, PORT: String(PORT), SLOVO_DB: join(dir, 't.db') }, stdio: 'pipe' });
  await new Promise((ok, bad) => {
    const t = setTimeout(() => bad(new Error('сервер не поднялся')), 15000);
    child.stdout.on('data', (c) => { if (String(c).includes('запущена')) { clearTimeout(t); ok(); } });
    child.on('exit', (c) => bad(new Error(`сервер завершился: ${c}`)));
  });
});
after(() => { child?.kill(); rmSync(dir, { recursive: true, force: true }); });

test('родитель: без входа нельзя, регистрация, ребёнок, код входа, заявка, удаление', async () => {
  assert.equal((await call('/api/parent/me')).data.authorized, false);
  assert.equal((await call('/api/parent/children', { method: 'POST', body: { alias: 'x', grade: 5 } })).status, 401);
  const bad = await call('/api/parent/register', { method: 'POST', body: { contact: 'p@x.ru', password: '12345678', consent: false } });
  assert.equal(bad.status, 400);
  const reg = await call('/api/parent/register', { method: 'POST', body: { contact: 'p@x.ru', password: '12345678', consent: true } });
  assert.equal(reg.status, 200); assert.ok(reg.cookie);
  const kid = await call('/api/parent/children', { method: 'POST', cookie: reg.cookie, body: { alias: 'Лис', grade: 6, character: 'fox' } });
  assert.equal(kid.status, 200); assert.ok(kid.data.inviteCode);
  const me = await call('/api/parent/me', { cookie: reg.cookie });
  assert.equal(me.data.children.length, 1);
  assert.equal(me.data.subscription.state, 'trial');
  assert.equal(me.data.children[0].today.answers, 0);
  const lr = await call(`/api/parent/children/${kid.data.child.studentId}/lesson-request`, { method: 'POST', cookie: reg.cookie, body: { topic: 'тема' } });
  assert.equal(lr.status, 200);
  // другой родитель не видит и не трогает этого ребёнка
  const reg2 = await call('/api/parent/register', { method: 'POST', body: { contact: 'q@x.ru', password: '12345678', consent: true } });
  assert.equal((await call(`/api/parent/children/${kid.data.child.studentId}/invite`, { method: 'POST', cookie: reg2.cookie, body: {} })).status, 404);
  assert.equal((await call(`/api/parent/children/${kid.data.child.studentId}`, { method: 'DELETE', cookie: reg2.cookie })).status, 404);
  assert.equal((await call('/api/parent/me', { cookie: reg2.cookie })).data.children.length, 0);
  // вход и выход
  assert.equal((await call('/api/parent/login', { method: 'POST', body: { contact: 'p@x.ru', password: 'wrongpass1' } })).status, 401);
  const lg = await call('/api/parent/login', { method: 'POST', body: { contact: 'P@x.ru', password: '12345678' } });
  assert.equal(lg.status, 200);
  await call('/api/parent/logout', { method: 'POST', cookie: lg.cookie, body: {} });
  assert.equal((await call('/api/parent/me', { cookie: lg.cookie })).data.authorized, false);
  assert.equal((await call(`/api/parent/children/${kid.data.child.studentId}`, { method: 'DELETE', cookie: reg.cookie })).status, 200);
  assert.equal((await call('/api/parent/me', { cookie: reg.cookie })).data.children.length, 0);
});
