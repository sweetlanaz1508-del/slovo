// Анализ заданий по реальным прохождениям: трудность, различающая способность, надёжность, пропуски, время.
// Запуск:  node scripts/analyze.mjs [путь-к-diag.db]   → печатает отчёт и пишет data/analysis.md
// Честность выводов: при малой выборке показываем только описательные числа, а не «показатели качества».
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const dbFile = process.argv[2] || path.join(ROOT, 'data', 'diag.db');
const bank = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'ru-4-5.json'), 'utf8'));
const db = new DatabaseSync(dbFile, { readOnly: true });

const N_MIN_RELIABILITY = 30, N_MIN_DISCR = 20;
const orders = db.prepare(`SELECT id FROM orders WHERE status IN ('reviewed','report_ready')`).all().map(o => o.id);
const rev = db.prepare('SELECT * FROM reviews').all(), ans = db.prepare('SELECT * FROM answers').all();
const R = new Map(rev.map(r => [r.order_id + '|' + r.item_id, r])), A = new Map(ans.map(a => [a.order_id + '|' + a.item_id, a]));

const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
const variance = a => { const m = mean(a); return a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1); };
const corr = (x, y) => { const mx = mean(x), my = mean(y); let n = 0, dx = 0, dy = 0; x.forEach((v, i) => { n += (v - mx) * (y[i] - my); dx += (v - mx) ** 2; dy += (y[i] - my) ** 2; }); return dx && dy ? n / Math.sqrt(dx * dy) : NaN; };
const f2 = x => Number.isFinite(x) ? x.toFixed(2) : '—';

// доля баллов по заданию у каждого ребёнка; «?» (не изучали) исключаем из знаменателя
const frac = (oid, it) => { const r = R.get(oid + '|' + it.id); return r && r.help_code !== '?' && r.max ? r.score / r.max : null; };
const out = [];
out.push(`# Анализ заданий — ${bank.code} v${bank.version}\n`);
out.push(`Завершённых и проверенных прохождений: **${orders.length}**. База: ${path.basename(dbFile)}.\n`);
if (orders.length < N_MIN_DISCR) out.push(`> Выборка мала (меньше ${N_MIN_DISCR}). Ниже только описательные числа. Различающая способность и надёжность не считаются: они были бы случайными. Это пилот, а не доказательство качества.\n`);

out.push('## 1. Задания\n\n| Задание | n | Доля баллов (трудность) | Пропуск «не проходили» | Различающая способность* | Время, с (медиана) | Флаги |\n|---|---|---|---|---|---|---|');
const flags = [];
for (const area of bank.spec) {
  const items = bank.items.filter(i => i.area === area.area);
  // «остаточный» балл по области без самого задания
  for (const it of items) {
    const xs = [], rest = [], times = []; let skips = 0, asked = 0;
    for (const oid of orders) {
      const a = A.get(oid + '|' + it.id); if (a) { asked++; if (JSON.parse(a.answer_json).skip) skips++; if (a.time_sec) times.push(a.time_sec); }
      const f = frac(oid, it); if (f == null) continue;
      const others = items.filter(o => o.id !== it.id).map(o => frac(oid, o)).filter(v => v != null);
      if (others.length < 2) continue;
      xs.push(f); rest.push(mean(others));
    }
    const nn = xs.length, p = nn ? mean(xs) : NaN;
    const d = nn >= N_MIN_DISCR ? corr(xs, rest) : NaN;
    times.sort((a, b) => a - b);
    const fl = [];
    if (nn >= N_MIN_DISCR) { if (p > 0.95) fl.push('слишком лёгкое'); if (p < 0.2) fl.push('слишком трудное'); if (d < 0.15) fl.push('слабо различает'); if (d < 0) fl.push('отрицательная связь: проверить ключ'); }
    if (asked && skips / asked > 0.2) fl.push('часто «не проходили»: проверить изучаемость');
    if (fl.length) flags.push(`${it.id}: ${fl.join(', ')}`);
    out.push(`| ${it.id} | ${nn} | ${f2(p)} | ${asked ? Math.round(100 * skips / asked) + ' %' : '—'} | ${f2(d)} | ${times.length ? times[Math.floor(times.length / 2)] : '—'} | ${fl.join('; ')} |`);
  }
}
out.push('\n\\* корреляция задания с суммой остальных заданий той же области; осмысленна от ' + N_MIN_DISCR + ' прохождений.\n');

out.push('## 2. Внутренняя согласованность по областям (альфа Кронбаха; для заданий 0/1 это KR-20)\n');
out.push(`Считается от ${N_MIN_RELIABILITY} прохождений. Надёжность не равна валидности и не доказывает, что измеряется заявленный навык.\n`);
out.push('| Область | Заданий | n полных | Альфа |\n|---|---|---|---|');
for (const area of bank.spec) {
  const items = bank.items.filter(i => i.area === area.area);
  const rows = orders.map(oid => items.map(i => frac(oid, i))).filter(r => r.every(v => v != null));
  let alpha = NaN;
  if (rows.length >= N_MIN_RELIABILITY && items.length > 1) {
    const k = items.length, iv = items.map((_, j) => variance(rows.map(r => r[j]))).reduce((s, x) => s + x, 0), tv = variance(rows.map(r => r.reduce((s, x) => s + x, 0)));
    alpha = tv ? (k / (k - 1)) * (1 - iv / tv) : NaN;
  }
  out.push(`| ${area.name} | ${items.length} | ${rows.length} | ${rows.length >= N_MIN_RELIABILITY ? f2(alpha) : 'не считается (n<' + N_MIN_RELIABILITY + ')'} |`);
}

out.push('\n## 3. Варианты ответа (выбор): как часто выбирают каждый\n');
for (const it of bank.items.filter(i => i.format === 'choice')) {
  const cnt = {}; let n = 0;
  for (const oid of orders) { const a = A.get(oid + '|' + it.id); if (!a) continue; const v = JSON.parse(a.answer_json); if (v.skip) continue; cnt[v.v] = (cnt[v.v] || 0) + 1; n++; }
  out.push(`- ${it.id}: ` + it.options.map(o => `${o.id}${o.id === it.key ? '✓' : ''} ${n ? Math.round(100 * (cnt[o.id] || 0) / n) : 0}%`).join(', ') + (n ? ` (n=${n})` : ' (нет данных)'));
}
out.push('\nДистрактор, который не выбирает никто, не работает; дистрактор, популярнее верного ответа, требует проверки формулировки и ключа.\n');

out.push('## 4. Задания, требующие решения эксперта\n');
out.push(flags.length ? flags.map(f => '- ' + f).join('\n') : (orders.length < N_MIN_DISCR ? '- Данных пока недостаточно.' : '- Флагов нет.'));
const text = out.join('\n') + '\n';
fs.mkdirSync(path.join(ROOT, 'data'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'data', 'analysis.md'), text);
console.log(text);
