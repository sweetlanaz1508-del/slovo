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
  recordUnknown('а можно я нарисую картинку'); recordUnknown('а можно я нарисую картинку');
  const it = listUnknown().items.find((x) => x.phrase.includes('нарисую'));
  assert.equal(it.count, 2);
});
test('scriptReply на непонятное помечает unknown, на понятное нет', () => {
  const out = {}; scriptReply('а можно я нарисую картинку', { text: 'пр_красный', instr: 'Вставь букву.' }, { character: '' }, out);
  assert.equal(out.unknown, true);
  const o2 = {}; scriptReply('мне скучно', null, { character: '' }, o2); assert.notEqual(o2.unknown, true);
});
test('выученный ответ работает на похожие фразы и опечатки; ответ с подсказкой отклоняется', () => {
  assert.throws(() => teach({ phrase: 'а можно я нарисую картинку', reply: 'Правильный ответ: пре' }));
  teach({ phrase: 'а можно я нарисую картинку', reply: 'Рисовать будем после урока. Расскажи, что бы ты нарисовал?' });
  assert.match(taughtReply('можно мне нарисовать картинки'), /после урока/);
  assert.match(taughtReply('можно я нарисую картинку'), /после урока/);
  assert.equal(listUnknown().items.some((x) => x.phrase.includes('нарисую')), false);
  const r = scriptReply('а можно я нарисую картинку', null, { character: '' }); assert.match(r, /после урока/);
  assert.equal(taughtReply('привет как дела у тебя'), null);
});
