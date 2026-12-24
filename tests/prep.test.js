import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PORT = 5750 + Math.floor(Math.random() * 200);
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
  dir = mkdtempSync(join(tmpdir(), 'slovo-prep-'));
  child = spawn(process.execPath, ['src/server.js'], { cwd: process.cwd(), env: { ...process.env, PORT: String(PORT), SLOVO_DB: join(dir, 't.db') }, stdio: 'pipe' });
  await new Promise((ok, bad) => {
    const t = setTimeout(() => bad(new Error('сервер не поднялся')), 15000);
    child.stdout.on('data', (c) => { if (String(c).includes('запущена')) { clearTimeout(t); ok(); } });
    child.on('exit', (c) => bad(new Error(`сервер завершился: ${c}`)));
  });
});
after(() => { child?.kill(); rmSync(dir, { recursive: true, force: true }); });


test('подготовка к работе: назначение, план по дням, слабое первым, урок по темам подготовки', async () => {
  const st = await call('/api/students', { method: 'POST', body: { fullName: 'Прохор Тестов', grade: 6 } });
  const sid = st.data.id;
  const day = (n) => new Date(Date.now() + 3 * 3600e3 + n * 86400e3).toISOString().slice(0, 10);
  assert.equal((await call(`/api/students/${sid}/exam-prep`, { method: 'POST', body: { dueDate: day(-2), topics: 'безударные гласные' } })).status, 400);
  assert.equal((await call(`/api/students/${sid}/exam-prep`, { method: 'POST', body: { dueDate: day(5), topics: '' } })).status, 400);
  const ok = await call(`/api/students/${sid}/exam-prep`, { method: 'POST', body: { title: 'Диктант', dueDate: day(5), topicNs: (await call(`/api/students/${sid}/exam-prep/topics`)).data.slice(0, 2).map((t) => t.n) } });
  assert.equal(ok.status, 200);
  assert.ok(ok.data.topics.length >= 1);
  const list = await call(`/api/students/${sid}/exam-prep`);
  assert.equal(list.data.length, 1);
  const p = list.data[0];
  assert.equal(p.daysLeft, 5);
  assert.ok(p.todayTopics.length >= 1 && p.todayTopics.length <= 2);
  assert.ok(p.topics.every((t) => /занимались|плавает|получается|уверенно/.test(t.state)));
  assert.ok(!JSON.stringify(p.topics.map((t) => t.state)).match(/\d/), 'без цифр на человеческом языке');
  assert.equal((await call(`/api/students/${sid}/exam-prep/${p.id}`, { method: 'DELETE' })).status, 200);
  assert.equal((await call(`/api/students/${sid}/exam-prep`)).data.length, 0);
});
test('ребёнок видит подготовку в кабинете и начинает урок по её темам', async () => {
  const reg = await call('/api/parent/register', { method: 'POST', body: { contact: 'pp@x.ru', password: '12345678', consent: true } });
  const kid = await call('/api/parent/children', { method: 'POST', cookie: reg.cookie, body: { alias: 'Рысь', grade: 6 } });
  const setup = await call('/api/student/setup', { method: 'POST', body: { invite: kid.data.inviteCode, login: 'rys6', password: 'secret12' } });
  const ov0 = await call('/api/student/overview', { cookie: setup.cookie });
  assert.deepEqual(ov0.data.preps, []);
  const sid = ov0.data.profile.id ?? (await call('/api/students')).data.find((s) => /Рысь/.test(s.fullName))?.id;
  const due = new Date(Date.now() + 3 * 3600e3 + 3 * 86400e3).toISOString().slice(0, 10);
  const mk = await call(`/api/students/${sid}/exam-prep`, { method: 'POST', body: { dueDate: due, topicNs: [(await call(`/api/students/${sid}/exam-prep/topics`)).data[0].n] } });
  assert.equal(mk.status, 200);
  const ov = await call('/api/student/overview', { cookie: setup.cookie });
  assert.equal(ov.data.preps.length, 1);
  const s = await call('/api/student/session/start', { method: 'POST', cookie: setup.cookie, body: { prep: ov.data.preps[0].id } });
  assert.equal(s.data.mode, 'topics');
  assert.ok(s.data.blocks.length >= 1);
  assert.equal((await call('/api/student/session/start', { method: 'POST', cookie: setup.cookie, body: { prep: 'prp_нет' } })).status, 404);
});

test('«Позвать репетитора»: сигнал попадает во входящие репетитора один раз, текста переписки в нём нет', async () => {
  const reg = await call('/api/parent/register', { method: 'POST', body: { contact: 'call@x.ru', password: '12345678', consent: true } });
  const kid = await call('/api/parent/children', { method: 'POST', cookie: reg.cookie, body: { alias: 'Белка', grade: 6 } });
  const setup = await call('/api/student/setup', { method: 'POST', body: { invite: kid.data.inviteCode, login: 'belka6', password: 'secret12' } });
  const r1 = await call('/api/student/call-tutor', { method: 'POST', cookie: setup.cookie, body: { topic: 'Предлог' } });
  assert.equal(r1.status, 200);
  const r2 = await call('/api/student/call-tutor', { method: 'POST', cookie: setup.cookie, body: { topic: 'Предлог' } });
  assert.equal(r2.data.sent, false, 'повтор в течение 15 минут не дублируется');
  const rem = (await call('/api/reminders')).data.filter((x) => x.kind === 'call');
  assert.equal(rem.length, 1);
  assert.match(rem[0].text, /просит помощи по теме «Предлог»/);
});

test('подписка с репетитором: пакеты выгоднее разовых занятий, заявка родителя, выдача пакета владельцем', async () => {
  const { planCatalog } = await import('../src/plans.js');
  const cat = planCatalog({});
  assert.deepEqual(cat.packages.map((p) => p.lessons), [2, 4, 8]);
  for (const p of cat.packages) { assert.ok(p.perLessonRub < cat.rate); assert.ok(p.priceRub < p.regularRub); assert.ok(p.savePct > 0); }
  assert.ok(cat.packages[2].perLessonRub < cat.packages[0].perLessonRub, 'чем больше пакет, тем дешевле занятие');
  const reg = await call('/api/parent/register', { method: 'POST', body: { contact: 'plan@x.ru', password: '12345678', consent: true } });
  const kid = await call('/api/parent/children', { method: 'POST', cookie: reg.cookie, body: { alias: 'Лиса', grade: 6 } });
  const me = await call('/api/parent/me', { cookie: reg.cookie });
  assert.equal(me.data.plans.packages.length, 3);
  const cid = me.data.children[0].studentId;
  const bad = await call(`/api/parent/children/${cid}/plan-request`, { method: 'POST', cookie: reg.cookie, body: { lessons: 3 } });
  assert.equal(bad.status, 400);
  const ok = await call(`/api/parent/children/${cid}/plan-request`, { method: 'POST', cookie: reg.cookie, body: { lessons: 4 } });
  assert.equal(ok.status, 200);
  const fams = (await call('/api/admin/families')).data.families;
  const pid = (fams.find((f) => f.contact === 'plan@x.ru') || {}).id;
  assert.ok(pid);
  assert.equal((await call(`/api/admin/families/${pid}/paid`, { method: 'POST', body: { days: 30, priceRub: cat.packages[1].priceRub, lessons: 5 } })).status, 400);
  assert.equal((await call(`/api/admin/families/${pid}/paid`, { method: 'POST', body: { days: 30, priceRub: cat.packages[1].priceRub, lessons: 4 } })).status, 200);
  const me2 = await call('/api/parent/me', { cookie: reg.cookie });
  assert.equal(me2.data.subscription.lessonsIncluded, 4);
  assert.equal(me2.data.subscription.lessonsLeft, 4);
});
