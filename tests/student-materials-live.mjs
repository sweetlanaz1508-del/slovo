// Проверка материалов в кабинете ученика: видит только готовое и только своего класса.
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

async function asStudent(path, c, { method = 'GET', body } = {}) {
  const headers = {};
  if (body) headers['content-type'] = 'application/json';
  if (c) headers.cookie = c;
  const res = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined, redirect: 'manual' });
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch { data = { raw: text }; }
  const sc = res.headers.getSetCookie?.() || [];
  return { status: res.status, data, cookie: sc.map((x) => x.split(';')[0]).join('; ') };
}

console.log('=== Материалы в кабинете ученика ===');

const login = await call('/api/login', { method: 'POST', body: { code: '2468' } });
if (login.status === 200) ok('вход преподавателя'); else no('вход преподавателя', login.status);

const stamp = Date.now();
const pupil = await call('/api/students', {
  method: 'POST',
  body: { fullName: `Проверка Материалов ${stamp}`, grade: 6 },
});
if (pupil.status === 200) ok('ученик 6 класса создан'); else no('ученик 6 класса создан', JSON.stringify(pupil.data));
const sid = pupil.data.id;

const account = await call(`/api/students/${sid}/account`, {
  method: 'PUT',
  body: { login: `mat.${stamp}`, password: 'Слово-2026' },
});
if (account.status === 200) ok('доступ выдан'); else no('доступ выдан', JSON.stringify(account.data).slice(0, 150));

const sLogin = await asStudent('/api/student/login', '', {
  method: 'POST',
  body: { login: `mat.${stamp}`, password: 'Слово-2026' },
});
const sc = sLogin.cookie;
if (sLogin.status === 200 && sc) ok('ученик вошёл'); else no('ученик вошёл', JSON.stringify(sLogin.data).slice(0, 150));

// Готовый материал для 6 класса — должен быть виден
const forSix = await call('/api/materials', {
  method: 'POST',
  body: { title: `Готовый для шестого ${stamp}`, kind: 'exercise', gradeMin: 6, gradeMax: 6, body: 'Текст правила', status: 'ready' },
});
if (forSix.status === 200) ok('материал для 6 класса создан'); else no('материал для 6 класса создан', JSON.stringify(forSix.data).slice(0, 150));
const matId = forSix.data.id;

// Черновик того же класса — видеть нельзя
const draft = await call('/api/materials', {
  method: 'POST',
  body: { title: `Черновик ${stamp}`, kind: 'note', gradeMin: 6, gradeMax: 6, status: 'draft' },
});
if (draft.status === 200) ok('черновик создан'); else no('черновик создан', draft.status);

// Материал другого класса — видеть нельзя
const otherGrade = await call('/api/materials', {
  method: 'POST',
  body: { title: `Только для десятого ${stamp}`, kind: 'note', gradeMin: 10, gradeMax: 11, status: 'ready' },
});
if (otherGrade.status === 200) ok('материал другого класса создан'); else no('материал другого класса создан', otherGrade.status);

const seen = await asStudent('/api/student/materials', sc);
if (seen.status === 200 && Array.isArray(seen.data)) ok('список материалов получен', `${seen.data.length}`);
else no('список материалов получен', JSON.stringify(seen.data).slice(0, 150));

const titles = seen.data.map((m) => m.title);
if (titles.includes(`Готовый для шестого ${stamp}`)) ok('готовый материал своего класса виден');
else no('готовый материал своего класса виден', titles.join(' | ').slice(0, 150));

if (!titles.includes(`Черновик ${stamp}`)) ok('черновик ученику не виден');
else no('черновик ученику не виден', 'черновик попал в список');

if (!titles.includes(`Только для десятого ${stamp}`)) ok('материал другого класса не виден');
else no('материал другого класса не виден', 'чужой класс попал в список');

const mine = seen.data.find((m) => m.id === matId);
if (mine && mine.body === 'Текст правила' && mine.kind === 'exercise') ok('содержание и тип материала доходят');
else no('содержание и тип материала доходят', JSON.stringify(mine).slice(0, 150));

// Снятый с публикации материал исчезает
await call(`/api/materials/${matId}`, { method: 'PATCH', body: { status: 'draft' } });
const afterHide = await asStudent('/api/student/materials', sc);
if (!afterHide.data.some((m) => m.id === matId)) ok('снятый с публикации материал исчез');
else no('снятый с публикации материал исчез', 'материал всё ещё виден');

// Без входа материалы не отдаются
const anonymous = await asStudent('/api/student/materials', '');
if (anonymous.status === 401) ok('без входа материалы не отдаются');
else no('без входа материалы не отдаются', anonymous.status);

// Уборка
for (const m of [matId, draft.data.id, otherGrade.data.id]) {
  await call(`/api/materials/${m}`, { method: 'DELETE' });
}
await call(`/api/students/${sid}`, { method: 'DELETE' });

const materials = await call('/api/materials');
const leftovers = materials.data.filter((m) => String(m.title).includes(String(stamp)));
if (!leftovers.length) ok('тестовые материалы убраны');
else no('тестовые материалы убраны', `${leftovers.length} осталось`);

const students = await call('/api/students');
if (!students.data.some((s) => s.id === sid)) ok('тестовый ученик удалён');
else no('тестовый ученик удалён', 'остался');

console.log(`\nИТОГ: успешно ${pass}, ошибок ${fail}`);
process.exit(fail ? 1 : 0);
