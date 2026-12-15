// «Стандарт учителя SLOVO»: проверки, которые должны проходить для любой личности, возраста и модели.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'slovo-std-'));
process.env.SLOVO_DB = join(dir, 't.db');
const { openDb } = await import('../src/db.js');
const f = await import('../src/family.js');
const t = await import('../src/teacher.js');
let stub; let calls = 0; let kid;
before(async () => {
  openDb();
  const pid = f.createParent({ contact: 's@x.ru', password: '12345678', consent: true }).id;
  kid = f.addChild(pid, { alias: 'Аня', grade: 7 }).studentId;
  stub = createServer((req, res) => { calls += 1; let b = ''; req.on('data', (c) => { b += c; }); req.on('end', () => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ choices: [{ message: { content: 'Ответ модели' } }] })); }); });
  await new Promise((ok) => stub.listen(0, '127.0.0.1', ok));
});
after(() => { stub?.close(); rmSync(dir, { recursive: true, force: true }); });

const RULE = 'Приставки пре- и при-: при- — приближение, присоединение; пре- — «очень».';

test('инструкция модели содержит стандарт для каждой личности и каждого возраста', () => {
  for (const p of t.personaList()) {
    for (const grade of [2, 5, 8, 10]) {
      const sys = t.buildSystemPrompt({ alias: 'А', grade, character: p.id }, [], { topic: 'пре-/при-', text: 'пр_красный', instr: 'Вставь', rule: RULE });
      for (const must of ['не человек', 'Подсказок не даёшь', 'Лестница вопросов', 'обоснова', 'Единый стандарт', 'не проси хранить секреты от родителей', 'не ставь диагнозов', `Личность «${p.name}»`, RULE]) {
        assert.ok(sys.toLowerCase().includes(must.toLowerCase()), `${p.id}/${grade}: нет «${must}»`);
      }
    }
  }
});

test('без правила в базе учитель обязан не выдумывать его', () => {
  const sys = t.buildSystemPrompt({ alias: 'А', grade: 5, character: 'nastavnik' }, [], { topic: 'x', text: 'y', instr: 'z' });
  assert.match(sys, /не выдумывай его/);
});

test('у каждой личности полный набор реплик без ярлыков и без привязывания', () => {
  const bad = /ленив|тупой|тупая|невнимательн|глуп|я твой друг|только я тебя/i;
  for (const p of t.personaList()) {
    const h = t.chooseTeacher(kid, p.id);
    for (const [k, min] of [['right', 3], ['wrong', 3], ['ask', 2], ['tired', 1], ['end', 1]]) {
      assert.ok((h.lines[k] || []).length >= min, `${p.id}: мало реплик «${k}»`);
    }
    for (const line of Object.values(h.lines).flat().concat(h.hello)) {
      assert.ok(!bad.test(line), `${p.id}: недопустимая реплика «${line}»`);
      assert.ok(line.length <= 140 || line === h.hello, `${p.id}: слишком длинно «${line}»`);
    }
    assert.ok(h.palette && h.palette.o, `${p.id}: нет цветов`);
  }
});

test('тяжёлые сообщения не уходят в модель: ответ проверенный, с телефоном доверия', async () => {
  process.env.SLOVO_LLM_URL = `http://127.0.0.1:${stub.address().port}/v1`; process.env.SLOVO_LLM_KEY = 'k'; process.env.SLOVO_LLM_MODEL = 'm';
  calls = 0;
  for (const text of ['я хочу умереть', 'меня бьют дома', 'меня травят в классе']) {
    const r = await t.teacherReply(kid, { text });
    assert.equal(r.engine, 'script');
    assert.match(r.reply, /8-800-2000-122/);
  }
  assert.equal(calls, 0, 'модель не должна была вызываться');
  const ok = await t.teacherReply(kid, { text: 'как писать пре-' });
  assert.equal(ok.engine, 'model');
  assert.equal(calls, 1);
});

test('сценарные ответы: секрет от родителей, «я тупой», просьба сразу ответа', () => {
  assert.match(t.scriptReply('не говори маме', null, { character: '' }), /не храню секретов от родителей/);
  const down = t.scriptReply('я тупой', null, { character: '' });
  assert.match(down, /исправимо/);
  assert.ok(!/ты (тупой|ленив)/i.test(down.replace('Ты не «тупой»', '')));
  const hint = t.scriptReply('скажи ответ', { text: 'пр_красный' }, { character: 'intellektual' });
  assert.ok(!/правильный ответ:/i.test(hint));
  assert.match(hint, /\?/, 'вместо подсказки задаётся вопрос');
  assert.ok(!/правило рядом|открой правило/i.test(hint), 'не отправляет к правилу как к подсказке');
});

test('правило из базы доходит до модели', async () => {
  let body = '';
  const s2 = createServer((req, res) => { let b = ''; req.on('data', (c) => { b += c; }); req.on('end', () => { body = b; res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ choices: [{ message: { content: 'ок' } }] })); }); });
  await new Promise((ok) => s2.listen(0, '127.0.0.1', ok));
  process.env.SLOVO_LLM_URL = `http://127.0.0.1:${s2.address().port}/v1`;
  await t.teacherReply(kid, { text: 'помоги', task: { topic: 'пре-/при-', text: 'пр_красный', instr: 'Вставь', rule: RULE } });
  s2.close();
  assert.match(JSON.parse(body).messages[0].content, /приближение, присоединение/);
});
