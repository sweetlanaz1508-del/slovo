// Разовый смоук-тест живого сервера на 127.0.0.1:4173 (не входит в npm test).
const BASE = process.env.BASE || 'http://127.0.0.1:4173';

const call = async (path, { method = 'GET', body } = {}) => {
  const res = await fetch(BASE + path, {
    method,
    headers: body ? { 'content-type': 'application/json; charset=utf-8' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(`${method} ${path} → ${res.status} ${JSON.stringify(data)}`);
  return data;
};

const log = (label, value) => console.log(`${label}: ${value}`);

const student = await call('/api/students', {
  method: 'POST',
  body: { fullName: 'Смоук Тестов', grade: 9, goals: 'проверка связки' },
});
log('ученик', `${student.id} / ${student.fullName} / ${student.grade} класс`);

const lesson = await call('/api/lessons', {
  method: 'POST',
  body: {
    studentId: student.id,
    startsAt: new Date(Date.now() + 2 * 3600_000).toISOString(),
    topic: 'Обособленные члены',
    durationMin: 60,
  },
});
log('занятие', `${lesson.id} / ${lesson.studentName} / ${lesson.topic}`);

const diag = await call(`/api/students/${student.id}/diagnostics`, {
  method: 'POST',
  body: {
    title: 'Срез',
    sections: [
      { skill: 'Пунктуация', score: 35 },
      { skill: 'Орфография', score: 85 },
    ],
  },
});
log('диагностика', `итог ${diag.overall}% (ожидалось 60)`);

const material = await call('/api/materials', {
  method: 'POST',
  body: { title: 'Карточки по пунктуации', kind: 'exercise', gradeMin: 8, gradeMax: 9, tags: ['пунктуация'] },
});
log('материал', `${material.id} / теги ${material.tags.join(',')}`);

const route = await call(`/api/students/${student.id}/routes`, {
  method: 'POST',
  body: { title: 'Пунктуация к концу четверти', steps: [{ title: 'Шаг 1' }, { title: 'Шаг 2' }] },
});
log('маршрут', `шагов ${route.steps.length}, прогресс ${route.progress}%`);

const stepped = await call(`/api/steps/${route.steps[0].id}`, { method: 'PATCH', body: { status: 'done' } });
log('прогресс после шага', `${stepped.progress}%`);

const assistant = await call('/api/assistant', { method: 'POST', body: { message: 'кто отстаёт по пунктуации' } });
log('помощник', assistant.reply.split('\n').slice(0, 2).join(' | '));

const dash = await call('/api/dashboard');
log('обзор', `учеников ${dash.counts.students}, занятий сегодня ${dash.todayLessons.length}, слабых навыков ${dash.weakSkills.length}`);

const exported = await call('/api/export');
log('экспорт', `учеников ${exported.students.length}, занятий ${exported.lessons.length}, diagnostics ${exported.diagnostics.length}`);

const page = await fetch(BASE + '/');
const html = await page.text();
log('index', `${page.status}, ${html.length} байт, есть заголовок: ${html.includes('Слово')}`);

const js = await fetch(BASE + '/app.js');
const jsText = await js.text();
log('app.js', `${js.status}, ${jsText.length} байт`);

const css = await fetch(BASE + '/styles.css');
log('styles.css', `${css.status}, ${(await css.text()).length} байт`);

// Очистка тестовых данных
await call(`/api/students/${student.id}`, { method: 'DELETE' });
await call(`/api/materials/${material.id}`, { method: 'DELETE' });
log('очистка', 'тестовые записи удалены');
