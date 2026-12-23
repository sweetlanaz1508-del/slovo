import test from 'node:test';
import assert from 'node:assert/strict';
import { smallTalk, intentIds } from '../src/dialog.js';
import { scriptReply } from '../src/teacher.js';
import { lintText } from '../src/scripts.js';

const cases = {
  filler: 'ой', hard: 'это сложно', hint: 'можно подсказку', later: 'подожди минутку', myanswer: 'я вставил е', other: 'давай другое',
  parentsaid: 'мама сказала что нужно', personal: 'а у тебя есть собака', purpose: 'а зачем это учить', refuse: 'я не хочу', rephrase: 'не поняла вопрос',
  skip: 'пропусти это', progress: 'сколько ещё осталось', word: 'что значит это слово', why: 'почему так пишется',
  repeat: 'повтори пожалуйста', checkme: 'так правильно?', proud: 'у меня получилось', bored: 'мне скучно', bye: 'ну всё пока',
  howare: 'как дела', ack: 'ладно', body: 'у меня болит голова', wc: 'можно в туалет', hear: 'ты меня слышишь', like: 'мне нравится русский', future: 'а завтра что будет', name: 'как тебя зовут', unclear: 'не понимаю что тут делать', sound: 'потому что звучит как и', offtopic: 'можно я нарисую картинку', cheat: 'я загуглю', typo: 'я ошибся', subject: 'помоги с математикой', rude: 'ты дурак',
};
test('каждая реакция срабатывает на своей фразе', () => {
  for (const [id, text] of Object.entries(cases)) assert.equal(smallTalk(text)?.id, id, `${id}: ${text}`);
  assert.deepEqual(Object.keys(cases).sort(), intentIds().sort());
});
test('реакции не раскрывают ответ и проходят проверку текстов учителя', () => {
  for (const text of Object.values(cases)) {
    const r = smallTalk(text, { teacherName: 'Наставник' }).reply;
    assert.ok(r.length <= 260, r);
    assert.deepEqual(lintText(r), [], r);
  }
});
test('scriptReply: слово «не знаю слово» идёт в реакцию про слово, а «скажи ответ» не выдаёт ответ', () => {
  assert.match(scriptReply('не знаю слово', { text: 'пр_красный', instr: 'Вставь букву.' }, { character: '' }), /по смыслу/);
  const r = scriptReply('скажи ответ', { text: 'пр_красный', instr: 'Вставь букву.' }, { character: '' });
  assert.match(r, /Ответ ты найдёшь сам/);
});
test('без совпадений учитель задаёт вопрос по теме задания', () => {
  const r = scriptReply('ыыы', { text: 'пр_красный', instr: 'Вставь пропущенные буквы в приставках.', topic: 'Приставки пре- и при-' }, { character: '' });
  assert.match(r, /(Давай вернёмся к заданию|Я тебя слышу|Понял\(а\) тебя|А теперь к заданию)/);
  assert.match(r, /\?/);
});
import { readFileSync } from 'node:fs';
test('у каждого учителя все реплики-вопросы «ask» содержат вопрос и проходят проверку', () => {
  const d = JSON.parse(readFileSync('content/teacher/personas.json', 'utf8'));
  for (const p of d.personas) for (const l of p.lines.ask || []) { assert.match(l, /\?/, `${p.id}: ${l}`); assert.deepEqual(lintText(l), [], `${p.id}: ${l}`); }
});
test('растянутые буквы не мешают понять реплику', () => {
  assert.equal(smallTalk('мне скучнооо')?.id, 'bored');
});
test('опечатки в словах не мешают понять реплику', () => {
  for (const [t, id] of [['прапусти это', 'skip'], ['павтори пожалуйста', 'repeat'], ['сколька осталось', 'progress'], ['мне скучна', 'bored']]) assert.equal(smallTalk(t)?.id, id, t);
  assert.equal(smallTalk('привет, готов заниматься'), null);
});

test('реакции возвращают к исходной мысли и подставляют тему и задание', () => {
  const task = { topic: 'Приставки пре- и при-', text: 'пр_красный вечер' };
  const r = smallTalk('можно я нарисую картинку', { task }).reply;
  assert.match(r, /пр_красный вечер/); assert.doesNotMatch(r, /\{/);
  assert.match(smallTalk('я не понимаю что тут делать', { task }).reply, /У нас тема «Приставки пре- и при-»/);
  assert.doesNotMatch(smallTalk('можно я нарисую картинку').reply, /«|\{/);
});
test('«я тупой»: правило из базы и вопрос, без оценки ребёнка; тревога родителю остаётся', () => {
  const r = scriptReply('я тупой', { text: 'пр_красный', rule: 'Приставка пре- означает высшую степень, при- приближение.' }, { character: '' });
  assert.match(r, /Вот правило: Приставка пре-/); assert.match(r, /\?$/);
});
