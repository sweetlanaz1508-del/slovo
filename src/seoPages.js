// Публичные страницы для поиска и нейросетей: «Родителям» и по странице на каждый класс.
// Тексты — только то, что есть на самом деле: списки тем и число правил и упражнений берутся из учебной базы.
// Выдуманных отзывов, цен, результатов и цитат из учебников здесь нет.
import { readFileSync } from 'node:fs';
import { planDoc } from './base.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SITE = 'Слово';
const WHO = { 1: 'начальной школы', 2: 'начальной школы', 3: 'начальной школы', 4: 'начальной школы' };

export const GRADE_PATHS = Array.from({ length: 11 }, (_, i) => `/russkiy-yazyk/${i + 1}-klass`);
export const EXAM_PATHS = ['/oge-russkiy-yazyk', '/ege-russkiy-yazyk'];
export const SEO_PATHS = ['/roditelyam', ...EXAM_PATHS, ...GRADE_PATHS];

function gradeFacts(grade) {
  const doc = planDoc(grade);
  if (!doc) return null;
  const mats = new Map((doc.materials?.topics || []).map((t) => [t.n, t]));
  const topics = (doc.topics || []).filter((t) => t.title).map((t) => t.title);
  let rules = 0; let exercises = 0;
  for (const t of doc.materials?.topics || []) { rules += (t.rules || []).length; exercises += (t.exercises || []).length; }
  return { topics: [...new Set(topics)], rules, exercises, hasMats: mats.size > 0 };
}

function head({ title, description, path, siteUrl, ld }) {
  const canon = siteUrl ? `<link rel="canonical" href="${siteUrl}${path}"><meta property="og:url" content="${siteUrl}${path}">` : '';
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title><meta name="description" content="${esc(description)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="${SITE}"><meta property="og:locale" content="ru_RU"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}">
<meta name="robots" content="index,follow,max-snippet:-1,max-image-preview:large">${canon}
<link rel="stylesheet" href="/site.css">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script></head><body><div class="wrap">
<header><a class="brand" href="/home"><div class="mark">С</div>Слово</a>
<nav aria-label="Разделы сайта"><a href="/roditelyam">Родителям</a><a href="/diagnostika">Диагностика</a><a href="/repetitoram">Репетиторам</a><a class="go" href="/login.html">Войти</a></nav></header><main>`;
}
const foot = `</main><footer><span>Слово · цифровой учитель русского языка и рабочее место репетитора</span><a href="/home">Главная</a><a href="/roditelyam">Родителям</a><a href="/repetitoram">Репетиторам</a></footer></div></body></html>`;

function faqLd(qa) {
  return { '@type': 'FAQPage', mainEntity: qa.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) };
}
const faqHtml = (qa) => `<section><h2>Вопросы и ответы</h2>${qa.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</section>`;
const crumbs = (items, siteUrl) => ({ '@type': 'BreadcrumbList', itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${siteUrl}${path}` })) });

const COMMON_QA = [
  ['Даёт ли цифровой учитель готовые ответы?', 'Нет. Он задаёт наводящие вопросы и помогает ребёнку самому прийти к мысли. Правило всё время остаётся на доске перед глазами.'],
  ['Что делает учитель, если ребёнок ошибся?', 'Он не говорит «неверно» и не просит ребёнка оценивать себя. Ошибка возвращается позже в заданиях на закрепление, и тема закрывается, только когда ребёнок несколько раз подряд справился сам.'],
  ['Что увидит родитель?', 'Письмо человеческим языком, без процентов и баллов: что ребёнок усвоил и в какой теме пока «плавает». Если тема не идёт, учитель советует один-два раза проработать её с живым репетитором.'],
  ['Можно ли делать домашнее задание и готовиться к контрольной с учителем?', 'Да. Репетитор или родитель задаёт дату и темы работы, платформа раскладывает повторение по дням, а ребёнок занимается с цифровым учителем.'],
];

export function renderParents(siteUrl = '') {
  const title = 'Цифровой учитель русского языка для школьника — Слово';
  const description = 'Ребёнок занимается русским языком с цифровым учителем: наводящие вопросы вместо готовых ответов, домашка и подготовка к контрольным. Репетитор по желанию.';
  const path = '/roditelyam';
  const base = siteUrl || 'https://example.invalid';
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebPage', name: title, description, inLanguage: 'ru', audience: { '@type': 'Audience', audienceType: 'Родители школьников 1–11 классов' } },
    { '@type': 'SoftwareApplication', name: 'Слово: цифровой учитель русского языка', applicationCategory: 'EducationalApplication', operatingSystem: 'Web', inLanguage: 'ru' },
    faqLd(COMMON_QA), ...(siteUrl ? [crumbs([['Главная', '/home'], ['Родителям', path]], base)] : []),
  ] };
  return `${head({ title, description, path, siteUrl, ld })}
<div class="hero two"><div><h1>Цифровой учитель русского языка для школьника</h1>
<p class="lead">Ребёнок занимается каждый день по плану, а учитель ведёт его вопросами, как хороший репетитор. Нужна живая помощь: репетитор подключается, когда тема не идёт.</p>
<div class="btns"><a class="btn" href="/diagnostika">Узнать уровень: диагностика</a><a class="btn ghost" href="#klassy">Выбрать класс</a></div>
<ul class="facts"><li>1–11 классы</li><li>без готовых ответов</li><li>отчёт простым языком</li></ul></div>
<div class="mock" aria-label="Пример разговора"><div class="cap">Пример разговора на уроке</div>
<div class="q">Вставь пропущенную букву: з_ря</div><div class="plan">Учитель: «Как ты думаешь, какую букву слышно? А что изменится, если сделать слово родственным: заря, зори?»</div></div></div>
<section><h2>Как занимается ребёнок</h2><div class="feat">
<div><h3>Живой разговор</h3><p>Учитель здоровается, называет тему и читает правило вместе с ребёнком. Правило остаётся на доске весь урок.</p></div>
<div><h3>Сначала вместе, потом сам</h3><p>Первые задания по теме разбираются в диалоге, затем ребёнок работает самостоятельно.</p></div>
<div><h3>Работа над ошибками</h3><p>Ошибки возвращаются в закреплении, пока ребёнок не начнёт справляться без подсказок.</p></div>
<div><h3>Домашка и контрольные</h3><p>Ребёнок делает домашнее задание с учителем и готовится к контрольной по дням.</p></div></div></section>
<section><h2>Что получает родитель</h2><p>Письмо о том, что ребёнок усвоил и где пока затрудняется, без процентов и баллов. А если тема не идёт, совет проработать её с живым репетитором: заявка отправляется в один клик.</p></section>
<section id="klassy"><h2>Русский язык по классам</h2><div class="feat">${GRADE_PATHS.map((p, i) => `<div><h3><a href="${p}">${i + 1} класс</a></h3><p>Темы программы, правила и упражнения.</p></div>`).join('')}</div></section>
${faqHtml(COMMON_QA)}
<div class="cta"><p>Начните с диагностики: она покажет, с чего лучше начать.</p><a class="btn" href="/diagnostika">Диагностика по русскому языку</a></div>
${foot}`;
}

export function renderGrade(grade, siteUrl = '') {
  const n = Number(grade);
  const f = gradeFacts(n);
  if (!f || !f.topics.length) return null;
  const path = `/russkiy-yazyk/${n}-klass`;
  const exam = n === 9 ? 'ОГЭ' : n >= 10 ? 'ЕГЭ' : n === 4 || n === 8 ? 'ВПР' : '';
  const title = `Русский язык ${n} класс: темы и занятия с учителем — Слово`;
    const description = `Русский язык, ${n} класс: ${f.topics.length} тем по программе${f.exercises ? `, ${f.rules} правил и ${f.exercises} упражнений` : ''}. Цифровой учитель ведёт вопросами, репетитор по желанию.`;
  const qa = [
    [`Какие темы по русскому языку разбираются в ${n} классе?`, `В платформе ${f.topics.length} тем по программе ${n} класса, например: ${f.topics.slice(0, 5).join('; ')}. Полный список на этой странице.`],
    ...(exam ? [[`Есть ли подготовка к ${exam}?`, `Структура работы по спецификации ФИПИ заложена в платформу, материалы для подготовки к ${exam} постепенно дополняются. Ребёнок может готовиться к конкретной работе по дням.`]] : []),
    ...COMMON_QA.slice(0, 2),
  ];
  const base = siteUrl || 'https://example.invalid';
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebPage', name: title, description, inLanguage: 'ru', about: `Русский язык, ${n} класс` },
    { '@type': 'Course', name: `Русский язык, ${n} класс`, description: `Занятия по русскому языку для ${n} класса с цифровым учителем`, inLanguage: 'ru', provider: { '@type': 'Organization', name: SITE }, educationalLevel: `${n} класс`, teaches: f.topics.slice(0, 10) },
    faqLd(qa), ...(siteUrl ? [crumbs([['Главная', '/home'], ['Родителям', '/roditelyam'], [`${n} класс`, path]], base)] : []),
  ] };
  const prev = n > 1 ? `<a href="/russkiy-yazyk/${n - 1}-klass">← ${n - 1} класс</a>` : '<span></span>';
  const next = n < 11 ? `<a href="/russkiy-yazyk/${n + 1}-klass">${n + 1} класс →</a>` : '<span></span>';
  return `${head({ title, description, path, siteUrl, ld })}
<div class="hero"><h1>Русский язык, ${n} класс: занятия с цифровым учителем</h1>
<p class="lead">Темы программы ${n} класса, правила на доске и упражнения. Учитель задаёт наводящие вопросы и не даёт готовых ответов. Когда нужна живая помощь, можно позвать репетитора.</p>
<ul class="facts"><li>${f.topics.length} тем</li>${f.exercises ? `<li>${f.rules} правил, ${f.exercises} упражнений</li>` : ''}${exam ? `<li>${exam}</li>` : ''}</ul></div>
<section><h2>Какие темы разбираем в ${n} классе</h2><ul class="topics">${f.topics.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></section>
<section><h2>Как проходит занятие</h2><div class="feat">
<div><h3>Правило перед глазами</h3><p>Учитель называет тему и читает правило с ребёнком. Оно остаётся на доске весь урок.</p></div>
<div><h3>Вместе, потом сам</h3><p>Первые задания разбираются в разговоре, затем ребёнок решает самостоятельно.</p></div>
<div><h3>Работа над ошибками</h3><p>Тема закрывается, когда ребёнок справляется без подсказок несколько раз подряд.</p></div></div></section>
${faqHtml(qa)}
<nav class="pager" aria-label="Другие классы" style="display:flex;justify-content:space-between;margin:28px 0">${prev}${next}</nav>
${n === 9 ? '<p>Готовитесь к экзамену? <a href="/oge-russkiy-yazyk">ОГЭ по русскому языку: структура и баллы</a>.</p>' : n >= 10 ? '<p>Готовитесь к экзамену? <a href="/ege-russkiy-yazyk">ЕГЭ по русскому языку: структура и баллы</a>.</p>' : ''}
<div class="cta"><p>Не знаете, с чего начать? Диагностика покажет, какие темы стоит подтянуть.</p><a class="btn" href="/diagnostika">Диагностика по русскому языку</a></div>
${foot}`;
}

// ---- ОГЭ и ЕГЭ: структура, баллы и критерии из официальных спецификаций ФИПИ (файлы content/exams) ----
const EXAM = {
  '/oge-russkiy-yazyk': { id: 'oge', name: 'ОГЭ', grade: 9, link: '/russkiy-yazyk/9-klass', who: '9 класса' },
  '/ege-russkiy-yazyk': { id: 'ege', name: 'ЕГЭ', grade: 11, link: '/russkiy-yazyk/11-klass', who: '11 класса' },
};
const loadExam = (id) => { try { return JSON.parse(readFileSync(new URL(`../content/exams/${id}.json`, import.meta.url), 'utf8')); } catch { return null; } };

export function renderExam(path, siteUrl = '') {
  const cfg = EXAM[path];
  const d = cfg && loadExam(cfg.id);
  if (!d || !d.structure) return null;
  const total = d.criteria?.total;
  const facts = d.facts || [];
  const title = `${cfg.name} по русскому языку ${d.year}: структура и подготовка — Слово`;
  const description = `${cfg.name} ${d.year} по русскому языку: ${facts[0] || ''} Структура, баллы, критерии и подготовка с цифровым учителем.`.replace(/\s+/g, ' ').slice(0, 158).replace(/\s+\S*$/, '').replace(/[,;:]$/, '') + '.';
  const qa = [
    [`Сколько заданий и баллов в ${cfg.name} по русскому языку?`, facts[0] || ''],
    [`Кто проверяет сочинение или изложение при подготовке в Слове?`, 'Работы с развёрнутым ответом проверяет репетитор по критериям ФИПИ. Короткие ответы проверяются автоматически.'],
    [`Можно ли готовиться к ${cfg.name} по дням?`, 'Да. Репетитор или родитель указывает дату работы и темы, платформа раскладывает повторение по дням, а ребёнок занимается с цифровым учителем.'],
    [`Откуда взята структура ${cfg.name}?`, `Из официальных спецификации, кодификатора и демоверсии ФИПИ ${d.year} года. Мы сверили их ${d.checked ? d.checked.split('-').reverse().join('.') : ''} и обновляем при выходе новых документов.`],
  ];
  const base = siteUrl || 'https://example.invalid';
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebPage', name: title, description, inLanguage: 'ru', about: `${cfg.name} по русскому языку` },
    faqLd(qa), ...(siteUrl ? [crumbs([['Главная', '/home'], ['Родителям', '/roditelyam'], [`${cfg.name} по русскому`, path]], base)] : []),
  ] };
  const parts = (d.structure.parts || []).map((p) => `<div><h3>${esc(p.name)}</h3><p>Задания ${esc(p.tasks)}: ${esc(p.kind)}. Баллов: ${esc(p.points)}.</p></div>`).join('');
  const tasks = (d.structure.tasks || []).map((t) => `<li>${esc(t[1])}</li>`).join('');
  const groups = (d.criteria?.groups || []).map((g) => `<div><h3>${esc(g.name)}</h3><p>${(g.items || []).map((i) => `${esc(i.code)}: ${esc(i.title)}`).join('; ')}. Максимум: ${esc(g.max)}.</p></div>`).join('');
  return `${head({ title, description, path, siteUrl, ld })}
<div class="hero"><h1>${cfg.name} по русскому языку ${d.year}: структура, баллы и подготовка</h1>
<p class="lead">Как устроена работа, за что дают баллы и как готовиться с цифровым учителем и репетитором. Данные взяты из официальных документов ФИПИ.</p>
<ul class="facts">${facts.slice(0, 3).map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
<section><h2>Из каких частей состоит работа</h2><div class="feat">${parts}</div></section>
<section><h2>Какие задания в работе</h2><ol class="topics">${tasks}</ol></section>
${groups ? `<section><h2>Как оцениваются развёрнутые ответы</h2><div class="feat">${groups}</div><p>Общий максимум по критериям: ${esc(total)}.</p></section>` : ''}
<section><h2>Как готовиться в «Слове»</h2><div class="feat">
<div><h3>По темам программы</h3><p>Темы ${cfg.who} разобраны с цифровым учителем: правило на доске, вопросы вместо готовых ответов, работа над ошибками. <a href="${cfg.link}">Темы ${cfg.grade} класса</a>.</p></div>
<div><h3>По дням до даты работы</h3><p>Платформа раскладывает повторение, слабые темы идут первыми.</p></div>
<div><h3>Развёрнутые ответы</h3><p>Сочинение и изложение проверяет репетитор по критериям. Материалы для подготовки к ${cfg.name} постепенно дополняются.</p></div></div></section>
${faqHtml(qa)}
<p class="small">Источник: ФИПИ, спецификация, кодификатор и демоверсия ${d.year}. Подробнее на сайте fipi.ru.</p>
<div class="cta"><p>Не знаете, с каких тем начать? Диагностика покажет слабые места.</p><a class="btn" href="/diagnostika">Диагностика по русскому языку</a></div>
${foot}`;
}
