// Проверка файлов правил и упражнений: структура, число ответов = числу заданий, номера тем существуют.
import { readFileSync, readdirSync } from 'node:fs';
let bad = 0, rules = 0, ex = 0;
for (const f of readdirSync('content/materials').filter((x) => /^grade-\d+\.json$/.test(x))) {
  const m = JSON.parse(readFileSync(`content/materials/${f}`, 'utf-8'));
  const plan = JSON.parse(readFileSync(`content/curriculum/${f}`, 'utf-8'));
  const ns = new Set(plan.topics.map((t) => t.n));
  const err = (s) => { bad++; console.log(`${f}: ${s}`); };
  for (const t of m.topics) {
    if (!ns.has(t.n)) err(`нет темы ${t.n}`);
    for (const r of t.rules || []) { rules++; if (!r.title || !r.text || !r.src || typeof r.verbatim !== 'boolean') err(`правило без поля, тема ${t.n}: ${r.title}`); }
    for (const e of t.exercises || []) { ex++; if (!e.kind || !e.instr || !e.src || !Array.isArray(e.items) || !Array.isArray(e.answers) || e.items.length !== e.answers.length || !e.items.length || typeof e.verbatim !== 'boolean') err(`упражнение, тема ${t.n}: ${e.kind} (${e.items?.length}/${e.answers?.length})`); }
  }
  console.log(`${f}: тем ${m.topics.length}`);
}
console.log(`правил ${rules}, упражнений ${ex}, ошибок ${bad}`);
process.exit(bad ? 1 : 0);
