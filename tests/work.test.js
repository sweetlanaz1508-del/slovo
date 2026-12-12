import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PORT = 4600 + Math.floor(Math.random() * 200);
const BASE = `http://127.0.0.1:${PORT}`;
let child; let dir;
const call = async (path, o = {}) => {
  const res = await fetch(BASE + path, { method: o.method || 'GET', headers: o.body ? { 'content-type': 'application/json' } : undefined, body: o.body ? JSON.stringify(o.body) : undefined });
  return { status: res.status, data: await res.json().catch(() => null) };
};
before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'slovo-work-'));
  child = spawn(process.execPath, ['src/server.js'], { cwd: process.cwd(), env: { ...process.env, PORT: String(PORT), SLOVO_DB: join(dir, 't.db') }, stdio: 'pipe' });
  await new Promise((ok, bad) => {
    const t = setTimeout(() => bad(new Error('сервер не поднялся')), 15000);
    child.stdout.on('data', (c) => { if (String(c).includes('запущена')) { clearTimeout(t); ok(); } });
    child.stderr.on('data', (c) => process.stderr.write(c));
    child.on('exit', (c) => bad(new Error(`сервер завершился: ${c}`)));
  });
});
after(() => { child?.kill(); rmSync(dir, { recursive: true, force: true }); });

const iso = (h) => new Date(Date.now() + h * 3600e3).toISOString();
let sid; let l1; let l2;

test('закрытие урока: заметки → повторение, задачи, деньги', async () => {
  sid = (await call('/api/students', { method: 'POST', body: { fullName: 'Аня Смирнова', grade: 7, defaultRate: 1500 } })).data.id;
  l1 = (await call('/api/lessons', { method: 'POST', body: { studentId: sid, startsAt: iso(-30), topic: 'Причастие' } })).data.id;
  l2 = (await call('/api/lessons', { method: 'POST', body: { studentId: sid, startsAt: iso(48), topic: 'Деепричастие' } })).data.id;
  const r = await call(`/api/lessons/${l1}/close`, { method: 'POST', body: { result: 'done', paid: false, learned: 'суффиксы причастий', shaky: 'н и нн в причастиях\nзапятые при обороте', homework: 'упр. 12', nextFocus: 'н/нн' } });
  assert.equal(r.status, 200);
  assert.equal(r.data.lesson.status, 'done');
  assert.equal(r.data.review.length, 2);
  assert.equal(r.data.tasks.length, 2);
  assert.equal(r.data.money.debt, 1500);
  const review = (await call(`/api/review?studentId=${sid}`)).data;
  assert.equal(review.length, 2);
  const tasks = (await call(`/api/tasks?studentId=${sid}`)).data;
  assert.ok(tasks.every((t) => t.lessonId === l2), 'задачи привязаны к следующему уроку');
});

test('сводка к следующему уроку использует прошлые итоги', async () => {
  const p = (await call(`/api/students/${sid}/prep?lessonId=${l2}`)).data;
  assert.equal(p.hasHistory, true);
  assert.match(p.summary, /Не закрепилось/);
  assert.ok(p.suggestions.some((s) => s.kind === 'homework'));
  assert.ok(p.suggestions.some((s) => s.kind === 'plan'));
});

test('повторение: интервал растёт, сбой возвращает в начало; «получилось» закрывает тему', async () => {
  const [a] = (await call(`/api/review?studentId=${sid}`)).data;
  const up = (await call(`/api/review/${a.id}/result`, { method: 'POST', body: { ok: true } })).data;
  assert.equal(up.stage, 2);
  const down = (await call(`/api/review/${a.id}/result`, { method: 'POST', body: { ok: false } })).data;
  assert.equal(down.stage, 1);
  const l3 = (await call('/api/lessons', { method: 'POST', body: { studentId: sid, startsAt: iso(-1), topic: 'Повтор' } })).data.id;
  const r = await call(`/api/lessons/${l3}/close`, { method: 'POST', body: { result: 'done', learned: 'запятые при обороте', paid: true } });
  assert.equal(r.data.resolved.length, 1);
  const left = (await call(`/api/review?studentId=${sid}`)).data;
  assert.equal(left.find((x) => /запятые/.test(x.title)).stage, 2, 'тема подтверждена — интервал вырос');
});

test('деньги: оплата зачитывается в старые уроки, абонемент считает остаток', async () => {
  let f = (await call('/api/finance')).data;
  const before = f.students.find((x) => x.studentId === sid);
  assert.ok(before.debt >= 0);
  const pay = await call('/api/payments', { method: 'POST', body: { studentId: sid, amount: 3000 } });
  assert.equal(pay.data.debt, 0);
  assert.ok(pay.data.credit >= 0);
  const sub = await call('/api/subscriptions', { method: 'POST', body: { studentId: sid, lessonsTotal: 4, amount: 6000 } });
  assert.equal(sub.data.subscription.total, 4);
  assert.equal((await call('/api/payments', { method: 'POST', body: { studentId: sid, amount: -5 } })).status, 400);
});

test('пропуски: отмена и перенос попадают в контроль, отработка назначается', async () => {
  const l4 = (await call('/api/lessons', { method: 'POST', body: { studentId: sid, startsAt: iso(72), topic: 'Тест' } })).data.id;
  await call(`/api/lessons/${l4}/cancel`, { method: 'POST', body: { reason: 'болеет', initiator: 'student' } });
  const abs = (await call('/api/absences?pending=1')).data;
  const a = abs.find((x) => x.lessonId === l4);
  assert.equal(a.makeup, 'needed'); assert.equal(a.initiator, 'student');
  const m = await call(`/api/absences/${a.id}/makeup`, { method: 'POST', body: { startsAt: iso(120) } });
  assert.equal(m.data.absence.makeup, 'scheduled');
  assert.match(m.data.lesson.topic, /Отработка/);
  await call(`/api/lessons/${l4}/restore`, { method: 'POST' });
  const l5 = (await call('/api/lessons', { method: 'POST', body: { studentId: sid, startsAt: iso(90), topic: 'Перенос' } })).data.id;
  await call(`/api/lessons/${l5}/move`, { method: 'POST', body: { startsAt: iso(200), reason: 'контрольная' } });
  assert.ok((await call(`/api/absences?studentId=${sid}`)).data.some((x) => x.kind === 'moved'));
});

test('диагностика только предлагает: маршрут и повторение меняет преподаватель; без процентов', async () => {
  const s2 = (await call('/api/students', { method: 'POST', body: { fullName: 'Миша Орлов', grade: 9 } })).data.id;
  await call(`/api/students/${s2}/diagnostics`, { method: 'POST', body: { title: 'Входная', takenAt: iso(-24 * 30), sections: [{ skill: 'Орфография', score: 40 }, { skill: 'Пунктуация', score: 80 }] } });
  assert.equal((await call(`/api/review?studentId=${s2}`)).data.length, 0, 'само ничего не добавилось');
  assert.equal((await call(`/api/routes?studentId=${s2}`)).data.length, 0, 'маршрут сам не создался');
  const prep = (await call(`/api/students/${s2}/prep`)).data;
  const sug = prep.suggestions.find((x) => x.kind === 'diagnostic');
  assert.deepEqual(sug.skills, ['Орфография']);
  assert.match(sug.why, /пока не освоено/);
  assert.equal((await call(`/api/students/${s2}/accept-gaps`, { method: 'POST', body: { skills: ['Орфография'], to: 'review' } })).data.added, 1);
  assert.equal((await call(`/api/review?studentId=${s2}`)).data[0].source, 'diagnostic');
  await call(`/api/students/${s2}/accept-gaps`, { method: 'POST', body: { skills: ['Орфография'], to: 'route' } });
  assert.equal((await call(`/api/routes?studentId=${s2}`)).data[0].steps.length, 1);
  assert.equal((await call(`/api/students/${s2}/accept-gaps`, { method: 'POST', body: { skills: [], to: 'route' } })).status, 400);
  await call(`/api/students/${s2}/diagnostics`, { method: 'POST', body: { title: 'Повторная', sections: [{ skill: 'Орфография', score: 80 }, { skill: 'Пунктуация', score: 78 }] } });
  const tl = (await call(`/api/students/${s2}/timeline`)).data;
  assert.deepEqual(tl.start.gaps, ['Орфография']);
  assert.equal(tl.skills.find((x) => x.skill === 'Орфография').status, 'solved');
  assert.equal(tl.skills.find((x) => x.skill === 'Орфография').fromLabel, 'пока не освоено');
  assert.ok(!JSON.stringify(tl).includes('overall'), 'в динамике нет процентов');
});

test('способ оплаты: указывает преподаватель, ученик видит в кабинете', async () => {
  assert.equal((await call('/api/settings/payment', { method: 'PUT', body: { text: 'СБП: +7 900 000-00-00, Светлана К.' } })).data.text.startsWith('СБП'), true);
  assert.equal((await call('/api/finance')).data.payInfo.includes('СБП'), true);
});

test('задачи и шаблоны занятий', async () => {
  const t = (await call('/api/tasks', { method: 'POST', body: { title: 'Написать маме', studentId: sid, kind: 'write' } })).data;
  assert.equal(t.studentName, 'Аня Смирнова');
  assert.equal((await call(`/api/tasks/${t.id}`, { method: 'PATCH', body: { status: 'done' } })).data.status, 'done');
  assert.equal((await call('/api/tasks', { method: 'POST', body: { title: '  ' } })).status, 400);
  const plan = (await call(`/api/students/${sid}/plans`, { method: 'POST', body: { lessonId: l2 } })).data;
  const tpl = (await call(`/api/plans/${plan.id}/save-template`, { method: 'POST', body: { title: 'Деепричастие 7 кл' } })).data;
  assert.ok(tpl.steps.length > 0);
  const s3 = (await call('/api/students', { method: 'POST', body: { fullName: 'Дарья Ким', grade: 7 } })).data.id;
  const applied = (await call(`/api/templates/${tpl.id}/apply`, { method: 'POST', body: { studentId: s3 } })).data;
  assert.equal(applied.steps.length, tpl.steps.length);
  assert.ok(!JSON.stringify(applied).includes('Аня'));
  assert.equal((await call('/api/work/summary')).status, 200);
});

test('отчёт для родителей: только выбранное преподавателем, без приватного, отзыв работает', async () => {
  const draft = (await call(`/api/students/${sid}/report-draft`)).data;
  assert.ok(draft.lessons.held >= 1);
  assert.ok(draft.learned.includes('суффиксы причастий'));
  // «не закрепилось» — рабочая заметка: в «получилось» и «дальше» не попадает
  assert.ok(!JSON.stringify([draft.learned, draft.focus, draft.topics]).includes('н и нн в причастиях'));
  const body = { ...draft, message: 'Хороший месяц', show: { ...draft.show, learned: false } };
  const rep = (await call(`/api/students/${sid}/reports`, { method: 'POST', body: { body } })).data;
  assert.equal((await call(`/api/student/report/${rep.token}`)).status, 404, 'черновик закрыт');
  await call(`/api/reports/${rep.id}`, { method: 'PATCH', body: { status: 'published' } });
  const pub = (await call(`/api/student/report/${rep.token}`)).data;
  assert.equal(pub.message, 'Хороший месяц');
  assert.equal(pub.learned, undefined, 'скрытый раздел не отдаётся');
  assert.equal(pub.studentId, undefined);
  await call(`/api/reports/${rep.id}`, { method: 'PATCH', body: { status: 'revoked' } });
  assert.equal((await call(`/api/student/report/${rep.token}`)).status, 404);
  assert.equal((await call('/api/student/report/zzzzzzzzzzzzzzzzzz')).status, 404);
});

test('оплата: ссылка и QR сохраняются, чужие схемы отклоняются', async () => {
  assert.equal((await call('/api/settings/payment', { method: 'PUT', body: { link: 'javascript:alert(1)' } })).status, 400);
  assert.equal((await call('/api/settings/payment', { method: 'PUT', body: { qr: 'data:text/html;base64,AAAA' } })).status, 400);
  const ok = await call('/api/settings/payment', { method: 'PUT', body: { link: 'https://pay.example/abc', qr: 'data:image/png;base64,iVBORw0KGgo=' } });
  assert.equal(ok.status, 200);
  const g = (await call('/api/settings/payment')).data;
  assert.equal(g.link, 'https://pay.example/abc');
  assert.ok(g.qr.startsWith('data:image/png'));
  assert.equal((await call('/api/settings/payment', { method: 'PUT', body: { text: 'СБП' } })).data.link, 'https://pay.example/abc', 'текст не стирает ссылку');
});

test('адрес для учеников: принимает только https без пути, ICE по умолчанию не пустой', async () => {
  assert.equal((await call('/api/public-url', { method: 'PUT', body: { url: 'http://x.test' } })).status, 400);
  assert.equal((await call('/api/public-url', { method: 'PUT', body: { url: 'https://a.test/path' } })).status, 400);
  assert.equal((await call('/api/public-url', { method: 'PUT', body: { url: 'https://abc-1.trycloudflare.com/' } })).data.url, 'https://abc-1.trycloudflare.com');
  assert.equal((await call('/api/public-url')).data.url, 'https://abc-1.trycloudflare.com');
  await call('/api/public-url', { method: 'PUT', body: { url: '' } });
  assert.equal((await call('/api/public-url')).data.url, '');
  const ice = (await call('/api/video/config')).data.iceServers;
  assert.ok(Array.isArray(ice) && ice.length >= 1);
});

test('через прокси (https-сайт) вход обязателен, а файлы оформления и страницы ученика открыты', async () => {
  const h = { 'x-forwarded-for': '203.0.113.9', 'x-forwarded-proto': 'https', host: 'slovo.example' };
  const get = (path) => fetch(BASE + path, { headers: h, redirect: 'manual' });
  for (const p of ['/api/students', '/api/public-url', '/api/settings/payment', '/api/finance']) assert.equal((await get(p)).status, 401, p);
  const index = await get('/');
  const home = await index.text();
  assert.ok(home.includes('/login.html') && !home.includes('students'), 'главная — страница выбора со ссылкой на вход, без данных');
  assert.ok((await (await get('/login.html')).text()).includes('code'), 'страница входа просит код');
  for (const p of ['/styles.css', '/theme.js', '/shell.css']) assert.equal((await get(p)).status, 200, p);
  const css = await get('/styles.css');
  assert.ok((css.headers.get('content-type') || '').includes('css'));
  assert.equal((await get('/call/abcdefgh')).status, 200);
  assert.equal((await get('/api/student/report/zzzzzzzzzzzzzzzzzz')).status, 404);
});
