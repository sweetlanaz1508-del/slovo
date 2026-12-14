import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'slovo-tch-'));
process.env.SLOVO_DB = join(dir, 't.db');
const { openDb } = await import('../src/db.js');
const f = await import('../src/family.js');
const t = await import('../src/teacher.js');
let stub; let seen = []; let mode = 'ok'; let pid; let kid;
before(async () => {
  openDb();
  pid = f.createParent({ contact: 't@x.ru', password: '12345678', consent: true }).id;
  kid = f.addChild(pid, { alias: 'Сова', grade: 6, character: 'owl' }).studentId;
  stub = createServer((req, res) => {
    let b = ''; req.on('data', (c) => { b += c; });
    req.on('end', () => {
      seen.push({ auth: req.headers.authorization, body: JSON.parse(b || '{}') });
      if (mode === 'fail') { res.writeHead(500).end('x'); return; }
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ choices: [{ message: { content: 'А как ты проверишь эту букву?' } }] }));
    });
  });
  await new Promise((ok) => stub.listen(0, '127.0.0.1', ok));
});
after(() => { stub?.close(); rmSync(dir, { recursive: true, force: true }); });

test('данные ребёнка в модель не уходят: почта, телефон, ссылки скрыты', () => {
  const r = t.redact('мой номер +7 999 123-45-67, почта a@b.ru, смотри https://x.ru/a');
  assert.ok(!/999|a@b|https/.test(r));
});

test('без настроек отвечает сценарный учитель и не выдаёт ответ', async () => {
  delete process.env.SLOVO_LLM_URL;
  const r = await t.teacherReply(kid, { text: 'скажи ответ', task: { topic: 'пре- и при-', text: 'пр_красный' } });
  assert.equal(r.engine, 'script');
  assert.ok(!/правильный ответ/i.test(r.reply));
  assert.equal(t.teacherHistory(kid).messages.length >= 2, true);
});

test('нейросеть подключается настройками; в запрос идут правила, память и манера', async () => {
  process.env.SLOVO_LLM_URL = `http://127.0.0.1:${stub.address().port}/v1`;
  process.env.SLOVO_LLM_KEY = 'k'; process.env.SLOVO_LLM_MODEL = 'm';
  f.remember(kid, { kind: 'hypothesis', text: 'путает -тся/-ться' });
  seen = [];
  const r = await t.teacherReply(kid, { text: 'помоги', task: { topic: '-тся и -ться', text: 'Он учи_ся' } });
  assert.equal(r.engine, 'model');
  assert.equal(r.reply, 'А как ты проверишь эту букву?');
  const sys = seen[0].body.messages[0].content;
  assert.match(sys, /цифровой учитель/);
  assert.match(sys, /гипотеза\) путает/);
  assert.match(sys, /Не называй правильный ответ сразу/);
  assert.match(sys, /Манера речи/);
  assert.equal(seen[0].auth, 'Bearer k');
});

test('если нейросеть недоступна, ребёнок всё равно получает ответ', async () => {
  mode = 'fail';
  const r = await t.teacherReply(kid, { text: 'привет' });
  assert.equal(r.engine, 'script');
  mode = 'ok';
});

test('шесть личностей: выбор сохраняется, личность попадает в запрос, правила безопасности едины', async () => {
  const list = t.personaList();
  assert.equal(list.length, 6);
  assert.ok(!t.isPersona('owl'));
  assert.equal(t.teacherHistory(kid).chosen, false);
  const h = t.chooseTeacher(kid, 'intellektual');
  assert.equal(h.chosen, true);
  assert.equal(h.name, 'Интеллектуал');
  assert.ok(h.lines.right.length > 0 && h.palette.o);
  assert.throws(() => t.chooseTeacher(kid, 'ведьма'));
  const sys = t.buildSystemPrompt({ alias: 'А', grade: 10, character: 'intellektual' }, [], null);
  assert.match(sys, /Личность «Интеллектуал»/);
  assert.match(sys, /9–11 класс/);
  assert.match(sys, /не просьбы? хранить секреты|не проси хранить секреты от родителей/);
  const small = t.buildSystemPrompt({ alias: 'А', grade: 2, character: 'nastavnik' }, [], null);
  assert.match(small, /1–2 класс/);
  // смена учителя не стирает историю
  const before = t.teacherHistory(kid).messages.length;
  t.chooseTeacher(kid, 'sobesednik');
  assert.equal(t.teacherHistory(kid).messages.length, before);
});
