// Проверка выдачи доступа ученику: логин, пароль, приглашение, сессии.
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

async function studentCall(path, { method = 'GET', body, cookie: c } = {}) {
  const headers = {};
  if (body) headers['content-type'] = 'application/json';
  if (c) headers.cookie = c;
  const res = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined, redirect: 'manual' });
  const sc = res.headers.getSetCookie?.() || [];
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch { data = { raw: text }; }
  return { status: res.status, data, cookie: sc.map((x) => x.split(';')[0]).join('; ') };
}

console.log('=== Доступ ученика в кабинет ===');

const login = await call('/api/login', { method: 'POST', body: { code: '2468' } });
if (login.status === 200) ok('вход преподавателя'); else no('вход преподавателя', login.status);

const stamp = Date.now();
const made = await call('/api/students', {
  method: 'POST',
  body: { fullName: `Проверка Доступа ${stamp}`, grade: 9 },
});
if (made.status === 200) ok('ученик создан'); else no('ученик создан', JSON.stringify(made.data));
const sid = made.data.id;

// До выдачи доступа аккаунта нет
const before = await call(`/api/students/${sid}/account`);
if (before.status === 200 && before.data === null) ok('доступ ещё не выдан');
else no('доступ ещё не выдан', JSON.stringify(before.data).slice(0, 120));

// Короткий пароль отклоняется
const short = await call(`/api/students/${sid}/account`, {
  method: 'PUT',
  body: { login: `test.${stamp}`, password: '123' },
});
if (short.status === 400) ok('короткий пароль отклонён'); else no('короткий пароль отклонён', short.status);

// Некорректный логин отклоняется
const badLogin = await call(`/api/students/${sid}/account`, {
  method: 'PUT',
  body: { login: 'плохой логин!', password: 'Слово-2026' },
});
if (badLogin.status === 400) ok('некорректный логин отклонён'); else no('некорректный логин отклонён', badLogin.status);

// Нормальная выдача
const realLogin = `proverka.${stamp}`;
const given = await call(`/api/students/${sid}/account`, {
  method: 'PUT',
  body: { login: realLogin, password: 'Слово-2026' },
});
if (given.status === 200 && given.data.login === realLogin) ok('доступ выдан', realLogin);
else no('доступ выдан', JSON.stringify(given.data).slice(0, 200));

// Ученик реально входит
const sLogin = await studentCall('/api/student/login', { method: 'POST', body: { login: realLogin, password: 'Слово-2026' } });
if (sLogin.status === 200) ok('ученик вошёл с новым логином');
else no('ученик вошёл с новым логином', JSON.stringify(sLogin.data).slice(0, 200));

const overview = await studentCall('/api/student/overview', { cookie: sLogin.cookie });
if (overview.status === 200 && overview.data.profile?.fullName?.includes(String(stamp))) ok('кабинет открывается, данные верные');
else no('кабинет открывается, данные верные', JSON.stringify(overview.data).slice(0, 200));

// Сессия видна преподавателю
const sessions = await call(`/api/students/${sid}/sessions`);
if (sessions.status === 200 && sessions.data.length >= 1) ok('сессия учтена', `${sessions.data.length}`);
else no('сессия учтена', JSON.stringify(sessions.data).slice(0, 150));

// Смена пароля закрывает старый вход
await call(`/api/students/${sid}/account`, { method: 'PUT', body: { login: realLogin, password: 'Новый-Пароль-2026' } });
const oldPass = await studentCall('/api/student/login', { method: 'POST', body: { login: realLogin, password: 'Слово-2026' } });
if (oldPass.status === 401) ok('старый пароль перестал работать'); else no('старый пароль перестал работать', oldPass.status);

const newPass = await studentCall('/api/student/login', { method: 'POST', body: { login: realLogin, password: 'Новый-Пароль-2026' } });
if (newPass.status === 200) ok('новый пароль работает'); else no('новый пароль работает', newPass.status);

// Завершение сессий закрывает доступ по старой куке
await call(`/api/students/${sid}/sessions/revoke`, { method: 'POST' });
const afterKick = await studentCall('/api/student/overview', { cookie: newPass.cookie });
if (afterKick.status === 401) ok('после завершения сессий вход закрыт'); else no('после завершения сессий вход закрыт', afterKick.status);

// Приглашение — одноразовый код
const invite = await call(`/api/students/${sid}/invites`, { method: 'POST' });
if (invite.status === 200 && invite.data.code) ok('приглашение создано', `${String(invite.data.code).length} символов`);
else no('приглашение создано', JSON.stringify(invite.data).slice(0, 150));

const byInvite = await studentCall('/api/student/login', {
  method: 'POST',
  body: { login: realLogin, invite: invite.data.code },
});
if (byInvite.status === 200) ok('вход по приглашению работает'); else no('вход по приглашению работает', JSON.stringify(byInvite.data).slice(0, 150));

const reuse = await studentCall('/api/student/login', {
  method: 'POST',
  body: { login: realLogin, invite: invite.data.code },
});
if (reuse.status === 401) ok('повторно приглашение не срабатывает'); else no('повторно приглашение не срабатывает', reuse.status);

// Забрать доступ
const removed = await call(`/api/students/${sid}/account`, { method: 'DELETE' });
if (removed.status === 200) ok('доступ забран'); else no('доступ забран', removed.status);

const gone = await studentCall('/api/student/login', { method: 'POST', body: { login: realLogin, password: 'Новый-Пароль-2026' } });
if (gone.status === 401) ok('после отзыва доступ закрыт'); else no('после отзыва доступ закрыт', gone.status);

// Уборка
await call(`/api/students/${sid}`, { method: 'DELETE' });
const check = await call('/api/students');
if (!check.data.some((s) => s.id === sid)) ok('тестовый ученик удалён'); else no('тестовый ученик удалён', 'остался');

console.log(`\nИТОГ: успешно ${pass}, ошибок ${fail}`);
process.exit(fail ? 1 : 0);
