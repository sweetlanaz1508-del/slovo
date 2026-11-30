// Собирает тематическое планирование 1–11 классов (content/planning-src) в данные Учебной базы (content/curriculum/grade-NN.json).
// Ничего не добавляет от себя: названия тем, «Знать» и «Уметь» берутся дословно из документов преподавателя.
// Часы, даты и поурочная привязка не переносятся: платформа репетиторская, темп определяет преподаватель.
import fs from 'node:fs';
const src = 'content/planning-src', out = 'content/curriculum';
fs.mkdirSync(out, { recursive: true });
const NORM = {
  noo: { title: 'ФРП НОО «Русский язык. 1–4 классы», официальная редакция 2025', url: 'https://edsoo.ru/wp-content/uploads/2025/07/2025_noo_frp_russkij-yazyk_1-4.pdf' },
  ooo: { title: 'ФРП ООО «Русский язык. 5–9 классы», 2025', url: 'https://edsoo.ru/wp-content/uploads/2025/07/2025_ooo_frp_russkij-yazyk_5-9.pdf' },
  soo: { title: 'ФРП СОО «Русский язык» (10–11 классы), актуальная редакция', url: '' },
};
const clean = (s) => s.replace(/\s+/g, ' ').trim();
const report = [];
for (let g = 1; g <= 11; g++) {
  const nn = String(g).padStart(2, '0');
  const file = ['md', 'txt'].map((e) => `${src}/grade-${nn}.${e}`).find((f) => fs.existsSync(f));
  const text = fs.readFileSync(file, 'utf8');
  const topics = []; const sources = []; let boundary = '';
  if (file.endsWith('.md')) {
    const lines = text.split('\n'); let inSrc = false;
    for (const line of lines) {
      if (/^#{2,3} (?:Источники для наполнения|Источник и дальнейшее наполнение)/.test(line)) { inSrc = true; continue; }
      if (/^#{1,3} /.test(line)) inSrc = false;
      if (inSrc && /^(- |\*\*)/.test(line)) sources.push(clean(line.replace(/^- /, '')));
      let m = line.match(/^\*\*(\d+)\. (.+?)\.?\*\* ?\*\*Знать:\*\* (.*?) \*\*Уметь:\*\* (.*)$/);
      if (m) { if (!topics.some((t) => t.n === +m[1])) topics.push({ n: +m[1], title: clean(m[2]), know: clean(m[3]), can: clean(m[4]) }); continue; }
      m = line.match(/^\*\*(\d+)\. (.+?)\.?\*\* ?\*\*Знать:\*\* (.*)$/);
      if (m && !topics.some((t) => t.n === +m[1])) { topics.push({ n: +m[1], title: clean(m[2]), know: clean(m[3]), can: '' }); continue; }
      m = line.match(/^\*\*Сквозные навыки по курсу:\*\* (.*)$/);
      if (m) boundary = boundary || '';
      m = line.match(/^\*\*Граница \d+ класса:\*\* (.*)$/);
      if (m && !boundary) boundary = clean(m[1]);
    }
    const gb = text.match(/^## Границы программы[^\n]*\n(.+)$/m);
    if (gb && !boundary) boundary = clean(gb[1]);
  } else {
    let cur = null; let mode = '';
    for (const raw of text.split('\n')) {
      const line = raw.trim();
      const m = line.match(/^Тема (\d+)\. (.+)$/);
      if (m) { cur = { n: +m[1], title: clean(m[2]), content: [], results: [] }; topics.push(cur); mode = ''; continue; }
      if (!cur) continue;
      if (/^Содержание:/.test(line)) { mode = 'content'; continue; }
      if (/^Ожидаемые результаты:/.test(line)) { mode = 'results'; continue; }
      if (/^\d+\. /.test(line) && mode === 'content') cur.content.push(clean(line.replace(/^\d+\.\s*/, '')));
      else if (/^- /.test(line) && mode === 'results') cur.results.push(clean(line.replace(/^- /, '').replace(/;$/, '')));
      else if (/^(Источник|Нормативн|Статус|\d+\. [А-Я])/.test(line) && !/^\d+\. /.test(line)) mode = '';
    }
    topics.forEach((t) => { t.knowList = t.content; t.canList = t.results; t.know = ''; t.can = ''; delete t.content; delete t.results; });
  }
  const norm = g <= 4 ? NORM.noo : g <= 9 ? NORM.ooo : NORM.soo;
  const o = { grade: g, title: `Русский язык, ${g} класс`, normative: norm, sourceFile: file.split('/').pop(), boundary, sources, topics };
  fs.writeFileSync(`${out}/grade-${nn}.json`, JSON.stringify(o, null, 1) + '\n');
  report.push(`${g}: тем ${topics.length}, источников ${sources.length}${boundary ? ', граница класса' : ''}`);
}
console.log(report.join('\n'));

// Общий список источников SLOVO (список преподавателя): группы по классам + справочники и нормативная база.
{
  const lines = fs.readFileSync(`${src}/sources.txt`, 'utf8').split('\n').map((l) => l.trim()).filter(Boolean);
  const groups = []; let cur = null;
  const RANGE = { '1. Начальная школа': [1, 4], '2. Средняя школа': [5, 9], '3. Старшая школа': [10, 11], '4. Справочники и углублённое изучение': [1, 11], '5. Нормативная и экзаменационная база': [1, 11], '6. Словари и научные справочники': [1, 11], '7. Электронные образовательные ресурсы': [1, 11] };
  for (const l of lines.slice(1)) {
    const h = Object.keys(RANGE).find((k) => l.startsWith(k));
    if (h) { cur = { title: l, from: RANGE[h][0], to: RANGE[h][1], items: [] }; groups.push(cur); continue; }
    if (cur && l !== 'Дополнительные источники:') cur.items.push(l.replace(/^\d+\.\s*/, ''));
  }
  fs.writeFileSync(`${out}/sources.json`, JSON.stringify({ groups }, null, 1) + '\n');
}

// Подробная карта 5 и 6 классов (единицы RU5-… / RU6-…): дословно из документов преподавателя.
for (const g of [5, 6]) {
  const nn = String(g).padStart(2, '0');
  const lines = fs.readFileSync(`${src}/grade-${nn}.md`, 'utf8').split('\n');
  const units = []; let block = ''; let cur = null; let mode = '';
  const stop = g === 5 ? /^# 4\. Карта зависимостей/ : /^## Логика движения/;
  for (const raw of lines) {
    const line = raw.trim();
    if (stop.test(line)) break;
    let m = line.match(/^## (Блок [A-Z]\.|[IVX]+\.) ?(.+)$/);
    if (m) { block = clean(m[2]); continue; }
    m = line.match(new RegExp(`^### (RU${g}-[A-Z0-9-]+)\\. (.+)$`));
    if (m) { cur = { code: m[1], block, title: clean(m[2]), content: [], results: [], prereq: '' }; units.push(cur); mode = ''; continue; }
    if (!cur) continue;
    if (/^(\*\*)?Содержание:(\*\*)?/.test(line)) { mode = 'c'; const t = line.replace(/^(\*\*)?Содержание:(\*\*)? ?/, ''); if (t) cur.content.push(clean(t)); continue; }
    if (/^(\*\*)?(Результаты|Результат освоения):(\*\*)?/.test(line)) { mode = 'r'; const t = line.replace(/^(\*\*)?(Результаты|Результат освоения):(\*\*)? ?/, ''); if (t) cur.results.push(clean(t)); continue; }
    if (/^Предпосылки:/.test(line)) { cur.prereq = clean(line.replace(/^Предпосылки:\s*/, '')); mode = ''; continue; }
    if (/^(\*\*)?[А-ЯA-Z][^:]{2,40}:(\*\*)?/.test(line) && !/^- /.test(line)) { mode = ''; continue; }
    if (/^- /.test(line)) { const t = clean(line.replace(/^- /, '').replace(/[;.]$/, '')); if (mode === 'c') cur.content.push(t); else if (mode === 'r') cur.results.push(t); }
  }
  const f = `${out}/grade-${nn}.json`; const d = JSON.parse(fs.readFileSync(f, 'utf8'));
  d.units = units; fs.writeFileSync(f, JSON.stringify(d, null, 1) + '\n');
  console.log(`${g}: подробных единиц ${units.length}, без содержания ${units.filter((u) => !u.content.length).length}, без результатов ${units.filter((u) => !u.results.length).length}`);
}
