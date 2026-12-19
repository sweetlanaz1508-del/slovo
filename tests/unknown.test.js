import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const dir = mkdtempSync(join(tmpdir(), 'slovo-unk-'));
process.env.SLOVO_DB = join(dir, 'x.db');
const { recordUnknown, listUnknown, teach, taughtReply, normalizePhrase, dismissUnknown } = await import('../src/unknown.js');
const { scriptReply } = await import('../src/teacher.js');

test('нормализация вырезает цифры, ссылки и возможные имена', () => {
  assert.equal(normalizePhrase('А Вася Петров звонил 89991234567 мне'), 'а звонил мне');
  assert.ok(normalizePhrase('x'.repeat(200)).length <= 60);
});
test('непонятая фраза копится со счётчиком, короткие и пустые не пишутся', () => {
  assert.equal(recordUnknown('ага'), false);
  recordUnknown('а у вас есть собака'); recordUnknown('а у вас есть собака');
  const it = listUnknown().items.find((x) => x.phrase.includes('собака'));
  assert.equal(it.count, 2);
});
test('scriptReply на непонятное помечает unknown, на понятное нет', () => {
  const out = {}; scriptReply('а у вас есть собака', { text: 'пр_красный', instr: 'Вставь букву.' }, { character: '' }, out);
  assert.equal(out.unknown, true);
  const o2 = {}; scriptReply('мне скучно', null, { character: '' }, o2); assert.notEqual(o2.unknown, true);
});
test('выученный ответ работает на похожие фразы и опечатки; ответ с подсказкой отклоняется', () => {
  assert.throws(() => teach({ phrase: 'а у вас есть собака', reply: 'Правильный ответ: пре' }));
  teach({ phrase: 'а у вас есть собака', reply: 'Собаки у меня нет, я программа. Вернёмся к заданию?' });
  assert.match(taughtReply('а у вас собаки есть'), /программа/);
  assert.match(taughtReply('у вас есть собака'), /программа/);
  assert.equal(listUnknown().items.some((x) => x.phrase.includes('собака')), false);
  const r = scriptReply('а у вас есть собака', null, { character: '' }); assert.match(r, /программа/);
  assert.equal(taughtReply('привет как дела у тебя'), null);
});
