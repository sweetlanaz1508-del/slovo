// Учебная база: шесть разделов, поиск, классы 1–11, режимы ОГЭ/ЕГЭ. Содержимого сама не создаёт:
// показывает только то, что уже есть в платформе (проверенные фрагменты источников, темы, личные материалы).

const STATUS = { approved: ['проверено', 'ok'], pending: ['ждёт проверки', 'warn'], rejected: ['отклонено', 'danger'], draft: ['черновик', 'muted'], frame: ['тема программы', 'muted'] };
const EXAM = { '': 'Все материалы', oge: 'ОГЭ', ege: 'ЕГЭ' };
// Состав самостоятельного экзаменационного направления (из ТЗ). Это перечень того, что должно появиться, а не готовые материалы.
const EXAM_PARTS = ['Структура по актуальному кодификатору ФИПИ', 'Карта экзаменационных тем и проверяемых навыков', 'Связь заданий со школьными темами', 'Теория, правила и упражнения', 'Разборы заданий и способов решения', 'Критерии оценивания', 'Подготовка к письменной части', 'Тематические тренировки и комплексные варианты', 'Диагностика: стартовая, тематическая, формирующая, итоговая', 'Анализ ошибок, коррекция пробелов, повторная проверка', 'Отслеживание готовности к экзамену'];
const BASE_SECTIONS_UI = [];
const SUBJECTS_UI = [
  { id: 'russian', title: 'Русский язык', description: 'Основная программа, ВПР, ОГЭ, ЕГЭ и олимпиадная подготовка' },
  { id: 'literature', title: 'Литература', description: 'Произведения, авторы, читательские навыки, анализ и интерпретация' },
];
const RECENT_KEY = 'slovo-base-recent';

const examStructure = (st, esc) => `<h2 class="bs-h">Структура работы</h2><div class="card"><table class="bs-ex"><thead><tr><th>Часть</th><th>Задания</th><th>Тип</th><th>Баллы</th></tr></thead><tbody>${st.parts.map((p) => `<tr><td>${esc(p.name)}</td><td>${esc(p.tasks)}</td><td>${esc(p.kind)}</td><td>${p.points}</td></tr>`).join('')}</tbody></table></div><h2 class="bs-h">Задания по номерам</h2><div class="card"><table class="bs-ex"><thead><tr><th>№</th><th>Что проверяется</th>${st.level ? '<th>Ур.</th>' : ''}<th>Балл</th></tr></thead><tbody>${st.tasks.map((t) => `<tr><td>${esc(t[0])}</td><td>${esc(t[1])}</td>${st.level ? `<td>${esc(t[2])}</td><td>${esc(t[3])}</td>` : `<td>${esc(t[2])}</td>`}</tr>`).join('')}</tbody></table><p class="small">${esc(st.note)}</p></div>`;

const examCriteria = (c, esc) => `<h2 class="bs-h">Критерии оценивания</h2>${c.groups.map((g) => `<div class="card"><h3>${esc(g.name)} <span class="small">· максимум ${g.max}</span></h3>${g.items.map((k) => `<details class="bs-unit"><summary><b>${esc(k.code)}</b> ${esc(k.title)} <span class="small">· до ${k.max}</span></summary><table class="bs-ex"><tbody>${k.levels.map((l) => `<tr><td>${l[0]}</td><td>${esc(l[1])}</td></tr>`).join('')}</tbody></table>${k.notes.length ? `<ul class="small">${k.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}</details>`).join('')}${g.notes && g.notes.length ? `<ul class="small">${g.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}</div>`).join('')}${c.notes && c.notes.length ? `<div class="card"><ul class="small">${c.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul></div>` : ''}<p class="small">Всего за работу: ${c.total}. ${esc(c.source)}</p>`;

const examDemo = (d, esc) => {
  const para = (x) => `<p>${esc(x)}</p>`;
  const texts = d.texts.map((t) => `<details class="card bs-unit"><summary><b>Текст · ${esc(t.for)}</b> <span class="small">${esc(t.author)}</span></summary>${t.paragraphs.map(para).join('')}${t.note ? `<p class="small">${esc(t.note)}</p>` : ''}</details>`).join('');
  const tasks = d.tasks.map((t) => `<details class="card bs-unit"><summary><b>Задание ${t.n}</b> <span class="small">${t.points} б.</span></summary>${t.variants.map((v) => `${v.label ? `<h4>${esc(v.label)}</h4>` : ''}<p>${esc(v.instr)}</p>${v.body ? v.body.split('\n\n').map(para).join('') : ''}${v.items ? `<ol>${v.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ol>` : ''}<details><summary class="small">Показать официальный ответ</summary><p><b>${esc(v.answer)}</b></p></details>`).join('')}</details>`).join('');
  const es = d.essay ? `<details class="card bs-unit"><summary><b>Задание ${d.essay.n} · сочинение</b> <span class="small">${d.essay.points} б.</span></summary><p class="small">${esc(d.essay.common)}</p><ul>${d.essay.options.map((o) => `<li><b>${esc(o.label)}</b> ${esc(o.text)}</li>`).join('')}</ul></details>` : '';
  const t27 = d.task27 ? `<details class="card bs-unit"><summary><b>Задание 27 · сочинение</b> <span class="small">${d.task27.points} б.</span></summary><p>${esc(d.task27.text)}</p></details>` : '';
  return `<h2 class="bs-h">Официальные задания демоверсии</h2><p class="small">${esc(d.status)} ${esc(d.source)}</p>${texts}${tasks}${t27}${es}<p class="small">${esc(d.note)}</p>`;
};
const topicMaterials = (m, n, esc) => {
  const t = m && (m.topics || []).find((x) => x.n === n);
  if (!t) return '';
  const tag = (v) => (v ? '<span class="small">· дословно из источника</span>' : '<span class="small bs-draft">· пересказ ИИ, не проверено</span>');
  const rules = (t.rules || []).map((r) => `<div class="bs-rule"><h5>${esc(r.title)} ${tag(r.verbatim)}</h5><p>${esc(r.text)}</p>${r.example ? `<p class="small"><i>Примеры:</i> ${esc(r.example)}</p>` : ''}<p class="small">Источник: ${esc(r.src)}</p></div>`).join('');
  const ex = (t.exercises || []).map((e, i) => `<details class="bs-unit"><summary><b>${i + 1}. ${esc(e.kind)}</b> <span class="small">${esc(e.level || '')}</span> ${tag(e.verbatim)}</summary><p>${esc(e.instr)}</p><ol>${e.items.map((x) => `<li>${esc(x)}</li>`).join('')}</ol><details><summary class="small">Ответы</summary><ol>${e.answers.map((x) => `<li>${esc(x)}</li>`).join('')}</ol></details><p class="small">Источник: ${esc(e.src)}</p></details>`).join('');
  return `${rules ? `<details class="bs-unit"><summary><b>Правила</b> <span class="small">${t.rules.length}</span></summary>${rules}</details>` : ''}${ex ? `<details class="bs-unit"><summary><b>Упражнения</b> <span class="small">${t.exercises.length}</span></summary>${ex}</details>` : ''}`;
};
const olympBlock = (o, esc) => {
  if (!o) return '';
  const tasks = o.tasks.map((e, i) => `<details class="bs-unit"><summary><b>${i + 1}. ${esc(e.kind)}</b> <span class="small bs-draft">· составлено ИИ</span></summary><p>${esc(e.instr)}</p><ol>${e.items.map((x) => `<li>${esc(x)}</li>`).join('')}</ol><details><summary class="small">Ответы</summary><ol>${e.answers.map((x) => `<li>${esc(x)}</li>`).join('')}</ol></details></details>`).join('');
  return `<h2 class="bs-h">Олимпиадный блок</h2><p class="small">${esc(o.intro)}</p><p class="small bs-draft">${esc(o.status)}</p><div class="card">${tasks}<p class="small">${o.sources.filter((s) => true).map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a> · ${esc(s.grades)} кл.`).join('<br>')}</p></div>`;
};
const examMap = (m, esc) => `<h2 class="bs-h">Разбор заданий</h2><p class="small bs-draft">${esc(m.status)}</p>${Object.keys(m.tasks).map((n) => { const t = m.tasks[n]; return `<details class="card bs-unit"><summary><b>Задание ${esc(n)}</b> <span class="small">${esc(t.what)}</span></summary><h4>Опора из школьной программы</h4><ul>${t.school.map((x) => `<li>${x[0]} класс — ${esc(x[2])}</li>`).join('')}</ul><h4>Как решать</h4><ol>${t.algo.map((a) => `<li>${esc(a)}</li>`).join('')}</ol><h4>Типичные ловушки</h4><ul>${t.traps.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>${t.check ? `<p class="small">${esc(t.check)}</p>` : ''}</details>`; }).join('')}`;

export function createBaseView(ctx) {
  const { api, esc, view, toast, pill, state } = ctx;
  const f = { subject: '', grade: '', exam: '', q: '', block: '' };
  const dirOf = () => (f.exam || f.grade || '');
  const setDir = (v) => { f.grade = /^\d+$/.test(v) ? v : ''; f.exam = v === 'oge' || v === 'ege' ? v : ''; };
  const readRecent = () => { try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); } catch { return []; } };
  const pushRecent = (it) => { try { const l = [{ type: it.type, id: it.id, title: it.title }, ...readRecent().filter((x) => !(x.type === it.type && x.id === it.id))].slice(0, 6); localStorage.setItem(RECENT_KEY, JSON.stringify(l)); } catch { /* память браузера недоступна */ } };

  const qs = (o) => Object.entries(o).filter(([, v]) => v !== '' && v != null).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
  const statusPill = (s) => { const [t, tone] = STATUS[s] || STATUS.draft; return `<span class="pill ${tone}">${t}</span>`; };

  function filtersHtml() {
    return `<div class="bs-filters">
      <button class="btn sm" id="bs-subject-back">← Все предметы</button>
      <input class="input" id="bs-q" type="search" placeholder="Поиск по названию, теме, источнику" value="${esc(f.q)}" aria-label="Поиск по Учебной базе" />
      <div class="bs-chips" role="group" aria-label="Направление"><button class="btn sm ${dirOf() === '' ? 'primary' : ''}" data-d="">Все</button>${[1,2,3,4,5,6,7,8,9,10,11].map((g) => `<button class="btn sm ${dirOf() === String(g) ? 'primary' : ''}" data-d="${g}">${g} класс</button>`).join('')}<button class="btn sm ${dirOf() === 'oge' ? 'primary' : ''}" data-d="oge">ОГЭ</button><button class="btn sm ${dirOf() === 'ege' ? 'primary' : ''}" data-d="ege">ЕГЭ</button></div>
    </div>`;
  }
  function bindFilters(redraw) {
    view.querySelector('#bs-subject-back')?.addEventListener('click', () => { f.subject = ''; f.grade = ''; f.exam = ''; f.block = ''; f.q = ''; renderBase(); });
    view.querySelectorAll('[data-d]').forEach((b) => { b.onclick = () => { setDir(b.dataset.d); f.block = ''; renderBase(); }; });
    const q = view.querySelector('#bs-q');
    if (q) q.onkeydown = (e) => { if (e.key === 'Enter') { f.q = q.value.trim(); redraw(); } };
  }

  function itemRow(it) {
    const src = it.source ? [it.source.title, it.source.authors, it.source.edition, it.source.year, it.source.location].filter(Boolean).join(', ') : '';
    return `<button class="bs-item" data-open="${it.type}:${it.id}">
      <span class="bs-t">${esc(it.title)}</span>
      <span class="bs-m">${esc(it.grades)} кл.${it.topic ? ` · ${esc(it.topic)}` : ''} · ${esc(it.purpose || '')}${it.exam ? ` · ${EXAM[it.exam].split(' ')[0]}` : ''}</span>
      <span class="bs-s">${src ? `Источник: ${esc(src)}` : 'Источник не указан'}</span>
      ${statusPill(it.status)}</button>`;
  }
  function bindItems() { view.querySelectorAll('[data-open]').forEach((b) => { b.onclick = () => { const [t, ...r] = b.dataset.open.split(':'); renderItem(t, r.join(':')); }; }); }

  async function renderBase() {
    if (!f.subject) {
      view.innerHTML = `<div class="bs">
        <div class="page-head"><div><h1 class="page-title">Учебная база</h1><p class="page-sub">Выберите предмет. Для каждого предмета — отдельная программа, классы и шесть одинаковых разделов библиотеки.</p></div></div>
        <div class="bs-grid">${SUBJECTS_UI.map((s) => `<button class="bs-card" data-subject="${s.id}"><b>${esc(s.title)}</b><span>${esc(s.description)}</span><em>Открыть учебную базу →</em></button>`).join('')}</div>
        <h2 class="bs-h">Инструменты преподавателя</h2>
        <div class="bs-tools">
          <button class="btn" data-tool="methodic">Источники и фрагменты</button>
          <button class="btn" data-tool="library">Личные материалы</button>
          <button class="btn" data-tool="intellect">Навыки и повторение</button>
        </div>
      </div>`;
      view.querySelectorAll('[data-subject]').forEach((b) => { b.onclick = () => { f.subject = b.dataset.subject; f.grade = ''; f.exam = ''; f.q = ''; f.block = ''; renderBase(); }; });
      view.querySelectorAll('[data-tool]').forEach((b) => { b.onclick = () => ctx.navigate(b.dataset.tool); });
      return;
    }
    const ov = await api(`/api/base/overview?${qs({ subject: f.subject })}`);
    BASE_SECTIONS_UI.length = 0; BASE_SECTIONS_UI.push(...ov.sections);
    if (dirOf()) return renderDirection(ov);
    const recent = readRecent();
    const total = ov.sections.reduce((s, x) => s + x.count, 0);
    const subjectTitle = SUBJECTS_UI.find((s) => s.id === f.subject)?.title || f.subject;
    view.innerHTML = `<div class="bs">
      <div class="page-head"><div><h1 class="page-title">${esc(subjectTitle)}</h1><p class="page-sub">Одна структура для каждого предмета: программа, теория, задания, справочники, разборы и наглядные материалы.</p></div></div>
      ${filtersHtml()}
      <div class="bs-grid">${ov.sections.map((s) => `<button class="bs-card" data-sec="${s.id}"><b>${esc(s.title)}</b><span>${esc(s.hint)}</span><em>${s.count ? `${s.count} ${s.count % 10 === 1 && s.count !== 11 ? 'материал' : 'материалов'}` : 'пока пусто'}</em></button>`).join('')}</div>
      ${total === 0 ? `<p class="small bs-note">В этом предмете пока нет утверждённых учебных фрагментов в выбранных разделах. Карты программы и архивные материалы отображаются отдельно со своими статусами проверки.</p>` : ''}
      ${f.q ? '<div id="bs-res"></div>' : ''}
      ${recent.length ? `<h2 class="bs-h">Недавно открывали</h2><div class="bs-recent">${recent.map((r) => `<button class="btn sm" data-open="${r.type}:${r.id}">${esc(r.title)}</button>`).join('')}</div>` : ''}
      <h2 class="bs-h">Инструменты преподавателя</h2>
      <div class="bs-tools">
        <button class="btn" data-tool="methodic">Источники и фрагменты</button>
        <button class="btn" data-tool="library">Личные материалы${ov.unassigned ? ` · без раздела: ${ov.unassigned}` : ''}</button>
        <button class="btn" data-tool="intellect">Навыки и повторение</button>
      </div></div>`;
    bindFilters(() => renderBase());
    view.querySelectorAll('[data-sec]').forEach((b) => { b.onclick = () => renderSection(b.dataset.sec, ov); });
    view.querySelectorAll('[data-tool]').forEach((b) => { b.onclick = () => ctx.navigate(b.dataset.tool); });
    bindItems();
    if (f.q) {
      const list = await api(`/api/base/catalog?${qs({ subject: f.subject, q: f.q })}`);
      view.querySelector('#bs-res').innerHTML = `<h2 class="bs-h">Найдено: ${list.length}</h2>${list.length ? `<div class="bs-list">${list.map(itemRow).join('')}</div>` : '<p class="small">По этим условиям материалов нет.</p>'}`;
      bindItems();
    }
  }

  const cnt = (n) => (n ? `${n} ${n % 10 === 1 && n !== 11 ? 'материал' : n % 10 >= 2 && n % 10 <= 4 && (n < 10 || n > 20) ? 'материала' : 'материалов'}` : 'пока пусто');

  // Страница направления: класс (1–11) или ОГЭ/ЕГЭ.
  async function renderDirection(ov) {
    const isExam = !!f.exam; const g = Number(f.grade);
    const items = await api(`/api/base/catalog?${qs({ subject: f.subject, grade: f.grade, exam: f.exam, q: f.q })}`);
    const by = (id) => items.filter((i) => i.section === id).length;
    const subjectTitle = SUBJECTS_UI.find((s) => s.id === f.subject)?.title || f.subject;
    const title = isExam ? `${f.exam === 'oge' ? 'ОГЭ' : 'ЕГЭ'} · ${subjectTitle}` : `${g} класс · ${subjectTitle}`;
    const hasPlan = !isExam && ov.plans.includes(g);
    const vpr = !isExam && ov.vprGrades.includes(g);
    const nVpr = vpr ? (await api(`/api/base/catalog?${qs({ subject: f.subject, grade: f.grade, block: 'vpr' })}`)).length : 0;
    let exam = null; if (isExam) { try { exam = await api(`/api/base/exam/${f.exam}?${qs({ subject: f.subject })}`); } catch { exam = null; } }
    const nOl = isExam ? 0 : (await api(`/api/base/catalog?${qs({ subject: f.subject, grade: f.grade, block: 'olymp' })}`)).length;
    view.innerHTML = `<div class="bs">
      <div class="page-head"><div><button class="btn sm" id="bs-back">← Учебная база</button><h1 class="page-title" style="margin-top:8px">${esc(title)}</h1><p class="page-sub">${isExam ? 'самостоятельное экзаменационное направление, опирается на школьную базу' : 'класс → тема → что знать и уметь → теория → упражнения → разборы → справочники'}</p></div></div>
      ${filtersHtml()}
      <div class="bs-grid">${BASE_SECTIONS_UI.map((s) => `<button class="bs-card" data-sec="${s.id}"><b>${esc(s.title)}</b><span>${esc(s.hint)}</span><em>${s.id === 'curriculum' && hasPlan ? 'тематический план' : cnt(by(s.id))}</em></button>`).join('')}</div>
      ${vpr ? `<h2 class="bs-h">ВПР</h2><div class="bs-grid"><button class="bs-card" data-blk="vpr"><b>ВПР · ${g} класс</b><span>Материалы Всероссийских проверочных работ</span><em>${cnt(nVpr)}</em></button></div>` : ''}
      ${exam ? `<h2 class="bs-h">Официальные сведения ФИПИ · ${exam.year}</h2><div class="card bs-boundary"><ul>${exam.facts.map((x) => `<li>${esc(x)}</li>`).join('')}${(exam.also || []).map((x) => `<li>${esc(x)}</li>`).join('')}</ul><p class="small">Проверено ${esc(exam.checked)}. ${esc(exam.status)}</p><p class="small">${exam.sources.map((x) => `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)}</a>`).join('<br>')}</p></div>${exam.structure ? examStructure(exam.structure, esc) : ''}${exam.map ? examMap(exam.map, esc) : ''}${exam.demo ? examDemo(exam.demo, esc) : ''}${exam.criteria ? examCriteria(exam.criteria, esc) : ''}` : ''}
      ${isExam ? (f.subject === 'literature' ? `<h2 class="bs-h">Экзаменационная карта литературы</h2><div class="card bs-boundary"><p>Архивная карта этого экзаменационного направления ещё не перенесена. Здесь пока нет подтверждённых кодификатора, спецификации, демоверсии, критериев и экзаменационных материалов. Они будут добавлены после сверки с актуальными официальными документами ФИПИ.</p></div>` : `<h2 class="bs-h">Состав направления</h2><ul class="bs-parts">${EXAM_PARTS.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><p class="small bs-note">Номера заданий и баллы внесены из официальных материалов ФИПИ (кодификатор, спецификация, демоверсия). Критерии, теория и упражнения появятся только из проверенных источников: ничего не придумываем.</p>`) : `<h2 class="bs-h">Олимпиадный уровень</h2><div class="bs-grid"><button class="bs-card" data-blk="olymp"><b>Олимпиадный уровень · ${g} класс</b><span>Отдельный блок для углублённой работы; с обязательной программой не смешивается</span><em>${cnt(nOl)}</em></button></div>`}
      ${f.q ? `<h2 class="bs-h">Найдено: ${items.length}</h2>${items.length ? `<div class="bs-list">${items.map(itemRow).join('')}</div>` : '<p class="small">По этому запросу материалов нет.</p>'}` : ''}
    </div>`;
    view.querySelector('#bs-back').onclick = () => { setDir(''); f.block = ''; renderBase(); };
    bindFilters(renderBase);
    view.querySelectorAll('[data-sec]').forEach((b) => { b.onclick = () => (b.dataset.sec === 'curriculum' && hasPlan ? renderPlan(g) : renderSection(b.dataset.sec, ov)); });
    view.querySelectorAll('[data-blk]').forEach((b) => { b.onclick = () => { f.block = b.dataset.blk; renderSection('', ov); }; });
    bindItems();
  }

  // Тематический план класса показывается в том виде, в каком он передан.
  function md(text) {
    const inl = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
    return text.split('\n').map((l) => {
      if (/^###\s/.test(l)) return `<h4>${inl(l.replace(/^###\s+/, ''))}</h4>`;
      if (/^##\s/.test(l)) return `<h3>${inl(l.replace(/^##\s+/, ''))}</h3>`;
      if (/^#\s/.test(l)) return `<h2>${inl(l.replace(/^#\s+/, ''))}</h2>`;
      if (/^(Тема \d+\.|\d+\. [А-ЯЁ].{0,80}$)/.test(l) && !/[;,]$/.test(l)) return `<h4>${inl(l)}</h4>`;
      if (/^\s*[-•]\s/.test(l)) return `<div class="bs-li">• ${inl(l.replace(/^\s*[-•]\s+/, ''))}</div>`;
      if (/^\s*\d+\.\s/.test(l)) return `<div class="bs-li">${inl(l.trim())}</div>`;
      if (!l.trim()) return '';
      return `<p>${inl(l)}</p>`;
    }).join('');
  }
  async function renderPlan(g) {
    if (f.subject === 'literature') return renderLiteraturePlan(g);
    let d; try { d = await api(`/api/base/plan/${g}`); } catch (e) { toast(e.message); return; }
    const list = (arr) => `<ul>${arr.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
    const topics = d.topics.map((t) => `<article class="card bs-topic"><h3><span class="bs-n">${t.n}</span> ${esc(t.title)}</h3>
      <div class="bs-kc"><div><h4>Знать</h4>${t.knowList ? list(t.knowList) : `<p>${esc(t.know)}</p>`}</div>
      <div><h4>Уметь</h4>${t.canList ? list(t.canList) : `<p>${esc(t.can || 'в документе не указано')}</p>`}</div></div>${topicMaterials(d.materials, t.n, esc)}</article>`).join('');
    const src = (d.sources || []).map((x) => `<li>${esc(x.replace(/\*\*/g, ''))}</li>`).join('');
    view.innerHTML = `<div class="bs"><div class="page-head"><div><button class="btn sm" id="bs-back">← ${g} класс</button><h1 class="page-title" style="margin-top:8px">Тематическое планирование · ${g} класс</h1>
      <p class="page-sub">Тем: ${d.topics.length}. Без часов и дат: темп и порядок определяет преподаватель.</p></div></div>
      <p class="small bs-note">Основа: ${esc(d.normative.title)}${d.normative.url ? ` · <a href="${esc(d.normative.url)}" target="_blank" rel="noopener">документ</a>` : ''}. Тексты тем перенесены из ваших документов без изменений.</p>
      ${d.boundary ? `<div class="card bs-boundary"><b>Граница класса.</b> ${esc(d.boundary)}</div>` : ''}
      <div class="bs-topics">${topics}</div>${olympBlock(d.materials && d.materials.olympiad, esc)}
      ${(d.units || []).length ? `<h2 class="bs-h">Подробная карта · ${d.units.length} единиц</h2><p class="small">Единицы с содержанием и результатами из вашего документа. Раскройте блок, чтобы увидеть темы.</p>${[...new Set(d.units.map((u) => u.block))].map((b) => `<details class="card bs-unit"><summary><b>${esc(b || 'Без блока')}</b> <span class="small">${d.units.filter((u) => u.block === b).length}</span></summary>${d.units.filter((u) => u.block === b).map((u) => `<article><h4><code>${esc(u.code)}</code> ${esc(u.title)}</h4>${u.content.length ? `<h5>Содержание</h5>${list(u.content)}` : ''}${u.results.length ? `<h5>Результаты</h5>${list(u.results)}` : ''}${u.prereq ? `<p class="small"><b>Предпосылки:</b> ${esc(u.prereq)}</p>` : ''}</article>`).join('')}</details>`).join('')}` : ''}
      ${src ? `<h2 class="bs-h">Источники для наполнения (из плана класса)</h2><ul class="bs-src">${src}</ul>` : ''}
      ${(d.commonSources || []).length ? `<h2 class="bs-h">Общий список источников SLOVO для этого класса</h2>${d.commonSources.map((gr) => `<h3 class="bs-sh">${esc(gr.title)}</h3><ul class="bs-src">${gr.items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`).join('')}` : ''}</div>`;
    view.querySelector('#bs-back').onclick = () => renderBase();
  }

  async function renderLiteraturePlan(g) {
    let d;
    try { d = await api(`/api/base/literature/plan/${g}`); } catch (e) { toast(e.message); return; }
    const source = d.source || {};
    const courseName = d.courseName || 'Литература';
    const axes = d.contentAxes || [];
    const skills = d.readerSkills || [];
    const elements = d.contentElements || [];
    const elementHeading = d.contentElementCodeType === 'SLOVO_BLOCK_ID'
      ? 'Учебные блоки программы · внутренние ID SLOVO'
      : 'Элементы содержания федеральной программы';
    const registry = d.moduleRegistry || {};
    const modules = Object.entries(registry.contentSpecificModules || {});
    const pendingModules = d.pendingContentModules || [];
    const patchRows = d.registrationPatches || [];
    const supplementalModules = d.supplementalModules || [];
    const supportTools = d.supportingTools || [];
    const history = d.historicalPackageVersions || [];

    const otherGroups = [
      ['Универсальные навыковые модули', registry.genericSkillModules],
      ['Маршруты по предметным областям', registry.contentRouteModules],
      ['Сквозные модули', registry.crossCuttingModules],
      ['Свидетельства освоения курса', registry.courseEvidenceModules],
    ].filter(([, value]) => value && Object.keys(value).length);
    const statusText = d.status || 'DRAFT';
    view.innerHTML = `<div class="bs">
      <div class="page-head"><div><button class="btn sm" id="bs-back">← ${g} класс</button><h1 class="page-title" style="margin-top:8px">${esc(courseName)} · тематическая карта · ${g} класс</h1><p class="page-sub">Предметная карта, читательские действия и состояние переноса материалов. Все источники сохраняют исходные статусы проверки.</p></div></div>
      <div class="card bs-boundary"><b>${esc(statusText)}</b><p class="small">${esc(d.approvalStatus || 'Проверка и утверждение не завершены.')}</p>${source.url ? `<p class="small">Основа: <a href="${esc(source.url)}" target="_blank" rel="noopener">${esc(source.title || 'Федеральная рабочая программа')}</a> (${esc(source.year || '')})</p>` : ''}${d.annualHours ? `<p class="small">Часов в год на базовом уровне: <b>${d.annualHours}</b>${d.advancedLevelHours ? ` · углублённый уровень: <b>${d.advancedLevelHours}</b>` : ''}</p>` : ''}${d.plannedContentHours ? `<p class="small">Реестр содержания: ${d.plannedContentHours} часа + ${d.crossSectionHours} сквозных часов.</p>` : ''}</div>

      ${d.levelPlans ? `<h2 class="bs-h">Уровни изучения программы</h2><div class="bs-topics">${Object.entries(d.levelPlans).map(([level,plan]) => `<article class="card bs-topic"><h3>${level==="basic"?"Базовый уровень":"Углублённый уровень"}</h3><p><b>${plan.annualHours} часов в год</b> · ${plan.weeklyHours} часов в неделю · обобщающее повторение ${plan.reviewHours ?? "—"} ч.</p><p class="small">${esc(plan.status)}</p><p class="small">${esc(plan.note || "")}</p><p class="small"><a href="${esc(plan.source.url)}" target="_blank" rel="noopener">${esc(plan.source.title)}</a></p></article>`).join('')}</div>` : ''}
      ${d.currentMethodicalLetter ? `<h2 class="bs-h">${d.courseName === "Литературное чтение" ? "Актуальные методические ориентиры 2026/2027" : "Актуальные методические ориентиры 2026/2027"}</h2><div class="card bs-boundary"><b>${esc(d.currentMethodicalLetter.shortTitle)}</b><p class="small">${esc(d.currentMethodicalLetter.publisher)} · ${esc(d.currentMethodicalLetter.year)}</p><p><a href="${esc(d.currentMethodicalLetter.url)}" target="_blank" rel="noopener">Открыть письмо ЕДСОО (PDF)</a> · <a href="${esc(d.currentMethodicalLetter.landingPage)}" target="_blank" rel="noopener">Каталог методических материалов</a></p></div>` : ''}
      ${d.readerActivityGuidance ? `<h2 class="bs-h">Читательская деятельность: актуальные методические ориентиры</h2><div class="card bs-boundary"><p>${esc(d.readerActivityGuidance.principle)}</p><p class="small">Источник: стр. ${d.readerActivityGuidance.printedPages.overview.join("–")} PDF · не является новой ФРП или распределением часов.</p></div><div class="bs-topics">${d.readerActivityGuidance.activityLevels.map(level=>`<article class="card bs-topic"><h3>${esc(level.title)}</h3><ul>${level.actions.map(action=>`<li>${esc(action)}</li>`).join("")}</ul></article>`).join("")}</div><h3 class="bs-sh">Практики работы с текстом</h3><div class="card"><ul>${d.readerActivityGuidance.teachingPractices.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>${d.readerActivityGuidance.readingExamples.map(x=>`<p class="small"><b>${esc(x.work)}.</b> ${esc(x.purpose)}</p>`).join("")}</div>` : ''}
      ${d.amendments2026_27?.length ? `<h2 class="bs-h">Изменения поурочного планирования</h2><div class="bs-topics">${d.amendments2026_27.map(am=>`<article class="card bs-topic"><h3>${am.lessonNumber ? `Урок №${am.lessonNumber} · ` : ""}${esc(am.title)}</h3><p class="small">${esc(am.status || "")}</p>${am.basicHours ? `<p>Базовый уровень: ${am.basicHours} ч. · углублённый уровень: ${am.advancedHours} ч.</p>` : ""}${am.topics ? `<ul>${am.topics.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>` : ""}${am.examples ? `<p class="small"><b>Примеры:</b> ${am.examples.map(esc).join("; ")}</p>` : ""}${am.authors ? `<p class="small"><b>Авторы:</b> ${am.authors.map(esc).join("; ")}</p>` : ""}${am.focus ? `<p class="small"><b>Фокус:</b> ${am.focus.map(esc).join("; ")}</p>` : ""}<p class="small"><a href="${esc(am.source.url)}" target="_blank" rel="noopener">Источник: письмо ЕДСОО</a></p><p class="small">${esc(am.note || "")}</p></article>`).join("")}</div>` : ''}
      ${d.interactiveMaterialTopics?.length ? `<h2 class="bs-h">Интерактивные темы ЕДСОО для класса</h2><div class="card"><ul>${d.interactiveMaterialTopics.map(x=>`<li>${esc(x)}</li>`).join("")}</ul><p class="small"><a href="https://edsoo.ru/2026/02/07/materialy-k-urokam-literatury-s-interaktivnymi-elementami/" target="_blank" rel="noopener">Открыть официальный каталог интерактивных уроков</a></p></div>` : ''}
      ${d.officialResources?.length ? `<h2 class="bs-h">Официальные методические материалы</h2><div class="bs-topics">${d.officialResources.map(r=>`<article class="card bs-topic"><h3>${esc(r.title)}</h3><p class="small">${esc(r.category || "Методический ресурс")} · ${esc(String(r.year || ""))} · ${esc(r.status || "OFFICIAL")}</p><a href="${esc(r.url)}" target="_blank" rel="noopener">Открыть первоисточник</a></article>`).join("")}</div>` : ''}
      <p class="small"><a href="https://github.com/sweetlanaz1508-del/slovo/blob/work/subject-library-literature/content/literature/knowledge-model-v0.1.0.json" target="_blank" rel="noopener">Открыть проектную модель литературного содержания SLOVO</a></p>
      ${d.mapSummary ? `<h2 class="bs-h">Состояние переноса</h2><div class="card">${d.mapSummary.map((x) => `<p>${esc(x)}</p>`).join('')}</div>` : ''}
      ${axes.length ? `<h2 class="bs-h">Содержательные линии</h2><div class="bs-topics">${axes.map((x,i) => `<article class="card bs-topic"><h3><span class="bs-n">${i+1}</span> ${esc(x)}</h3></article>`).join('')}</div>` : ''}
      ${skills.length ? `<h2 class="bs-h">Читательские действия и навыки</h2><div class="card"><ul>${skills.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
      ${elements.length ? `<h2 class="bs-h">${'${elementHeading}'} · ${elements.length}</h2><div class="bs-topics">${elements.map((x) => `<article class="card bs-topic"><h3><span class="bs-n">${esc(x.code)}</span> ${esc(x.title)}</h3><p class="small">Часов: ${x.hours ?? 'не указано'}.${x.selection ? ` ${esc(typeof x.selection === 'string' ? x.selection : (x.selection.thematicPlan || x.selection.codifier || 'Формулировка выбора требует сверки'))}` : ''}</p>${x.examples?.length ? `<p class="small"><b>Примеры из ФРП:</b> ${esc(x.examples.join('; '))}</p>` : ''}</article>`).join('')}</div>` : ''}
      ${modules.length ? `<h2 class="bs-h">Предметные модули архива GPT-3 · ${modules.length}</h2><div class="bs-topics">${modules.map(([code,m]) => `<article class="card bs-topic"><h3><span class="bs-n">${esc(code)}</span> ${esc(m.title || '')}</h3><p class="small">Версия ${esc(m.version || '—')} · ${esc(m.status || 'DRAFT')} · ${m.hours ?? '—'} ч.</p><p class="small">Исходный пакет: <code>${esc(m.sourcePackage || '')}</code></p>${m.repositoryPath ? `<p class="small"><a href="https://github.com/sweetlanaz1508-del/slovo/tree/work/subject-library-literature/${esc(m.repositoryPath)}" target="_blank" rel="noopener">Открыть исходники, тесты и документацию пакета</a></p>` : ''}</article>`).join('')}</div>` : ''}

      ${pendingModules.length ? `<h2 class="bs-h">Дополнительные предметные модули · ожидают регистрации ${pendingModules.length}</h2><div class="bs-topics">${pendingModules.map((m) => `<article class="card bs-topic"><h3><span class="bs-n">${esc(m.contentCode)}</span> ${esc(m.title)}</h3><p class="small">${esc(m.version)} · ${esc(m.status)} · ${esc(m.registrationStatus)}</p><p class="small">Пакет: <code>${esc(m.sourcePackage)}</code></p><p class="small"><a href="https://github.com/sweetlanaz1508-del/slovo/tree/work/subject-library-literature/${esc(m.repositoryPath)}" target="_blank" rel="noopener">Открыть модуль, код, документацию и тесты</a> · <a href="https://github.com/sweetlanaz1508-del/slovo/blob/work/subject-library-literature/${esc(m.patchPath)}" target="_blank" rel="noopener">Открыть патч регистрации</a></p>${m.normativeWarning ? `<p class="small bs-warn">${esc(m.normativeWarning)}</p>` : ''}</article>`).join('')}</div>` : ''}
      ${patchRows.length ? `<h2 class="bs-h">Порядок регистрации патчей</h2><div class="card"><p class="small">Пакеты сохранены, но патчи ещё не применены к центральному реестру. Порядок зависимостей нельзя менять.</p><ol>${patchRows.map((p) => `<li><b>${esc(p.contentCode)} · ${esc(p.title)}</b> — ${esc(p.version)} · ${esc(p.status)}<br><span class="small">Зависимости: ${esc(p.requiresPriorCodes.length ? p.requiresPriorCodes.join(' → ') : 'нет')}</span><br><a href="https://github.com/sweetlanaz1508-del/slovo/blob/work/subject-library-literature/${esc(p.patchPath)}" target="_blank" rel="noopener">Открыть патч и валидатор</a></li>`).join('')}</ol>${d.patchSequenceStatus ? `<p class="small">Базовый индекс v${esc(d.patchSequenceStatus.baseIndexVersion)}: ${d.patchSequenceStatus.baseIndexRegisteredDraftModules} зарегистрированных черновых модулей. После последовательной валидации всех патчей ожидается ${d.patchSequenceStatus.expectedAfterAllPatches.registeredDraftModules}, но пока это плановый итог, не применённое состояние.</p>` : ''}</div>` : ''}
      ${supplementalModules.length ? `<h2 class="bs-h">Дополнительные тематические маршруты</h2><div class="bs-topics">${supplementalModules.map((m) => `<article class="card bs-topic"><h3>${esc(m.title)}</h3><p class="small">${esc(m.status)} · ${esc(m.registryStatus)}</p><p class="small">${esc(m.note || '')}</p><p class="small"><a href="https://github.com/sweetlanaz1508-del/slovo/tree/work/subject-library-literature/${esc(m.repositoryPath)}" target="_blank" rel="noopener">Открыть пакет</a></p></article>`).join('')}</div>` : ''}
      ${supportTools.length ? `<h2 class="bs-h">Сквозные инструменты преподавателя</h2><div class="bs-topics">${supportTools.map((m) => `<article class="card bs-topic"><h3>${esc(m.title)}</h3><p class="small">Версия ${esc(m.version)} · ${esc(m.status)}</p><p class="small">${esc(m.note || '')}</p><p class="small"><a href="https://github.com/sweetlanaz1508-del/slovo/tree/work/subject-library-literature/${esc(m.repositoryPath)}" target="_blank" rel="noopener">Открыть пакет</a></p></article>`).join('')}</div>` : ''}
      ${history.length ? `<details class="card bs-unit"><summary><b>Исторические версии и архивные пакеты · ${history.length}</b></summary><ul>${history.map((m) => `<li>${esc(m.name || 'Индекс покрытия литературы')} · ${esc(m.version)} · ${esc(m.status)} — <a href="https://github.com/sweetlanaz1508-del/slovo/tree/work/subject-library-literature/${esc(m.repositoryPath)}" target="_blank" rel="noopener">открыть архив</a></li>`).join('')}</ul></details>` : ''}
      ${otherGroups.length ? `<h2 class="bs-h">Смежные и сквозные модули</h2>${otherGroups.map(([title, group]) => `<div class="card"><h3>${esc(title)}</h3><ul>${Object.entries(group).map(([key,item]) => `<li><b>${esc(item.title || key)}</b> · ${esc(item.status || 'DRAFT')}</li>`).join('')}</ul></div>`).join('')}` : ''}
      ${d.caution ? `<div class="card bs-boundary"><b>Методическое предостережение.</b> ${esc(d.caution)}</div>` : ''}
      ${d.auditNotes ? `<h2 class="bs-h">Открытые ограничения</h2><div class="card"><ul>${d.auditNotes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
      ${d.openTasks ? `<h2 class="bs-h">Что требуется завершить</h2><div class="card"><ul>${d.openTasks.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
      <p class="small bs-note">Перенос архивной карты не означает экспертную проверку, утверждение или готовность всех материалов к занятиям. Статусы источников и модулей сохраняются как в исходном реестре.</p>
    </div>`;
    view.querySelector('#bs-back').onclick = async () => {
      const ov = await api(`/api/base/overview?${qs({ subject: f.subject })}`);
      renderDirection(ov);
    };
  }

  async function renderSection(id, ov) {
    ov = ov || await api(`/api/base/overview?${qs({ subject: f.subject })}`);
    const sec = id ? ov.sections.find((s) => s.id === id) : { title: f.block === 'vpr' ? `ВПР · ${f.grade} класс` : `Олимпиадный уровень · ${f.grade} класс`, hint: f.block === 'vpr' ? 'Материалы Всероссийских проверочных работ' : 'Отдельный блок для углублённой работы' };
    const list = await api(`/api/base/catalog?${qs({ subject: f.subject, section: id, q: f.q, grade: f.grade, exam: f.exam, block: f.block })}`);
    view.innerHTML = `<div class="bs">
      <div class="page-head"><div><button class="btn sm" id="bs-back">← Учебная база</button><h1 class="page-title" style="margin-top:8px">${esc(sec.title)}</h1><p class="page-sub">${esc(sec.hint)}</p></div></div>
      ${filtersHtml()}
      ${id === 'curriculum' ? '<p class="small bs-note">Здесь показаны темы, которые уже есть в платформе. Утверждённое тематическое планирование 1–11 классов и направлений ОГЭ/ЕГЭ придёт отдельным проверенным пакетом.</p>' : ''}
      ${list.length ? `<div class="bs-list">${list.map(itemRow).join('')}</div>` : `<div class="empty">В этом разделе пока нет материалов${f.q || f.grade || f.exam ? ' по выбранным условиям' : '. Они появятся после передачи проверенной методической базы'}.</div>`}
    </div>`;
    view.querySelector('#bs-back').onclick = () => { f.block = ''; renderBase(); };
    bindFilters(() => renderSection(id, ov));
    bindItems();
  }

  async function renderItem(type, id) {
    let it;
    try { it = await api(`/api/base/item/${type}/${encodeURIComponent(id)}`); } catch (e) { toast(e.message); return; }
    pushRecent(it);
    const sec = it.section ? (await api(`/api/base/overview?${qs({ subject: f.subject })}`)).sections.find((s) => s.id === it.section) : null;
    const set = it.topic && type !== 'topic' ? await api(`/api/base/topic-set?${qs({ subject: f.subject, grade: it.gradeMin, topic: it.topic })}`).catch(() => null) : null;
    const rel = set ? set.sections.flatMap((s) => s.items.map((x) => ({ ...x, secTitle: s.title }))).filter((x) => x.key !== it.key) : [];
    const sf = it.sourceFull;
    view.innerHTML = `<div class="bs">
      <div class="page-head"><div><button class="btn sm" id="bs-back">← ${sec ? esc(sec.title) : 'Учебная база'}</button><h1 class="page-title" style="margin-top:8px">${esc(it.title)}</h1>
      <p class="page-sub">${esc(it.grades)} кл. · ${esc(it.purpose || '')}${it.topic && type !== 'topic' ? ` · тема: ${esc(it.topic)}` : ''} ${statusPill(it.status)}</p></div></div>
      <div class="card bs-body">
        ${it.skills && type === 'topic' ? `<div class="ai-label">Умения по теме</div>${it.skills.length ? `<ul>${it.skills.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : '<p class="small">К теме пока не привязаны умения.</p>'}` : ''}
        ${it.content ? `<div class="bs-text">${esc(it.content).replace(/\n/g, '<br>')}</div>` : ''}
        ${it.url ? `<p><a href="${esc(it.url)}" target="_blank" rel="noopener">Открыть ссылку</a></p>` : ''}
        ${it.reviewNote ? `<p class="small">Заметка проверки: ${esc(it.reviewNote)}</p>` : ''}
        ${it.status === 'pending' || it.status === 'draft' ? '<p class="small bs-warn">Материал ещё не прошёл проверку: ИИ не использует его при подборе.</p>' : ''}
        <div class="ai-label">Источник</div>
        ${it.source ? `<p class="small">${esc([it.source.authors, it.source.title, it.source.edition, it.source.year && `${it.source.year} г.`, it.source.location].filter(Boolean).join(', '))}${sf ? `<br>${esc([sf.publisher, sf.place, sf.isbn && `ISBN ${sf.isbn}`].filter(Boolean).join(', '))}` : ''}</p>` : '<p class="small">Источник не указан.</p>'}
      </div>
      ${rel.length ? `<h2 class="bs-h">Подборка по теме</h2><div class="bs-list">${rel.map((x) => `<div class="bs-rel"><span class="small">${esc(x.secTitle)}</span>${itemRow(x)}</div>`).join('')}</div>` : ''}
    </div>`;
    view.querySelector('#bs-back').onclick = () => (it.section ? renderSection(it.section) : renderBase());
    bindItems();
  }

  return { renderBase };
}
