import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PORT = 4500 + Math.floor(Math.random() * 200);
const BASE = `http://127.0.0.1:${PORT}`;
let child; let dir;
const call = async (path, options = {}) => {
  const res = await fetch(BASE + path, { method: options.method || 'GET', headers: options.body ? { 'content-type': 'application/json' } : undefined, body: options.body ? JSON.stringify(options.body) : undefined });
  return { status: res.status, data: await res.json().catch(() => null) };
};
before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'slovo-tgh-'));
  child = spawn(process.execPath, ['src/server.js'], { cwd: process.cwd(), env: { ...process.env, PORT: String(PORT), SLOVO_DB: join(dir, 'test.db') }, stdio: 'pipe' });
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('сервер не запустился')), 15000);
    child.stdout.on('data', (b) => { if (String(b).includes('SLOVO') || String(b).includes('http')) { clearTimeout(timer); resolve(); } });
    child.on('exit', (c) => reject(new Error('сервер завершился: ' + c)));
  });
});
after(() => { child?.kill(); rmSync(dir, { recursive: true, force: true }); });

test('кнопка «Подобрать задания»: адрес /api/base/variant с studentId даёт персональный набор и тело задания', async () => {
  const st = await call('/api/students', { method: 'POST', body: { fullName: 'Проверка Кнопки', grade: 5 } });
  assert.ok([200, 201].includes(st.status), JSON.stringify(st.data));
  const id = st.data.id;
  const r = await call(`/api/base/variant?${new URLSearchParams({ studentId: id, topicName: 'безударные гласные', n: '6' })}`);
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.ok(r.data.assignment && r.data.assignment.questions.length >= 3, 'есть тело задания: значит сработал персональный маршрут, а не общий');
  assert.ok(r.data.profile && r.data.topic.n);
  const saved = await call('/api/assignments', { method: 'POST', body: r.data.assignment });
  assert.ok([200, 201].includes(saved.status), JSON.stringify(saved.data));
  assert.equal(saved.data.status, 'draft');
  const plain = await call('/api/base/variant?grade=5&topic=6&n=5');
  assert.equal(plain.status, 200);
  assert.equal(plain.data.assignment, undefined, 'общий вариант без studentId работает как раньше');
});

test('отказ приходит понятным текстом и кодом 4xx, а не 500', async () => {
  const r = await call(`/api/base/variant?${new URLSearchParams({ studentId: 'нет-такого', topicName: 'x' })}`);
  assert.ok(r.status >= 400 && r.status < 500, String(r.status));
  assert.ok(r.data?.error || r.data?.message);
});
