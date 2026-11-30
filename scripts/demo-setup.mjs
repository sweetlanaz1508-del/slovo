// Готовит демонстрационные данные для проверки интерфейса.
// Реальные данные не используются — только вымышленные имена.

const BASE = process.env.SLOVO_BASE || 'http://127.0.0.1:4173';
const ACCESS = process.env.SLOVO_ACCESS_CODE || '2468';

let cookies = '';

async function api(path, { method = 'GET', body, cookie } = {}) {
  const headers = {};
  if (body) headers['content-type'] = 'application/json';
  if (cookie ?? cookies) headers.cookie = cookie ?? cookies;
  const res = await fetch(BASE + path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
    redirect: 'manual',
  });
  const setCookie = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
  if (setCookie.length) cookies = setCookie.map((c) => c.split(';')[0]).join('; ');
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch { data = { raw: text }; }
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${text.slice(0, 200)}`);
  return data;
}

const out = {};

// 1. Вход преподавателя по коду доступа
await api('/api/login', { method: 'POST', body: { code: ACCESS } });
out.teacherSession = !!cookies;

// 2. Ученица
const existing = await api('/api/students');
for (const s of existing) {
  if (s.fullName === 'Аня Соколова' || s.fullName === 'Тест Ученик') {
    await api(`/api/students/${s.id}`, { method: 'DELETE' });
    out.cleaned = (out.cleaned ?? 0) + 1;
  }
}
const student = await api('/api/students', {
  method: 'POST',
  body: { fullName: 'Аня Соколова', grade: 7, status: 'active', notes: 'демонстрационные данные' },
});
out.studentId = student.id;

// 3. Логин и пароль ученика
await api(`/api/students/${student.id}/account`, {
  method: 'PUT',
  body: { login: 'anya.sokolova', password: 'Слово-2026' },
});
out.account = 'anya.sokolova';

// 4. Задание
const assignment = await api('/api/assignments', {
  method: 'POST',
  body: {
    title: 'Расставить знаки препинания',
    grade: 7,
    studentId: student.id,
    instructions: 'Перепишите предложения, расставьте недостающие знаки.',
    dueAt: new Date(Date.now() + 3 * 86400000).toISOString(),
    questions: [
      {
        prompt: 'Он вошёл в комнату и все замолчали.',
        kind: 'short',
        answerKey: 'Он вошёл в комнату, и все замолчали.',
        points: 1,
      },
      {
        prompt: 'Что такое обособленное определение?',
        kind: 'text',
        points: 1,
      },
    ],
  },
});
out.assignmentId = assignment.id;
await api(`/api/assignments/${assignment.id}/publish`, { method: 'POST', body: {} });
out.published = true;

// 5. Занятие со ссылкой
const lesson = await api('/api/lessons', {
  method: 'POST',
  body: {
    title: 'Пунктуация: сложносочинённое',
    grade: 7,
    studentId: student.id,
    startsAt: new Date(Date.now() + 86400000).toISOString(),
    durationMin: 60,
    format: 'online',
    meetingUrl: 'https://telemost.yandex.ru/j/12345678901234',
  },
});
out.lessonId = lesson.id;

// 6. Доска
const board = await api('/api/boards', {
  method: 'POST',
  body: { title: 'Разбор предложения', studentId: student.id, lessonId: lesson.id },
});
out.boardId = board.id;
await api(`/api/boards/${board.id}`, {
  method: 'PUT',
  body: {
    expectedRevision: 1,
    data: {
      version: 1,
      pages: [{ id: 'p1', objects: [] }],
      activePageId: 'p1',
    },
  },
});
await api(`/api/boards/${board.id}/publish`, { method: 'POST', body: { published: true } });
out.boardPublished = true;

// 7. Материал библиотеки
const material = await api('/api/materials', {
  method: 'POST',
  body: {
    title: 'Сложносочинённое предложение: памятка',
    kind: 'note',
    grades: [7],
    section: 'Синтаксис',
    topic: 'Сложносочинённое предложение',
    content: 'Памятка для разбора ССП: грамматические основы, союзы, знаки.',
    status: 'ready',
  },
});
out.materialId = material.id;

console.log(JSON.stringify(out, null, 2));
