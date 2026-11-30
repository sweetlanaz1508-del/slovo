// Удаление тестовых записей, созданных при проверке интерфейса.
const BASE = process.env.BASE || 'http://127.0.0.1:4173';

const get = async (p) => (await fetch(BASE + p)).json();
const del = async (p) => {
  const res = await fetch(BASE + p, { method: 'DELETE' });
  return res.ok;
};

const students = await get('/api/students');
let removedStudents = 0;
for (const s of students) {
  if (/Проверка|Смоук|Тестов/i.test(s.fullName)) {
    if (await del(`/api/students/${s.id}`)) removedStudents += 1;
  }
}

const lessons = await get('/api/lessons');
let removedLessons = 0;
for (const l of lessons) {
  if (!l.studentId || /Проверка|Смоук|Тестов/i.test(l.topic || '')) {
    if (await del(`/api/lessons/${l.id}`)) removedLessons += 1;
  }
}

const dash = await get('/api/dashboard');
console.log(`удалено учеников: ${removedStudents}, занятий: ${removedLessons}`);
console.log(
  `осталось: учеников ${dash.counts.students}, занятий ${dash.counts.totalLessons}, материалов ${dash.counts.materials}, маршрутов ${dash.counts.activeRoutes}`,
);
