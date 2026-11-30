// Живая проверка ИИ-помощника: работает на данных платформы, без внешних сервисов.
const BASE = process.env.SLOVO_BASE || 'http://127.0.0.1:4173';
let cookie = '';
let pass = 0;
let fail = 0;
const ok = (n, e = '') => { pass += 1; console.log(`  ✓ ${n}${e ? ` — ${e}` : ''}`); };
const no = (n, d) => { fail += 1; console.log(`  ✗ ${n} — ${d}`); };

async function call(path, { method = 'GET', body } = {}) {
  const headers = {};
  if (body) headers['content-type'] = 'application/json';
  if (cookie) headers.cookie = cookie;
  const res = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined, redirect: 'manual' });
  const sc = res.headers.getSetCookie?.() || [];
  if (sc.length) cookie = sc.map((c) => c.split(';')[0]).join('; ');
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch { data = { raw: text }; }
  return { status: res.status, data };
}

async function ask(text) {
  const r = await call('/api/assistant', { method: 'POST', body: { message: text } });
  return r.data;
}

console.log('=== ИИ-помощник на данных платформы ===');

const login = await call('/api/login', { method: 'POST', body: { code: '2468' } });
if (login.status === 200) ok('вход преподавателя'); else no('вход преподавателя', login.status);

const questions = [
  ['общий вопрос', 'привет, что ты умеешь?', 'общий'],
  ['слабые места', 'кто отстаёт по пунктуации?', 'слабые места'],
  ['план занятия', 'собери план на ближайшее занятие', 'план занятия'],
  ['нагрузка', 'сколько у меня занятий на неделе?', 'нагрузка'],
  ['библиотека', 'что в методической библиотеке?', 'библиотека'],
  ['маршруты', 'как дела с маршрутами?', 'маршруты'],
  ['ученики', 'кто мои ученики?', 'ученики'],
  ['проверка работ', 'что нужно проверить?', 'проверка работ'],
  ['сроки', 'какие сроки по заданиям горят?', 'сроки'],
  ['программа', 'какие темы и умения заведены?', 'программа'],
];

for (const [label, text, expected] of questions) {
  const res = await ask(text);
  if (res.intent === expected) ok(`сценарий «${label}»`, res.intent);
  else no(`сценарий «${label}»`, `ожидался «${expected}», получен «${res.intent}»`);
  if (typeof res.reply === 'string' && res.reply.length > 30) ok(`ответ по «${label}» содержательный`, `${res.reply.length} символов`);
  else no(`ответ по «${label}» содержательный`, JSON.stringify(res.reply));
}

// Ответы ссылаются на реальные данные, а не выдумка
const weak = await ask('кто отстаёт?');
if (weak.reply.includes('Аня') || weak.reply.includes('диагностик')) ok('ответ про слабые места опирается на данные');
else no('ответ про слабые места опирается на данные', weak.reply.slice(0, 120));

const load = await ask('сколько занятий на неделе?');
if (/занятий/i.test(load.reply) && /\d/.test(load.reply)) ok('в сводке по нагрузке есть числа');
else no('в сводке по нагрузке есть числа', load.reply.slice(0, 120));

// Программа: ответ говорит о темах и умениях, а не отделывается общими словами
const program = await ask('какие темы в программе?');
if (/Тем|тем/i.test(program.reply) && /Умений|умени/i.test(program.reply)) ok('ответ про программу называет темы и умения');
else no('ответ про программу называет темы и умения', program.reply.slice(0, 140));

// История сохраняется
const history = await call('/api/assistant/history');
if (history.status === 200 && Array.isArray(history.data) && history.data.length >= 18) ok('история диалога сохраняется', `${history.data.length} сообщений`);
else no('история диалога сохраняется', JSON.stringify(history.data)?.slice(0, 150));

const hasRoles = history.data.every((m) => m.role === 'user' || m.role === 'assistant');
if (hasRoles) ok('в истории только реплики диалога'); else no('в истории только реплики диалога', 'посторонние роли');

// Помощник не выдумывает внешние сервисы
const external = await ask('позвони в поддержку и отправь письмо');
if (!/отправ(ил|лено)|позвонил/i.test(external.reply)) ok('помощник не делает внешних действий');
else no('помощник не делает внешних действий', external.reply.slice(0, 100));

console.log(`\nИТОГ: успешно ${pass}, ошибок ${fail}`);
process.exit(fail ? 1 : 0);
