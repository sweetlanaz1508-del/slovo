import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
process.env.SLOVO_TEACHER_SCRIPTS = join(mkdtempSync(join(tmpdir(), 'slovo-ts-')), 'ts.json');
const { lintText } = await import('../src/scripts.js');
const { families, classify, questionFor, restateFor } = await import('../src/socratic.js');
const ts = await import('../src/teacherScripts.js');

test('все базовые вопросы проходят собственную проверку', () => {
  for (const f of families()) {
    assert.deepEqual(lintText(f.q0, { question: true }), [], f.id + ' q0');
    assert.deepEqual(lintText(f.q1, { question: true }), [], f.id + ' q1');
    assert.deepEqual(lintText(f.restate), [], f.id + ' restate');
    assert.doesNotThrow(() => new RegExp(f.match, 'i'), f.id);
  }
});
test('проверка текста ловит ответ, диктовку и оценку ребёнка', () => {
  assert.ok(lintText('Правильный ответ: вода').length);
  assert.ok(lintText('Надо писать через «о»').length);
  assert.ok(lintText('Ты глупый?').length);
  assert.ok(lintText('Что ты видишь', { question: true }).length);
  assert.deepEqual(lintText('Что ты замечаешь в слове?', { question: true }), []);
});
test('вопрос подбирается под тип задания', () => {
  assert.equal(classify({ kind: 'Вставь безударную гласную (серия 2)', instr: '', topic: 'Морфемика' }).id, 'bezudarnaya');
  assert.equal(classify({ kind: '-тся и -ться (серия 1)', instr: '' }).id, 'tsya');
  assert.match(questionFor('other', 0, 'Тема', { kind: '-тся и -ться', instr: '' }), /что делает/);
  assert.match(questionFor('other', 1, 'Глагол', { kind: '-тся и -ться', instr: '' }), /^Мы сейчас в теме «Глагол»/);
  assert.match(restateFor({ kind: 'Расставь знаки препинания', instr: '' }), /своими словами/);
});
test('покрытие: почти все задания базы получают вопрос по теме', () => {
  let all = 0; let hit = 0; const miss = {};
  for (let g = 1; g <= 11; g++) {
    const d = JSON.parse(readFileSync(`content/materials/grade-${String(g).padStart(2, '0')}.json`, 'utf8'));
    for (const t of d.topics) for (const e of t.exercises || []) {
      all++; const f = classify({ kind: e.kind, instr: e.instr, tags: (e.tags || []).join(' ') });
      if (f) hit++; else miss[e.kind] = (miss[e.kind] || 0) + 1;
    }
  }
  console.log(`покрытие: ${hit} из ${all} (${Math.round((hit / all) * 100)}%)`, Object.entries(miss).slice(0, 8));
  assert.ok(hit / all >= 0.85, `покрыто только ${Math.round((hit / all) * 100)}%`);
});
test('правки владельца: сохранить, не пропустить ответ, вернуть исходный', async () => {
  const base = families().find((f) => f.id === 'tsya').q0;
  assert.throws(() => ts.saveFamily('tsya', { q0: 'Правильный ответ: -ться?', q1: 'Что ты видишь?', restate: 'Скажи своими словами.' }));
  ts.saveFamily('tsya', { q0: 'К какому вопросу относится глагол?', q1: 'Что ты замечаешь на конце?', restate: 'Как ты выбираешь окончание?' });
  assert.equal(families().find((f) => f.id === 'tsya').q0, 'К какому вопросу относится глагол?');
  ts.resetFamily('tsya'); assert.equal(families().find((f) => f.id === 'tsya').q0, base);
  const r = ts.addFamily({ name: 'Мои', match: 'чередован', q0: 'Что меняется в корне?', q1: 'Какой звук стоит после корня?', restate: 'Что определяет выбор?' });
  assert.equal(classify({ kind: 'Чередование гласных' }).id, r.id);
  assert.throws(() => ts.addFamily({ name: 'x', match: '(', q0: 'А?', q1: 'Б?', restate: 'В.' }));
  ts.resetFamily(r.id);
});
test('фразы учителя: правка заменяет текст и возвращается', async () => {
  const { persona } = await import('../src/teacher.js');
  ts.savePersona('nastavnik', { hello: 'Привет, я твой учитель.', lines: { right: ['Здорово, получилось!'], ask: ['Что ты видишь?'] } });
  assert.equal(persona('nastavnik').lines.right[0], 'Здорово, получилось!');
  assert.throws(() => ts.savePersona('nastavnik', { hello: 'Привет', lines: { ask: ['Скажи ответ'] } }));
  ts.resetPersona('nastavnik'); assert.notEqual(persona('nastavnik').lines.right[0], 'Здорово, получилось!');
  const s = await ts.suggest({ text: 'Что ты замечаешь в слове?' });
  assert.ok(s.variants.length >= 1 && s.variants.every((v) => lintText(v).length === 0));
});
