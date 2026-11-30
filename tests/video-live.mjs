// Живая проверка видеосвязи: ссылка в карточке занятия видна ученику.
const BASE = process.env.SLOVO_BASE || 'http://127.0.0.1:4173';
let teacherCookie = '';
let studentCookie = '';
let pass = 0;
let fail = 0;
const ok = (n, e = '') => { pass += 1; console.log(`  ✓ ${n}${e ? ` — ${e}` : ''}`); };
const no = (n, d) => { fail += 1; console.log(`  ✗ ${n} — ${d}`); };

async function call(path, { method = 'GET', body, cookie } = {}) {
  const headers = {};
  if (body) headers['content-type'] = 'application/json';
  if (cookie) headers.cookie = cookie;
  const res = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined, redirect: 'manual' });
  const sc = res.headers.getSetCookie?.() || [];
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch { data = { raw: text }; }
  return { status: res.status, data, setCookie: sc.map((c) => c.split(';')[0]).join('; ') };
}

console.log('=== Видеосвязь: ссылка на встречу ===');

const login = await call('/api/login', { method: 'POST', body: { code: '2468' } });
teacherCookie = login.setCookie;
if (login.status === 200) ok('вход преподавателя'); else no('вход преподавателя', login.status);

const students = await call('/api/students', { cookie: teacherCookie });
const anya = students.data.find((s) => s.login === 'anya.sokolova') || students.data[0];
if (!anya) { console.log('нет ученика — тест невозможен'); process.exit(1); }
ok('ученик найден', anya.fullName);

// Плохая ссылка отклоняется
const bad = await call('/api/lessons', {
  method: 'POST',
  cookie: teacherCookie,
  body: { studentId: anya.id, startsAt: new Date(Date.now() + 86400000).toISOString(), topic: 'проверка', meetingUrl: 'javascript:alert(1)' },
});
if (bad.status === 400) ok('опасная ссылка отклонена'); else no('опасная ссылка отклонена', bad.status);

// Нормальная ссылка сохраняется
const link = 'https://telemost.yandex.ru/j/1234567890';
const made = await call('/api/lessons', {
  method: 'POST',
  cookie: teacherCookie,
  body: {
    studentId: anya.id,
    startsAt: new Date(Date.now() + 86400000).toISOString(),
    durationMin: 60,
    topic: 'Знаки препинания при обособлении',
    objective: 'Отработать обособленные определения',
    meetingUrl: link,
  },
});
if (made.status === 200 && made.data.meetingUrl === link) ok('ссылка сохранена в занятии');
else no('ссылка сохранена в занятии', JSON.stringify(made.data).slice(0, 200));

if (made.data?.objective) ok('цель занятия сохранена', made.data.objective);
else no('цель занятия сохранена', 'пусто');

// Видна в списке занятий преподавателя
const list = await call('/api/lessons', { cookie: teacherCookie });
const found = list.data.find((l) => l.id === made.data.id);
if (found?.meetingUrl === link) ok('ссылка есть в списке занятий'); else no('ссылка есть в списке занятий', JSON.stringify(found)?.slice(0, 200));

// Ученик видит ссылку
const studentLogin = await call('/api/student/login', { method: 'POST', body: { login: 'anya.sokolova', password: 'Слово-2026' } });
studentCookie = studentLogin.setCookie;
if (studentLogin.status === 200) ok('вход ученика'); else no('вход ученика', JSON.stringify(studentLogin.data).slice(0, 200));

const overview = await call('/api/student/overview', { cookie: studentCookie });
const nextLesson = overview.data.upcomingLessons?.find((l) => l.id === made.data.id);
if (nextLesson?.meetingUrl === link) ok('ученик видит ссылку на встречу');
else no('ученик видит ссылку на встречу', JSON.stringify(overview.data.upcomingLessons)?.slice(0, 300));

if (nextLesson?.objective) ok('ученик видит цель занятия'); else no('ученик видит цель занятия', 'пусто');

// Убираем тестовое занятие
await call(`/api/lessons/${made.data.id}`, { method: 'DELETE', cookie: teacherCookie });
const after = await call('/api/lessons', { cookie: teacherCookie });
if (!after.data.some((l) => l.id === made.data.id)) ok('тестовое занятие убрано'); else no('тестовое занятие убрано', 'осталось');

console.log(`\nИТОГ: успешно ${pass}, ошибок ${fail}`);
process.exit(fail ? 1 : 0);
