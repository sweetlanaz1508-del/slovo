import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const bank = JSON.parse(readFileSync(new URL('../content/ru-4-5.json', import.meta.url), 'utf8'));
const PORT = 3960 + Math.floor(Math.random() * 30), B = `http://localhost:${PORT}`;
const dir = mkdtempSync(path.join(tmpdir(), 'diag-'));
let proc, cookie = '';
const j = async (u, m = 'GET', b, h = {}) => {
  const r = await fetch(B + u, { method: m, headers: { 'Content-Type': 'application/json', cookie, ...h }, body: b ? JSON.stringify(b) : undefined });
  const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0];
  return { status: r.status, body: await r.json().catch(() => null) };
};
test.before(async () => {
  proc = spawn('node', ['server.js'], { cwd: new URL('..', import.meta.url).pathname, env: { ...process.env, PORT, DIAG_DB: path.join(dir, 't.db'), DIAG_ADMIN_CODE: 'test-code' } });
  await new Promise(r => proc.stdout.on('data', d => String(d).includes('Код входа') && r()));
});
test.after(() => proc.kill());

test('весь путь: заказ → согласие → ответы → проверка → отчёт', async () => {
  assert.equal((await j('/api/admin/orders')).status, 401);
  assert.equal((await j('/api/admin/login', 'POST', { code: 'x' })).status, 401);
  assert.equal((await j('/api/admin/login', 'POST', { code: 'test-code' })).status, 200);
  const { body: { id } } = await j('/api/admin/orders', 'POST', { label: 'Тест' });
  const { body: { orders } } = await j('/api/admin/orders');
  const o = orders.find(x => x.id === id);

  const c = await j('/api/c/' + o.token);
  assert.equal(c.body.consent, false);
  assert.ok(!JSON.stringify(c.body.items).includes('"key"'), 'ключи не должны уходить ребёнку');
  assert.ok(!JSON.stringify(c.body.items).includes('rubric'));
  assert.equal((await j('/api/c/' + o.token + '/answer', 'POST', { itemId: 'RU45-A-01', v: 'Б' })).status, 403);
  assert.equal((await j('/api/c/' + o.token + '/consent', 'POST', {})).status, 400);
  assert.equal((await j('/api/c/' + o.token + '/consent', 'POST', { agree: true, conditions: 'после обеда' })).status, 200);

  for (const it of bank.items) {
    if (it.area === 'D') { await j('/api/c/' + o.token + '/answer', 'POST', { itemId: it.id, skip: true }); continue; }
    const v = it.autoCheck ? it.key : 'Тестовый развёрнутый ответ ребёнка.';
    if (!it.autoCheck && it.id !== 'RU45-F-03' && it.id !== 'RU45-A-06') continue;
    const r = await j('/api/c/' + o.token + '/answer', 'POST', { itemId: it.id, v, timeSec: 5 });
    assert.equal(r.status, 200, it.id);
  }
  assert.equal((await j('/api/c/' + o.token + '/submit', 'POST', {})).status, 200);
  assert.equal((await j('/api/c/' + o.token + '/answer', 'POST', { itemId: 'RU45-A-01', v: 'А' })).status, 409);

  // отчёт готов сразу и автоматически, без участия владельца
  const rep0 = await j('/api/r/' + o.report_token);
  assert.equal(rep0.status, 200);
  const st0 = Object.fromEntries(rep0.body.areas.map(a => [a.area, a.status]));
  assert.equal(st0.A, 'демонстрирует самостоятельно');
  assert.equal(st0.D, 'не проверено / не изучалось');
  assert.ok(rep0.body.notChecked.some(x => x.includes('Морфология')));
  assert.ok(rep0.body.summary.includes('автоматически'));
  assert.equal(rep0.body.anyAnswered, true);
  assert.ok(rep0.body.extended.some(e => e.state === 'waiting') && rep0.body.extended.some(e => e.state === 'not-done'));
  assert.ok(rep0.body.limits.length >= 4);
  const list = (await j('/api/admin/orders')).body.orders.find(x => x.id === id);
  assert.ok(list.ext_pending > 0, 'письменные ждут разбора');

  const d = await j('/api/admin/orders/' + id);
  assert.equal(d.body.reviews['RU45-A-01'].score, 1);
  assert.equal(d.body.reviews['RU45-D-01'].help_code, '?');
  assert.equal(d.body.reviews['RU45-F-03'].source, 'pending');

  // платная услуга: оценка письменных по рубрике и обновление отчёта
  for (const it of bank.items.filter(i => !i.autoCheck)) {
    const r = await j(`/api/admin/orders/${id}/review`, 'POST', { itemId: it.id, helpCode: 'С', levels: it.rubric.map(c => Math.max(...Object.keys(c.levels).map(Number))), errorType: '', comment: 'хорошо' });
    assert.equal(r.body.score, r.body.max, it.id);
  }
  assert.equal((await j(`/api/admin/orders/${id}/review`, 'POST', { itemId: 'RU45-A-01', helpCode: 'Z' })).status, 400);
  assert.equal((await j(`/api/admin/orders/${id}/finalize`, 'POST', { summary: 'Итог эксперта', recommendations: 'Закрепить', publish: false })).status, 200);
  const rep = await j('/api/r/' + o.report_token);
  assert.equal(rep.status, 200, 'повторное сохранение не должно прятать отчёт');
  assert.equal(rep.body.summary, 'Итог эксперта');
  assert.ok(rep.body.extended.some(e => e.state === 'reviewed'));
  assert.ok(rep.body.areas.every(a => Array.isArray(a.gaps)));
  assert.equal((await j('/api/admin/orders/' + id, 'DELETE')).status, 200);
  assert.equal((await j('/api/c/' + o.token)).status, 404);
});

test('режим «готовность к школе»: модуль заданий и отчёт по школе', async () => {
  await j('/api/admin/login', 'POST', { code: 'test-code' });
  const { body: { id } } = await j('/api/admin/orders', 'POST', { label: 'Школа', goal: 'admission', schools: ['lit1533', 'sch57', 'nope', 'kurch', 'sch67'] });
  const { body: { orders, schools } } = await j('/api/admin/orders');
  assert.ok(schools.some(s => s.id === 'lit1533' && s.level === 'official'));
  const o = orders.find(x => x.id === id);
  assert.deepEqual(JSON.parse(o.schools), ['lit1533', 'sch57', 'kurch'], 'не более трёх, лишнее отброшено');
  const c = await j('/api/c/' + o.token);
  assert.equal(c.body.goal, 'admission');
  assert.equal(c.body.items.filter(i => i.module === 'admission').length, 8);
  // обычный заказ не получает модуль
  const { body: { id: id2 } } = await j('/api/admin/orders', 'POST', { label: 'Пробелы' });
  const o2 = (await j('/api/admin/orders')).body.orders.find(x => x.id === id2);
  assert.equal((await j('/api/c/' + o2.token)).body.items.filter(i => i.module === 'admission').length, 0);

  await j('/api/c/' + o.token + '/consent', 'POST', { agree: true });
  const wrong = new Set(['RU45-C-09', 'RU45-C-10']);
  for (const it of bank.items.filter(i => i.autoCheck)) {
    let v = it.key;
    if (wrong.has(it.id)) v = it.format === 'choice' ? 'Б' : it.key.map(() => 'x');
    await j('/api/c/' + o.token + '/answer', 'POST', { itemId: it.id, v });
  }
  assert.equal((await j('/api/c/' + o.token + '/submit', 'POST', {})).status, 200);
  const rep = (await j('/api/r/' + o.report_token)).body;
  assert.equal(rep.goal, 'admission');
  assert.equal(rep.readiness.length, 3);
  const l = rep.readiness.find(x => x.id === 'lit1533');
  assert.equal(l.counts.total, 11);
  assert.equal(l.counts.ok, 9);
  assert.equal(l.counts.gap, 2);
  assert.ok(l.requirements.find(q => q.text.startsWith('Раздельное написание НЕ')).advice.length > 0);
  const s57 = rep.readiness.find(x => x.id === 'sch57');
  assert.equal(s57.hasRequirements, false);
  assert.equal(s57.level, 'secondary');
  // отчёт «пробелы» без модуля не содержит блока готовности
  const o2c = await j('/api/c/' + o2.token + '/consent', 'POST', { agree: true });
  await j('/api/c/' + o2.token + '/submit', 'POST', {});
  assert.equal((await j('/api/r/' + o2.report_token)).body.readiness, null);
});

test('письменный ответ с рисунком и голосом принимается, чужие данные — нет', async () => {
  await j('/api/admin/login', 'POST', { code: 'test-code' });
  const { body: { id } } = await j('/api/admin/orders', 'POST', { label: 'Медиа' });
  const o = (await j('/api/admin/orders')).body.orders.find(x => x.id === id);
  await j('/api/c/' + o.token + '/consent', 'POST', { agree: true });
  const png = 'data:image/png;base64,iVBORw0KGgo=', aud = 'data:audio/webm;codecs=opus;base64,GkXfo59ChoEB';
  const a = u => j('/api/c/' + o.token + '/answer', 'POST', u);
  assert.equal((await a({ itemId: 'RU45-F-03', v: { text: 'ок', ink: png, audio: aud, audioSecs: 12 } })).status, 200);
  assert.equal((await a({ itemId: 'RU45-F-03', v: { text: '', ink: 'javascript:alert(1)' } })).status, 400);
  assert.equal((await a({ itemId: 'RU45-F-03', v: { audio: 'data:text/html;base64,AAAA' } })).status, 400);
  assert.equal((await a({ itemId: 'RU45-C-01', v: { ink: png } })).status, 400);
  const c = await j('/api/c/' + o.token);
  assert.equal(c.body.answers['RU45-F-03'].v.ink, png);
  const it = Object.fromEntries(c.body.items.map(i => [i.id, i]));
  assert.equal(it['RU45-C-01'].ui, 'gaps'); assert.ok(it['RU45-C-01'].tray.length >= 5);
  assert.equal(it['RU45-F-07'].choices, undefined, 'правильные слова не должны быть в подсказках');
  assert.deepEqual(it['RU45-D-01'].choices.slice().sort(), ['глагол', 'местоимение', 'прилагательное', 'существительное']);
});
