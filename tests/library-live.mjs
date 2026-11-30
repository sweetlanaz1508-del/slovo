// Проверка методической структуры: темы, умения, разделы.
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
  const res = await fetch(BASE + path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const sc = res.headers.getSetCookie?.() || [];
  if (sc.length) cookie = sc.map((c) => c.split(';')[0]).join('; ');
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch { data = { raw: text }; }
  return { status: res.status, data };
}

console.log('=== Методическая структура ===');

const login = await call('/api/login', { method: 'POST', body: { code: '2468' } });
if (login.status === 200) ok('вход преподавателя'); else no('вход преподавателя', login.status);

const before = await call('/api/topics');
const topicsBefore = before.data.length;

// --- Темы ---
const empty = await call('/api/topics', { method: 'POST', body: { name: '   ' } });
if (empty.status === 400) ok('пустое название темы отклонено'); else no('пустое название темы отклонено', empty.status);

const badRange = await call('/api/topics', { method: 'POST', body: { name: 'Кривой диапазон', gradeMin: 9, gradeMax: 7 } });
if (badRange.status === 400) ok('диапазон классов проверяется'); else no('диапазон классов проверяется', badRange.status);

const made = await call('/api/topics', { method: 'POST', body: { name: 'Проверочная тема', area: 'Синтаксис', gradeMin: 8, gradeMax: 9 } });
if (made.status === 200 && made.data.id) ok('тема создана'); else no('тема создана', JSON.stringify(made.data).slice(0, 150));
const topicId = made.data.id;

const listed = await call('/api/topics');
if (listed.data.length === topicsBefore + 1) ok('тема появилась в списке'); else no('тема появилась в списке', `${listed.data.length} vs ${topicsBefore + 1}`);

const byGrade = await call('/api/topics?grade=8');
if (byGrade.data.some((t) => t.id === topicId)) ok('фильтр по классу находит тему');
else no('фильтр по классу находит тему', JSON.stringify(byGrade.data).slice(0, 120));

const notMyGrade = await call('/api/topics?grade=5');
if (!notMyGrade.data.some((t) => t.id === topicId)) ok('тема не попадает в чужой класс');
else no('тема не попадает в чужой класс', 'нашлась в 5 классе');

const renamed = await call(`/api/topics/${topicId}`, { method: 'PATCH', body: { name: 'Проверочная тема 2', area: 'Морфология' } });
const refreshed = await call('/api/topics');
const rd = refreshed.data.find((t) => t.id === topicId);
if (renamed.status === 200 && rd?.name === 'Проверочная тема 2' && rd?.area === 'Морфология') ok('тема переименована');
else no('тема переименована', JSON.stringify(rd).slice(0, 120));

// --- Умения ---
const skill = await call('/api/skills', { method: 'POST', body: { name: 'Проверочное умение', area: 'Синтаксис' } });
if (skill.status === 200 && skill.data.id) ok('умение создано'); else no('умение создано', JSON.stringify(skill.data).slice(0, 150));
const skillId = skill.data.id;

const again = await call('/api/skills', { method: 'POST', body: { name: 'Проверочное умение', area: 'Другое' } });
if (again.data.id === skillId) ok('повторное умение не дублируется'); else no('повторное умение не дублируется', 'создан дубль');

const skills = await call('/api/skills');
const found = skills.data.find((s) => s.id === skillId);
if (found && typeof found.materialCount === 'number') ok('у умения считается число материалов', `материалов: ${found.materialCount}`);
else no('у умения считается число материалов', JSON.stringify(found).slice(0, 120));

// --- Материал с разделом и умением попадает в сводку ---
const material = await call('/api/materials', {
  method: 'POST',
  body: { title: 'Материал для сводки', kind: 'note', gradeMin: 8, gradeMax: 8, section: 'Синтаксис', skill: 'Проверочное умение', body: 'текст' },
});
if (material.status === 200) ok('материал с разделом создан'); else no('материал с разделом создан', JSON.stringify(material.data).slice(0, 150));
const materialId = material.data.id;

const sections = await call('/api/library/sections');
const sec = sections.data.find((s) => s.section === 'Синтаксис');
if (sec && sec.total >= 1) ok('раздел попал в сводку', `всего: ${sec.total}, готово: ${sec.ready}`);
else no('раздел попал в сводку', JSON.stringify(sections.data).slice(0, 150));

const skillsAfter = await call('/api/skills');
const linked = skillsAfter.data.find((s) => s.id === skillId);
if (linked && linked.materialCount >= 1) ok('материал привязался к умению', `материалов: ${linked.materialCount}`);
else no('материал привязался к умению', JSON.stringify(linked).slice(0, 120));

// --- Уборка ---
await call(`/api/materials/${materialId}`, { method: 'DELETE' });
const skillGone = await call(`/api/skills/${skillId}`, { method: 'DELETE' });
if (skillGone.status === 200) ok('умение удалено'); else no('умение удалено', skillGone.status);

const topicGone = await call(`/api/topics/${topicId}`, { method: 'DELETE' });
if (topicGone.status === 200) ok('тема удалена'); else no('тема удалена', topicGone.status);

const missing = await call(`/api/topics/${topicId}`, { method: 'DELETE' });
if (missing.status === 404) ok('повторное удаление темы даёт 404'); else no('повторное удаление темы даёт 404', missing.status);

const finalTopics = await call('/api/topics');
if (finalTopics.data.length === topicsBefore) ok('состояние библиотеки восстановлено');
else no('состояние библиотеки восстановлено', `${finalTopics.data.length} vs ${topicsBefore}`);

console.log(`\nИТОГ: успешно ${pass}, ошибок ${fail}`);
process.exit(fail ? 1 : 0);
