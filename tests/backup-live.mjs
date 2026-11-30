// Живой тест резервного копирования и восстановления.
// Проверяет главное правило проекта: копия рабочая только после успешного восстановления.

const BASE = process.env.SLOVO_BASE || 'http://127.0.0.1:4173';
const CODE = process.env.SLOVO_ACCESS_CODE || '2468';

let cookie = '';
let passed = 0;
let failed = 0;

function ok(name, extra = '') {
  passed += 1;
  console.log(`  ✓ ${name}${extra ? ` — ${extra}` : ''}`);
}
function fail(name, detail) {
  failed += 1;
  console.log(`  ✗ ${name} — ${detail}`);
}

async function api(path, { method = 'GET', body } = {}) {
  const headers = {};
  if (body) headers['content-type'] = 'application/json';
  if (cookie) headers.cookie = cookie;
  const res = await fetch(BASE + path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
    redirect: 'manual',
  });
  const setCookie = res.headers.getSetCookie?.() || [];
  if (setCookie.length) cookie = setCookie.map((c) => c.split(';')[0]).join('; ');
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch { data = { raw: text }; }
  return { status: res.status, data };
}

try {
  console.log('=== Резервное копирование и восстановление ===');

  const login = await api('/api/login', { method: 'POST', body: { code: CODE } });
  if (login.status === 200) ok('вход выполнен'); else fail('вход выполнен', `код ${login.status}`);

  // 1. Создаём контрольную запись, чтобы проверить перенос данных
  const marker = `Проверка копии ${Date.now()}`;
  const student = await api('/api/students', { method: 'POST', body: { fullName: marker, grade: 8 } });
  if (student.status === 200) ok('контрольный ученик создан'); else fail('контрольный ученик создан', JSON.stringify(student.data));

  // 2. Создаём копию
  const created = await api('/api/backups', { method: 'POST', body: { note: 'живой тест' } });
  const backup = created.data;
  if (created.status === 200 && backup.name) ok('копия создана', backup.name);
  else fail('копия создана', JSON.stringify(created.data));

  if (!backup.name) throw new Error('без копии дальнейшие шаги невозможны');

  if (backup.totalRows > 0) ok('в копии есть строки', `всего ${backup.totalRows}`);
  else fail('в копии есть строки', 'ноль строк');

  if (backup.counts.students >= 1) ok('в манифесте учтены ученики', `${backup.counts.students}`);
  else fail('в манифесте учтены ученики', JSON.stringify(backup.counts));

  // 3. Проверка копии
  const verified = await api(`/api/backups/${backup.name}/verify`, { method: 'POST' });
  if (verified.status === 200 && verified.data.ok) {
    ok('копия прошла проверку целостности', verified.data.manifest?.verifyDetail || '');
  } else {
    fail('копия прошла проверку целостности', JSON.stringify(verified.data).slice(0, 200));
  }

  // 4. Тест восстановления на отдельной базе
  const restoreTest = await api(`/api/backups/${backup.name}/test`, { method: 'POST' });
  if (restoreTest.status === 200 && restoreTest.data.ok) {
    ok('тест восстановления на копии прошёл', `строк ${restoreTest.data.totalRows}`);
  } else {
    fail('тест восстановления на копии прошёл', JSON.stringify(restoreTest.data).slice(0, 300));
  }
  if (restoreTest.data?.probeRemoved) ok('временная база теста удалена');
  else fail('временная база теста удалена', 'файл остался');

  // 5. Портим данные: удаляем контрольного ученика
  await api(`/api/students/${student.data.id}`, { method: 'DELETE' });
  const afterDelete = await api('/api/students');
  const gone = !afterDelete.data.some((s) => s.id === student.data.id);
  if (gone) ok('данные изменены после копии'); else fail('данные изменены после копии', 'ученик не удалился');

  // 6. Восстанавливаем из копии
  const restored = await api(`/api/backups/${backup.name}/restore`, { method: 'POST', body: {} });
  if (restored.status === 200 && restored.data.ok) ok('восстановление выполнено');
  else fail('восстановление выполнено', JSON.stringify(restored.data).slice(0, 300));

  if (restored.data?.safetyBackup) ok('сделана предохранительная копия', restored.data.safetyBackup);
  else fail('сделана предохранительная копия', 'не создана');

  // 7. Проверяем, что данные вернулись
  const afterRestore = await api('/api/students');
  const back = afterRestore.data.some((s) => s.id === student.data.id);
  if (back) ok('удалённый ученик вернулся из копии');
  else fail('удалённый ученик вернулся из копии', `учеников ${afterRestore.data.length}`);

  if (restored.data?.mismatches?.length === 0) ok('количество строк совпало по всем таблицам');
  else fail('количество строк совпало по всем таблицам', JSON.stringify(restored.data?.mismatches));

  if (restored.data?.brokenLinks === 0) ok('ссылки между таблицами целы');
  else fail('ссылки между таблицами целы', `нарушено ${restored.data?.brokenLinks}`);

  // 8. Выгрузка в переносимом виде содержит все таблицы
  const full = await api('/api/backup/export');
  const tablesCount = Object.keys(full.data?.tables || {}).length;
  if (full.status === 200 && tablesCount >= 15) ok('полная выгрузка содержит таблицы', `${tablesCount}`);
  else fail('полная выгрузка содержит таблицы', `${tablesCount}`);

  const hasStudents = Array.isArray(full.data?.tables?.students);
  if (hasStudents) ok('в выгрузке есть ученики как данные');
  else fail('в выгрузке есть ученики как данные', 'нет массива');

  // 9. Список копий отдаётся
  const list = await api('/api/backups');
  if (list.status === 200 && Array.isArray(list.data) && list.data.length >= 1) {
    ok('список копий отдаётся', `${list.data.length}`);
  } else {
    fail('список копий отдаётся', JSON.stringify(list.data).slice(0, 200));
  }

  const listed = list.data?.find((b) => b.name === backup.name);
  if (listed?.verified) ok('статус проверки сохранён в списке');
  else fail('статус проверки сохранён в списке', JSON.stringify(listed).slice(0, 200));

  // 10. Скачивание файлов копии
  const dbFile = await fetch(`${BASE}/api/backups/${backup.name}/db`, { headers: { cookie } });
  const dbBuf = await dbFile.arrayBuffer();
  if (dbFile.ok && dbBuf.byteLength > 1000) ok('файл базы скачивается', `${Math.round(dbBuf.byteLength / 1024)} КБ`);
  else fail('файл базы скачивается', `код ${dbFile.status}, ${dbBuf.byteLength} байт`);

  const jsonFile = await fetch(`${BASE}/api/backups/${backup.name}/json`, { headers: { cookie } });
  const jsonText = await jsonFile.text();
  let jsonOk = false;
  try {
    const parsed = JSON.parse(jsonText);
    jsonOk = parsed.format === 'slovo-export' && Boolean(parsed.tables);
  } catch { jsonOk = false; }
  if (jsonFile.ok && jsonOk) ok('JSON-выгрузка скачивается и читается');
  else fail('JSON-выгрузка скачивается и читается', `код ${jsonFile.status}`);

  // 11. Восстановление из загруженного JSON обратно в систему
  const roundtrip = await api('/api/restore', { method: 'POST', body: { data: JSON.parse(jsonText) } });
  if (roundtrip.status === 200 && roundtrip.data.ok) ok('восстановление из JSON работает');
  else fail('восстановление из JSON работает', JSON.stringify(roundtrip.data).slice(0, 300));

  // 12. Мусорная выгрузка отклоняется
  const junk = await api('/api/restore', { method: 'POST', body: { data: { hello: 'world' } } });
  if (junk.status === 400) ok('чужая выгрузка отклонена');
  else fail('чужая выгрузка отклонена', `код ${junk.status}`);

  // 13. Уборка: удаляем контрольного ученика
  await api(`/api/students/${student.data.id}`, { method: 'DELETE' });
  const cleaned = await api('/api/students');
  if (!cleaned.data.some((s) => s.id === student.data.id)) ok('контрольные данные убраны');
  else fail('контрольные данные убраны', 'остались');

  console.log(`\nИТОГ: успешно ${passed}, ошибок ${failed}`);
  process.exit(failed ? 1 : 0);
} catch (e) {
  console.error('\nТЕСТ УПАЛ:', e.message);
  process.exit(1);
}
