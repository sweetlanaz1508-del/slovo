// Проверка готовности к запуску. Запуск: node scripts/launch-check.mjs
// Печатает простым языком, что мешает запуску («Нужно»), что желательно («Лучше») и что в порядке.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => { try { return fs.readFileSync(path.join(root, f), 'utf8'); } catch { return ''; } };
const need = []; const better = []; const ok = [];
const env = process.env;

if (!env.SLOVO_ACCESS_CODE || env.SLOVO_ACCESS_CODE.length < 8) need.push('Задай свой код доступа в SLOVO_ACCESS_CODE (не короче 8 символов): без него вход репетитора слабо защищён.'); else ok.push('Код доступа задан.');
if (!env.SLOVO_SITE_URL) need.push('Укажи адрес сайта в SLOVO_SITE_URL (нужен для ссылок и поиска).'); else ok.push('Адрес сайта задан.');
if (env.SLOVO_FAMILY_OPEN === '1') ok.push('Регистрация родителей открыта.'); else better.push('Регистрация родителей закрыта (SLOVO_FAMILY_OPEN не равно 1). Открывай только когда готовы оферта и политика.');

const site = read('public/site-config.js');
for (const [key, what] of [['contactUrl', 'ссылка для связи (Telegram или почта)'], ['price', 'цена на сайте'], ['orderUrl', 'ссылка, где родитель заказывает диагностику']]) {
  const m = site.match(new RegExp(`${key}:\\s*'([^']*)'`));
  if (!m || !m[1].trim()) need.push(`В public/site-config.js пусто: ${what}.`); else ok.push(`Заполнено: ${what}.`);
}
for (const f of ['docs/OFFER_DRAFT.md', 'docs/PRIVACY_DRAFT.md']) {
  const t = read(f);
  if (/_{3,}|\[(ФИО|ИНН|почта|адрес)[^\]]*\]|ЧЕРНОВИК/i.test(t)) need.push(`${f}: черновик, в нём есть пустые места (ФИО, ИНН, почта) или пометка «черновик». Заполни и покажи юристу.`); else ok.push(`${f}: готов.`);
}
if (!env.SLOVO_LLM_URL || !env.SLOVO_LLM_KEY) better.push('Нейросеть не подключена: учитель работает по сценариям (это допустимо для пилота). Ключ задаётся на сервере: SLOVO_LLM_URL, SLOVO_LLM_KEY, SLOVO_LLM_MODEL.'); else ok.push('Нейросеть подключена.');

let rules = 0; let quotes = 0; let items = 0; let withSrc = 0;
for (let g = 1; g <= 11; g += 1) {
  let d; try { d = JSON.parse(read(`content/materials/grade-${String(g).padStart(2, '0')}.json`)); } catch { continue; }
  for (const t of d.topics || []) {
    for (const r of t.rules || []) { rules += 1; if (r.verbatim === true && r.sourceType !== 'slovo-original') quotes += 1; }
    for (const e of t.exercises || []) items += (e.items || []).length;
  }
}
if (rules) {
  const pct = Math.round((quotes / rules) * 100);
  if (pct < 50) better.push(`Правила: цитатами из учебников только ${quotes} из ${rules} (${pct}%), остальные авторские формулировки SLOVO. Платформа показывает это ребёнку честной пометкой.`); else ok.push(`Правила-цитаты: ${quotes} из ${rules}.`);
}
void items; void withSrc;
if (!/^data\/?$/m.test(read('.gitignore'))) need.push('Папка data (база с детьми) должна быть в .gitignore.'); else ok.push('Данные детей не попадают в GitHub.');

const line = (arr, title) => { if (arr.length) { console.log(`\n${title}`); arr.forEach((x) => console.log(`  • ${x}`)); } };
line(need, `НУЖНО ДО ЗАПУСКА (${need.length}):`);
line(better, `ЛУЧШЕ СДЕЛАТЬ (${better.length}):`);
line(ok, 'В ПОРЯДКЕ:');
console.log(need.length ? `\nИтог: пока не готово, осталось пунктов «Нужно»: ${need.length}.` : '\nИтог: можно запускать пилот.');
process.exit(need.length ? 1 : 0);
