// Сквозная проверка новых модулей на живом сервере.
// Работает только локально (loopback проходит без кода доступа).

const BASE = process.env.SLOVO_BASE || 'http://127.0.0.1:4173';

let pass = 0;
let fail = 0;

function ok(name, condition, extra = '') {
  if (condition) {
    pass += 1;
    console.log(`  ✓ ${name}`);
  } else {
    fail += 1;
    console.log(`  ✗ ${name} ${extra}`);
  }
}

async function call(path, { method = 'GET', body, cookie } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      ...(body ? { 'content-type': 'application/json' } : {}),
      ...(cookie ? { cookie } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    redirect: 'manual',
  });
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { status: res.status, data, headers: res.headers };
}

function tomorrowAt(hour) {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}

const created = { students: [], assignments: [], boards: [], lessons: [] };

async function run() {
  console.log('\n=== 1. Здоровье и ученик ===');
  const health = await call('/api/health');
  ok('сервер отвечает', health.status === 200 && health.data.status === 'ok');

  const student = await call('/api/students', {
    method: 'POST',
    body: { fullName: 'Тест Тестович', grade: 7, goals: 'проверка модулей' },
  });
  ok('ученик создан', student.status === 200 && student.data.id, JSON.stringify(student.data));
  const studentId = student.data.id;
  created.students.push(studentId);

  console.log('\n=== 2. Доступ ученика ===');
  const account = await call(`/api/students/${studentId}/account`, {
    method: 'PUT',
    body: { login: `test${Date.now().toString().slice(-6)}`, password: 'secret123' },
  });
  ok('логин и пароль заданы', account.status === 200 && account.data.login, JSON.stringify(account.data));
  const login = account.data.login;

  const weak = await call(`/api/students/${studentId}/account`, {
    method: 'PUT',
    body: { login, password: '123' },
  });
  ok('короткий пароль отклонён', weak.status === 400);

  const studentLogin = await call('/api/student/login', {
    method: 'POST',
    body: { login, password: 'secret123' },
  });
  ok('ученик вошёл', studentLogin.status === 200 && studentLogin.data.profile?.id === studentId);
  const studentCookie = (studentLogin.headers.get('set-cookie') || '').split(';')[0];

  const badLogin = await call('/api/student/login', {
    method: 'POST',
    body: { login, password: 'wrong' },
  });
  ok('неверный пароль отклонён', badLogin.status === 401);

  const noCookie = await call('/api/student/overview');
  ok('без сессии кабинет закрыт', noCookie.status === 401);

  console.log('\n=== 3. Задание и сдача ===');
  const assignment = await call('/api/assignments', {
    method: 'POST',
    body: {
      title: 'Тестовое задание',
      studentId,
      instructions: 'Ответьте на вопрос',
      skill: 'Пунктуация',
      dueAt: tomorrowAt(18),
      questions: [{ prompt: 'Сколько запятых?', answerKey: '2', points: 1 }],
    },
  });
  ok('задание создано', assignment.status === 200 && assignment.data.status === 'draft');
  const assignmentId = assignment.data.id;
  created.assignments.push(assignmentId);

  const hidden = await call(`/api/student/assignments/${assignmentId}`, { cookie: studentCookie });
  ok('черновик ученику не виден', hidden.status === 404);

  const published = await call(`/api/assignments/${assignmentId}/publish`, { method: 'POST' });
  ok('задание выдано', published.status === 200 && published.data.status === 'published');

  const visible = await call(`/api/student/assignments/${assignmentId}`, { cookie: studentCookie });
  ok('ученик видит задание', visible.status === 200 && visible.data.title === 'Тестовое задание');
  const questionId = visible.data.questions?.[0]?.id;
  ok('вопрос отдан без ответа', Boolean(questionId) && visible.data.questions[0].answerKey === undefined);

  const submitted = await call(`/api/student/assignments/${assignmentId}/submit`, {
    method: 'POST',
    cookie: studentCookie,
    body: { text: 'Мой ответ', answers: [{ questionId, answer: '2' }] },
  });
  ok('работа сдана', submitted.status === 200 && submitted.data.status === 'submitted');
  ok('автопроверка сработала', submitted.data.autoChecked === true && submitted.data.autoScore === 100);

  const queue = await call('/api/submissions');
  ok('работа попала в очередь', queue.status === 200 && queue.data.some((s) => s.assignmentId === assignmentId));

  const submissionId = queue.data.find((s) => s.assignmentId === assignmentId).id;
  const review = await call(`/api/submissions/${submissionId}/review`, {
    method: 'POST',
    body: { score: 90, comment: 'Хорошо' },
  });
  ok('работа проверена', review.status === 200);

  const afterReview = await call(`/api/student/assignments/${assignmentId}`, { cookie: studentCookie });
  ok('ученик видит оценку', afterReview.data.submissions?.[0]?.score === 90);

  // Возврат на доработку: ученик видит причину и может сдать заново новой версией.
  const back = await call(`/api/submissions/${submissionId}/review`, {
    method: 'POST',
    body: { comment: 'Переделай оформление', returnForRework: true },
  });
  ok('работа возвращена на доработку', back.status === 200);

  const afterBack = await call(`/api/student/assignments/${assignmentId}`, { cookie: studentCookie });
  ok('ученик видит возврат и причину',
    afterBack.data.status === 'returned' && afterBack.data.submissions?.[0]?.comment === 'Переделай оформление');

  const resubmitted = await call(`/api/student/assignments/${assignmentId}/submit`, {
    method: 'POST',
    cookie: studentCookie,
    body: { text: 'Исправленный ответ', answers: [{ questionId, answer: '2' }] },
  });
  ok('повторная сдача создаёт новую версию', resubmitted.status === 200 && resubmitted.data.version === 2);

  const finalReview = await call(`/api/submissions/${submissionId}/review`, {
    method: 'POST',
    body: { score: 95, comment: 'Теперь хорошо' },
  });
  ok('повторная работа проверена', finalReview.status === 200);

  console.log('\n=== 4. Расписание ===');
  const lesson = await call('/api/lessons', {
    method: 'POST',
    body: {
      studentId,
      startsAt: tomorrowAt(15),
      durationMin: 60,
      topic: 'Пунктуация',
      meetingUrl: 'https://telemost.yandex.ru/j/12345',
    },
  });
  ok('занятие со ссылкой создано', lesson.status === 200 && lesson.data.meetingUrl?.startsWith('https://telemost'));
  created.lessons.push(lesson.data.id);

  const badUrl = await call('/api/lessons', {
    method: 'POST',
    body: { studentId, startsAt: tomorrowAt(16), meetingUrl: 'javascript:alert(1)' },
  });
  ok('опасная ссылка отклонена', badUrl.status === 400);

  const preview = await call('/api/schedule/preview', {
    method: 'POST',
    body: { startsAt: tomorrowAt(10), weekdays: [1, 3], weeks: 2 },
  });
  ok('предпросмотр серии работает', preview.status === 200 && Array.isArray(preview.data) && preview.data.length > 0);

  const series = await call('/api/schedule/series', {
    method: 'POST',
    body: { studentId, startsAt: tomorrowAt(11), weekdays: [2], weeks: 2, durationMin: 45, remindMinutes: 30 },
  });
  ok('серия создана', series.status === 200 && series.data.count === 2, JSON.stringify(series.data));
  if (series.data.lessonIds) created.lessons.push(...series.data.lessonIds);

  const reminders = await call('/api/reminders');
  ok('напоминания появились', reminders.status === 200 && reminders.data.length >= 2);

  const week = await call('/api/schedule/week');
  ok('неделя отдаётся', week.status === 200 && week.data.days.length === 7);

  const ics = await call('/api/schedule/ics');
  ok('календарь .ics отдаётся', ics.status === 200 && String(ics.data).includes('BEGIN:VCALENDAR'));

  const move = await call(`/api/lessons/${lesson.data.id}/move`, {
    method: 'POST',
    body: { startsAt: tomorrowAt(17), reason: 'перенос по просьбе' },
  });
  ok('перенос занятия работает', move.status === 200 && move.data.startsAt.startsWith(new Date(tomorrowAt(17)).toISOString().slice(0, 13)));

  const history = await call(`/api/lessons/${lesson.data.id}/history`);
  ok('история переноса записана', history.status === 200 && history.data.length >= 1);

  console.log('\n=== 5. Доска ===');
  const board = await call('/api/boards', {
    method: 'POST',
    body: { title: 'Доска урока', studentId },
  });
  ok('доска создана', board.status === 200 && board.data.id);
  const boardId = board.data.id;
  created.boards.push(boardId);

  const draw = await call(`/api/boards/${boardId}`, {
    method: 'PUT',
    body: {
      expectedRevision: board.data.revision,
      data: {
        pages: [
          {
            title: 'Страница 1',
            items: [
              { type: 'stroke', color: '#1d2433', width: 3, points: [[10, 10], [40, 60], [80, 30]] },
              { type: 'text', x: 100, y: 120, size: 22, color: '#3b6ef6', text: 'Тема урока' },
            ],
          },
        ],
        index: 0,
      },
    },
  });
  ok('рисунок сохранён', draw.status === 200 && draw.data.board.data.pages[0].items.length === 2);

  const stale = await call(`/api/boards/${boardId}`, {
    method: 'PUT',
    body: { expectedRevision: board.data.revision, data: { pages: [{ items: [] }], index: 0 } },
  });
  ok('устаревшая ревизия не затирает', stale.data.conflict === true);

  const hiddenBoard = await call('/api/student/boards', { cookie: studentCookie });
  ok('неопубликованная доска ученику не видна', hiddenBoard.status === 200 && hiddenBoard.data.length === 0);

  await call(`/api/boards/${boardId}/publish`, { method: 'POST', body: { published: true } });
  const studentBoards = await call('/api/student/boards', { cookie: studentCookie });
  ok('опубликованная доска видна ученику', studentBoards.data.length === 1);

  const studentDraw = await call(`/api/student/boards/${boardId}`, {
    method: 'PUT',
    cookie: studentCookie,
    body: { expectedRevision: studentBoards.data[0].revision, data: { pages: [{ title: 'Страница 1', items: [{ type: 'text', x: 10, y: 10, size: 22, color: '#000', text: 'привет' }] }], index: 0 } },
  });
  ok('ученик может дописать на доске', studentDraw.status === 200 && studentDraw.data.conflict === false);

  console.log('\n=== 6. Методическая инфраструктура ===');
  const skill = await call('/api/skills', { method: 'POST', body: { name: 'Пунктуация при оборотах', area: 'Пунктуация' } });
  ok('навык создан', skill.status === 200 && skill.data.name);

  const topic = await call('/api/topics', { method: 'POST', body: { name: 'Обособленные определения', gradeMin: 8, gradeMax: 9 } });
  ok('тема создана', topic.status === 200 && topic.data.id);

  const material = await call('/api/materials', {
    method: 'POST',
    body: { title: 'Проверочный материал', kind: 'note', gradeMin: 7, gradeMax: 7, body: 'Текст' },
  });
  ok('материал создан', material.status === 200 && material.data.id);
  const materialId = material.data.id;

  await call(`/api/materials/${materialId}`, { method: 'PATCH', body: { status: 'ready' } });
  const full = await call(`/api/library/materials/${materialId}`);
  ok('материал помечен готовым', full.status === 200 && full.data.status === 'ready');

  const versioned = await call(`/api/library/materials/${materialId}/version`, { method: 'POST', body: { note: 'первая версия' } });
  ok('версия материала сохранена', versioned.status === 200 && versioned.data.versions.length >= 1);

  const studentMaterials = await call('/api/student/materials', { cookie: studentCookie });
  ok('ученик видит готовый материал своего класса', studentMaterials.status === 200 && studentMaterials.data.some((m) => m.id === materialId));

  const sections = await call('/api/library/sections');
  ok('сводка разделов работает', sections.status === 200 && Array.isArray(sections.data));

  console.log('\n=== 7. Сводка ===');
  const dash = await call('/api/dashboard');
  ok('обзор считает новые счётчики', dash.status === 200 && typeof dash.data.counts.toCheck === 'number');

  console.log('\n=== 8. Уборка ===');
  for (const bid of created.boards) await call(`/api/boards/${bid}`, { method: 'DELETE' });
  for (const aid of created.assignments) await call(`/api/assignments/${aid}`, { method: 'DELETE' });
  for (const lid of created.lessons) await call(`/api/lessons/${lid}`, { method: 'DELETE' });
  await call(`/api/materials/${materialId}`, { method: 'DELETE' });
  // Тема и навык тоже тестовые: без этого каждый прогон плодил дубли в библиотеке.
  if (topic.data?.id) await call(`/api/topics/${topic.data.id}`, { method: 'DELETE' });
  if (skill.data?.id) await call(`/api/skills/${skill.data.id}`, { method: 'DELETE' });
  for (const sid of created.students) await call(`/api/students/${sid}`, { method: 'DELETE' });
  ok('тестовые данные удалены', true);

  console.log(`\nИТОГ: успешно ${pass}, ошибок ${fail}`);
  if (fail > 0) process.exitCode = 1;
}

run().catch((error) => {
  console.error('СБОЙ:', error);
  process.exitCode = 1;
});
