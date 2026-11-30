// Проверка доступа по коду с сетевого адреса (не loopback).
const LAN = process.env.LAN || '192.168.0.10';
const PORT = process.env.PORT || '4173';
const BASE = `http://${LAN}:${PORT}`;

const results = [];
const check = (label, ok, extra = '') => {
  results.push(`${ok ? 'OK  ' : 'FAIL'} ${label}${extra ? ' — ' + extra : ''}`);
};

// 1. Без кода API закрыт
let res = await fetch(`${BASE}/api/students`);
check('API без кода → 401', res.status === 401, `код ${res.status}`);

// 2. Неверный код
res = await fetch(`${BASE}/api/login`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ code: '0000' }),
});
check('неверный код → 401', res.status === 401, `код ${res.status}`);

// 3. Верный код выдаёт куку
res = await fetch(`${BASE}/api/login`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ code: process.env.CODE || '2468' }),
});
const setCookie = res.headers.get('set-cookie') || '';
check('верный код → 200 + кука', res.status === 200 && setCookie.includes('slovo_session'), `код ${res.status}`);
const cookie = setCookie.split(';')[0];

// 4. Страница без куки — форма входа
res = await fetch(`${BASE}/`);
const html = await res.text();
check('страница без куки → форма входа', res.status === 200 && html.includes('Код доступа'));

// 5. С кукой API открыт
res = await fetch(`${BASE}/api/students`, { headers: { cookie } });
const students = await res.json().catch(() => null);
check('API с кукой → 200', res.status === 200, `код ${res.status}, учеников ${Array.isArray(students) ? students.length : '?'}`);

// 6. С кукой главная страница отдаётся
res = await fetch(`${BASE}/`, { headers: { cookie } });
const mainHtml = await res.text();
check('главная с кукой → приложение', res.status === 200 && mainHtml.includes('Слово — рабочая среда'));

// 7. Подделанная кука отклоняется
res = await fetch(`${BASE}/api/students`, { headers: { cookie: 'slovo_session=9999999999999.deadbeef' } });
check('подделанная кука → 401', res.status === 401, `код ${res.status}`);

// 8. Выход сбрасывает куку
res = await fetch(`${BASE}/api/logout`, { method: 'POST', headers: { cookie } });
const cleared = res.headers.get('set-cookie') || '';
check('выход → Max-Age=0', res.status === 200 && cleared.includes('Max-Age=0'));

// 9. Данные с локального адреса без кода
res = await fetch(`http://127.0.0.1:${PORT}/api/session`);
const local = await res.json();
check('локально без кода → доступ есть', local.authorized === true && local.loopback === true);

console.log(results.join('\n'));
process.exit(results.some((r) => r.startsWith('FAIL')) ? 1 : 0);
