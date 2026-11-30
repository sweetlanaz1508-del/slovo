// Сверка серверных маршрутов с тем, что реально вызывает клиент.
import { readFileSync } from 'node:fs';

const READ = (p) => readFileSync(p, 'utf8');
const srv = READ('src/server.js');
const eps = [...srv.matchAll(/api\.(get|post|put|delete)\('([^']+)'/g)].map((m) => ({
  m: m[1].toUpperCase(),
  p: m[2],
}));

const ui = ['app.js', 'views-assignments.js', 'views-schedule.js', 'views-boards.js', 'views-backups.js', 'student.js']
  .map((f) => READ(`public/${f}`))
  .join('\n');

// Маршрут считаем подключённым, если в клиенте встречается его путь
// (для /api/students/:id/account ищем «/api/students/» + «/account» рядом).
const miss = [];
for (const e of eps) {
  const parts = e.p.split('/').filter(Boolean);
  const staticParts = parts.filter((x) => !x.startsWith(':'));
  const used = ui.includes(e.p) || staticParts.every((s) => ui.includes(s));
  if (!used) miss.push(e);
}

console.log(`маршрутов: ${eps.length} | нет явного вызова в клиенте: ${miss.length}`);
for (const m of miss) console.log(' ', m.m, m.p);
