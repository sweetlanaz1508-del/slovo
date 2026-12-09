// Учебная база: шесть разделов, поиск, классы 1–11, режимы ОГЭ/ЕГЭ. Содержимого сама не создаёт:
// показывает только то, что уже есть в платформе (проверенные фрагменты источников, темы, личные материалы).

const STATUS = { approved: ['проверено', 'ok'], pending: ['ждёт проверки', 'warn'], rejected: ['отклонено', 'danger'], draft: ['черновик', 'muted'], frame: ['тема программы', 'muted'] };
const EXAM = { '': 'Все материалы', oge: 'ОГЭ', ege: 'ЕГЭ' };
// Состав самостоятельного экзаменационного направления (из ТЗ). Это перечень того, что должно появиться, а не готовые материалы.
const EXAM_PARTS = ['Структура по актуальному кодификатору ФИПИ', 'Карта экзаменационных тем и проверяемых навыков', 'Связь заданий со школьными темами', 'Теория, правила и упражнения', 'Разборы заданий и способов решения', 'Критерии оценивания', 'Подготовка к письменной части', 'Тематические тренировки и комплексные варианты', 'Диагностика: стартовая, тематическая, формирующая, итоговая', 'Анализ ошибок, коррекция пробелов, повторная проверка', 'Отслеживание готовности к экзамену'];
const BASE_SECTIONS_UI = [];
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
const memoHtml = (m, esc) => {
  if (m.kind === 'table') return `<section class="memo memo-table"><h5>${esc(m.title)}</h5>${m.intro ? `<p class="small">${esc(m.intro)}</p>` : ''}<div class="memo-scroll"><table class="memo-t"><thead><tr>${m.head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${m.rows.map((r) => `<tr tabindex="0">${r.map((c, i) => `<td${i === 0 ? ' class="memo-k"' : ''}>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${m.tip ? `<p class="memo-tip">${esc(m.tip)}</p>` : ''}</section>`;
  const hasEx = (m.steps || []).some((x) => x.ex);
  return `<section class="memo memo-steps-wrap"><h5>${esc(m.title)}</h5>${m.intro ? `<p class="small">${esc(m.intro)}</p>` : ''}<ol class="memo-steps">${(m.steps || []).map((x, i) => `<li class="memo-step" tabindex="0" role="checkbox" aria-checked="false"><span class="memo-n">${i + 1}</span><div><b>${esc(x.t)}</b><p>${esc(x.d)}</p>${x.ex ? `<p class="memo-ex" hidden><i>Пример:</i> ${esc(x.ex)}</p>` : ''}</div></li>`).join('')}</ol><div class="memo-bar"><span class="small memo-prog">Выполнено 0 из ${(m.steps || []).length}</span>${hasEx ? ' <button class="btn sm" data-memo-ex>Показать примеры</button>' : ''}${m.example ? ' <button class="btn sm" data-memo-all>Готовый разбор</button>' : ''}</div>${m.example ? `<p class="memo-done" hidden><b>Готовый разбор:</b> ${esc(m.example)}</p>` : ''}${m.tip ? `<p class="memo-tip">${esc(m.tip)}</p>` : ''}</section>`;
};
const bindVariants = (root, grade, api, esc, toast) => {
  root.querySelectorAll('.bs-var').forEach((box) => {
    const out = box.querySelector('.bs-var-out');
    const run = async () => {
      const q = `grade=${grade}&topic=${box.dataset.topic}&level=${box.querySelector('[data-var-lv]').value}&n=${box.querySelector('[data-var-n]').value}`;
      let v; try { v = await api(`/api/base/variant?${q}`); } catch (e) { toast(e.message || 'Не удалось собрать вариант'); return; }
      let last = ''; v.items.forEach((x) => { /* группы по заданию */ });
      const body = v.items.map((x) => { const h = x.instr !== last ? `<h6 class="memo-instr">${esc(x.instr)}</h6>` : ''; last = x.instr; return `${h}<p class="memo-q"><b>${x.num}.</b> ${esc(x.item)}</p>`; }).join('');
      out.innerHTML = `<section class="memo"><h5>Контрольный вариант · ${v.count} заданий <span class="small">(№ ${v.seed})</span></h5><div class="memo-var-body">${body}</div><p class="small">${esc(v.scoring)}</p><div class="memo-bar"><button class="btn sm" data-var-again>Другой вариант</button> <button class="btn sm" data-var-key>Показать ключ</button> <button class="btn sm" data-var-copy>Копировать</button></div><div class="memo-done" hidden>${v.key.map((k) => `<p><b>${k.num}.</b> ${esc(k.answer)}</p>`).join('')}</div></section>`;
      out.querySelector('[data-var-again]').onclick = run;
      out.querySelector('[data-var-key]').onclick = (e) => { const d = out.querySelector('.memo-done'); d.hidden = !d.hidden; e.target.textContent = d.hidden ? 'Показать ключ' : 'Скрыть ключ'; };
      out.querySelector('[data-var-copy]').onclick = async () => { const text = `Контрольный вариант № ${v.seed}\n` + v.items.map((x) => `${x.num}. ${x.item}`).join('\n'); try { await navigator.clipboard.writeText(text); toast('Вариант скопирован'); } catch { toast('Выделите текст и скопируйте вручную'); } };
    };
    box.querySelector('[data-var]').onclick = run;
  });
};
const bindMemos = (root) => {
  root.querySelectorAll('.memo-steps-wrap').forEach((box) => {
    const steps = [...box.querySelectorAll('.memo-step')]; const prog = box.querySelector('.memo-prog');
    const upd = () => { const n = steps.filter((x) => x.classList.contains('done')).length; if (prog) prog.textContent = `Выполнено ${n} из ${steps.length}`; };
    steps.forEach((li) => { const t = () => { li.classList.toggle('done'); li.setAttribute('aria-checked', li.classList.contains('done')); upd(); }; li.onclick = t; li.onkeydown = (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); t(); } }; });
    const ex = box.querySelector('[data-memo-ex]'); if (ex) ex.onclick = () => { const show = ex.dataset.on !== '1'; ex.dataset.on = show ? '1' : '0'; ex.textContent = show ? 'Скрыть примеры' : 'Показать примеры'; box.querySelectorAll('.memo-ex').forEach((p) => { p.hidden = !show; }); };
    const all = box.querySelector('[data-memo-all]'); if (all) all.onclick = () => { const d = box.querySelector('.memo-done'); d.hidden = !d.hidden; all.textContent = d.hidden ? 'Готовый разбор' : 'Скрыть разбор'; };
  });
  root.querySelectorAll('.memo-t tbody tr').forEach((tr) => { const t = () => tr.classList.toggle('on'); tr.onclick = t; tr.onkeydown = (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); t(); } }; });
};
const topicMaterials = (m, n, esc) => {
  const t = m && (m.topics || []).find((x) => x.n === n);
  if (!t) return '';
  const tag = (v, m, o) => (o === 'slovo-original' ? '<span class="small">· авторское SLOVO, ждёт проверки преподавателем</span>' : m ? '<span class="small">· загружено вручную</span>' : v ? '<span class="small">· дословно из источника</span>' : '<span class="small bs-draft">· пересказ ИИ, не проверено</span>');
  const rules = (t.rules || []).map((r) => `<div class="bs-rule"><h5>${esc(r.title)} ${tag(r.verbatim, r.manual, r.sourceType)}</h5><p>${esc(r.text)}</p>${r.example ? `<p class="small"><i>Примеры:</i> ${esc(r.example)}</p>` : ''}<p class="small">Источник: ${esc(r.src)}</p></div>`).join('');
  const ex = (t.exercises || []).map((e, i) => `<details class="bs-unit bs-ex-i" data-lv="${esc(e.levelId || '')}" data-pf="${esc(e.profile || '')}"><summary><b>${i + 1}. ${esc(e.kind)}</b> <span class="small">${esc(e.level || '')}${e.profile ? ` · для ${{ weak: 'слабого', mid: 'среднего', strong: 'сильного' }[e.profile] || ''}` : ''}</span> ${tag(e.verbatim, e.manual, e.sourceType)}</summary><p>${esc(e.instr)}</p><ol>${e.items.map((x) => `<li>${esc(x)}</li>`).join('')}</ol><details><summary class="small">Ответы</summary><ol>${e.answers.map((x) => `<li>${esc(x)}</li>`).join('')}</ol></details><p class="small">Источник: ${esc(e.src)}</p></details>`).join('');
  const memos = (t.memos || []).length ? `<details class="bs-unit" open><summary><b>Памятки</b> <span class="small">${t.memos.length}</span></summary>${t.memos.map((x) => memoHtml(x, esc)).join('')}</details>` : '';
  return `${memos}${rules ? `<details class="bs-unit"><summary><b>Правила</b> <span class="small">${t.rules.length}</span></summary>${rules}</details>` : ''}${ex ? `<details class="bs-unit"><summary><b>Упражнения</b> <span class="small">${t.exercises.length}</span></summary><div class="bs-var" data-topic="${t.n}"><button class="btn sm primary" data-var>Собрать контрольный вариант</button> <select class="input" data-var-lv aria-label="Уровень варианта"><option value="">Любой уровень</option><option value="basic">Базовый</option><option value="advanced">Усложнённый</option><option value="olympiad">Олимпиадный</option></select> <select class="input" data-var-n aria-label="Число заданий"><option>6</option><option selected>10</option><option>15</option><option>20</option></select><div class="bs-var-out"></div></div><div class="bs-chips bs-lvf" role="group" aria-label="Уровень и для кого">${[['', 'Все'], ['basic', 'Базовый'], ['advanced', 'Усложнённый'], ['olympiad', 'Олимпиадный']].map(([k, n]) => `<button class="btn sm ${k === '' ? 'primary' : ''}" data-lvf="${k}">${n}</button>`).join('')}<select class="input" data-pff aria-label="Для ученика"><option value="">Для любого ученика</option><option value="weak">Для слабого</option><option value="mid">Для среднего</option><option value="strong">Для сильного</option></select></div>${ex}</details>` : ''}`;
};
const manualBlock = (m, esc) => {
  const l = (m && m.manual) || [];
  if (!l.length) return '';
  return `<h2 class="bs-h">Загружено вручную</h2><p class="small">Материалы без привязки к теме.</p><div class="card">${l.map((e, i) => e.isRule ? `<div class="bs-rule"><h5>${esc(e.title)}</h5><p>${esc(e.text)}</p>${e.example ? `<p class="small"><i>Примеры:</i> ${esc(e.example)}</p>` : ''}<p class="small">Источник: ${esc(e.src)}</p></div>` : `<details class="bs-unit"><summary><b>${i + 1}. ${esc(e.kind)}</b></summary>${e.instr ? `<p>${esc(e.instr)}</p>` : ''}<ol>${e.items.map((x) => `<li>${esc(x)}</li>`).join('')}</ol><p class="small">Источник: ${esc(e.src)}</p></details>`).join('')}</div>`;
};
const olympBlock = (o, esc) => {
  if (!o) return '';
  const tasks = o.tasks.map((e, i) => `<details class="bs-unit"><summary><b>${i + 1}. ${esc(e.kind)}</b> <span class="small bs-draft">· составлено ИИ</span></summary><p>${esc(e.instr)}</p><ol>${e.items.map((x) => `<li>${esc(x)}</li>`).join('')}</ol><details><summary class="small">Ответы</summary><ol>${e.answers.map((x) => `<li>${esc(x)}</li>`).join('')}</ol></details></details>`).join('');
  return `<h2 class="bs-h">Олимпиадный блок</h2><p class="small">${esc(o.intro)}</p><p class="small bs-draft">${esc(o.status)}</p><div class="card">${tasks}<p class="small">${o.sources.filter((s) => true).map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a> · ${esc(s.grades)} кл.`).join('<br>')}</p></div>`;
};
const examMap = (m, esc) => `<h2 class="bs-h">Разбор заданий</h2><p class="small bs-draft">${esc(m.status)}</p>${Object.keys(m.tasks).map((n) => { const t = m.tasks[n]; return `<details class="card bs-unit"><summary><b>Задание ${esc(n)}</b> <span class="small">${esc(t.what)}</span></summary><h4>Опора из школьной программы</h4><ul>${t.school.map((x) => `<li>${x[0]} класс — ${esc(x[2])}</li>`).join('')}</ul><h4>Как решать</h4><ol>${t.algo.map((a) => `<li>${esc(a)}</li>`).join('')}</ol><h4>Типичные ловушки</h4><ul>${t.traps.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>${t.check ? `<p class="small">${esc(t.check)}</p>` : ''}</details>`; }).join('')}`;

export function createBaseView(ctx) {
  const { api, esc, view, toast, pill, state } = ctx;
  const f = { grade: '', exam: '', q: '', block: '' };
  const dirOf = () => (f.exam || f.grade || '');
  const setDir = (v) => { f.grade = /^\d+$/.test(v) ? v : ''; f.exam = v === 'oge' || v === 'ege' ? v : ''; };
  const readRecent = () => { try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); } catch { return []; } };
  const pushRecent = (it) => { try { const l = [{ type: it.type, id: it.id, title: it.title }, ...readRecent().filter((x) => !(x.type === it.type && x.id === it.id))].slice(0, 6); localStorage.setItem(RECENT_KEY, JSON.stringify(l)); } catch { /* память браузера недоступна */ } };

  const qs = (o) => Object.entries(o).filter(([, v]) => v !== '' && v != null).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
  const statusPill = (s) => { const [t, tone] = STATUS[s] || STATUS.draft; return `<span class="pill ${tone}">${t}</span>`; };

  function filtersHtml() {
    return `<div class="bs-filters">
      <input class="input" id="bs-q" type="search" placeholder="Поиск по названию, теме, источнику" value="${esc(f.q)}" aria-label="Поиск по Учебной базе" />
      <div class="bs-chips" role="group" aria-label="Направление"><button class="btn sm ${dirOf() === '' ? 'primary' : ''}" data-d="">Все</button>${[1,2,3,4,5,6,7,8,9,10,11].map((g) => `<button class="btn sm ${dirOf() === String(g) ? 'primary' : ''}" data-d="${g}">${g} класс</button>`).join('')}<button class="btn sm ${dirOf() === 'oge' ? 'primary' : ''}" data-d="oge">ОГЭ</button><button class="btn sm ${dirOf() === 'ege' ? 'primary' : ''}" data-d="ege">ЕГЭ</button></div>
    </div>`;
  }
  function bindFilters(redraw) {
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
    const ov = await api('/api/base/overview');
    BASE_SECTIONS_UI.length = 0; BASE_SECTIONS_UI.push(...ov.sections);
    if (dirOf()) return renderDirection(ov);
    const recent = readRecent();
    const total = ov.sections.reduce((s, x) => s + x.count, 0);
    view.innerHTML = `<div class="bs">
      <div class="page-head"><div><h1 class="page-title">Учебная база</h1><p class="page-sub">программа, проверенные источники, справочные и визуальные материалы</p></div></div>
      ${filtersHtml()}
      <div class="bs-grid">${ov.sections.map((s) => `<button class="bs-card" data-sec="${s.id}"><b>${esc(s.title)}</b><span>${esc(s.hint)}</span><em>${s.count ? `${s.count} ${s.count % 10 === 1 && s.count !== 11 ? 'материал' : 'материалов'}` : 'пока пусто'}</em></button>`).join('')}</div>
      ${total === 0 ? `<p class="small bs-note">Материалы в базу поступают только в проверенном виде и с указанием источника. Пока они не переданы, разделы пустые: примеры и упражнения «для вида» платформа не создаёт.</p>` : ''}
      ${f.q || f.grade || f.exam ? '<div id="bs-res"></div>' : ''}
      ${recent.length ? `<h2 class="bs-h">Недавно открывали</h2><div class="bs-recent">${recent.map((r) => `<button class="btn sm" data-open="${r.type}:${r.id}">${esc(r.title)}</button>`).join('')}</div>` : ''}
      <h2 class="bs-h">Внутри базы</h2>
      <div class="bs-tools">
        <button class="btn" data-tool="methodic">Источники и фрагменты</button>
        <button class="btn" data-tool="library">Личные материалы${ov.unassigned ? ` · без раздела: ${ov.unassigned}` : ''}</button>
        <button class="btn" data-tool="intellect">Навыки и повторение</button>
      </div></div>`;
    const redraw = () => renderBase();
    bindFilters(redraw);
    view.querySelectorAll('[data-sec]').forEach((b) => { b.onclick = () => renderSection(b.dataset.sec, ov); });
    view.querySelectorAll('[data-tool]').forEach((b) => { b.onclick = () => ctx.navigate(b.dataset.tool); });
    bindItems();
    if (f.q || f.grade || f.exam) {
      const list = await api(`/api/base/catalog?${qs({ q: f.q, grade: f.grade, exam: f.exam })}`);
      view.querySelector('#bs-res').innerHTML = `<h2 class="bs-h">Найдено: ${list.length}</h2>${list.length ? `<div class="bs-list">${list.map(itemRow).join('')}</div>` : '<p class="small">По этим условиям материалов нет.</p>'}`;
      bindItems();
    }
  }

  const cnt = (n) => (n ? `${n} ${n % 10 === 1 && n !== 11 ? 'материал' : n % 10 >= 2 && n % 10 <= 4 && (n < 10 || n > 20) ? 'материала' : 'материалов'}` : 'пока пусто');

  // Страница направления: класс (1–11) или ОГЭ/ЕГЭ.
  async function renderDirection(ov) {
    const isExam = !!f.exam; const g = Number(f.grade);
    const items = await api(`/api/base/catalog?${qs({ grade: f.grade, exam: f.exam, q: f.q })}`);
    const by = (id) => items.filter((i) => i.section === id).length;
    const title = isExam ? (f.exam === 'oge' ? 'ОГЭ' : 'ЕГЭ') : `${g} класс`;
    const hasPlan = !isExam && ov.plans.includes(g);
    const vpr = !isExam && ov.vprGrades.includes(g);
    const nVpr = vpr ? (await api(`/api/base/catalog?${qs({ grade: f.grade, block: 'vpr' })}`)).length : 0;
    let exam = null; if (isExam) { try { exam = await api(`/api/base/exam/${f.exam}`); } catch { exam = null; } }
    const nOl = isExam ? 0 : (await api(`/api/base/catalog?${qs({ grade: f.grade, block: 'olymp' })}`)).length;
    view.innerHTML = `<div class="bs">
      <div class="page-head"><div><button class="btn sm" id="bs-back">← Учебная база</button><h1 class="page-title" style="margin-top:8px">${esc(title)}</h1><p class="page-sub">${isExam ? 'самостоятельное экзаменационное направление, опирается на школьную базу' : 'класс → тема → что знать и уметь → теория → упражнения → разборы → справочники'}</p></div></div>
      ${filtersHtml()}
      <div class="bs-grid">${BASE_SECTIONS_UI.map((s) => `<button class="bs-card" data-sec="${s.id}"><b>${esc(s.title)}</b><span>${esc(s.hint)}</span><em>${s.id === 'curriculum' && hasPlan ? 'тематический план' : cnt(by(s.id))}</em></button>`).join('')}</div>
      ${vpr ? `<h2 class="bs-h">ВПР</h2><div class="bs-grid"><button class="bs-card" data-blk="vpr"><b>ВПР · ${g} класс</b><span>Материалы Всероссийских проверочных работ</span><em>${cnt(nVpr)}</em></button></div>` : ''}
      ${exam ? `<h2 class="bs-h">Официальные сведения ФИПИ · ${exam.year}</h2><div class="card bs-boundary"><ul>${exam.facts.map((x) => `<li>${esc(x)}</li>`).join('')}${(exam.also || []).map((x) => `<li>${esc(x)}</li>`).join('')}</ul><p class="small">Проверено ${esc(exam.checked)}. ${esc(exam.status)}</p><p class="small">${exam.sources.map((x) => `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)}</a>`).join('<br>')}</p></div>${exam.structure ? examStructure(exam.structure, esc) : ''}${exam.map ? examMap(exam.map, esc) : ''}${exam.demo ? examDemo(exam.demo, esc) : ''}${exam.criteria ? examCriteria(exam.criteria, esc) : ''}` : ''}
      ${isExam ? `<h2 class="bs-h">Состав направления</h2><ul class="bs-parts">${EXAM_PARTS.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><p class="small bs-note">Номера заданий и баллы внесены из официальных материалов ФИПИ (кодификатор, спецификация, демоверсия). Критерии, теория и упражнения появятся только из проверенных источников: ничего не придумываем.</p>` : `<h2 class="bs-h">Олимпиадный уровень</h2><div class="bs-grid"><button class="bs-card" data-blk="olymp"><b>Олимпиадный уровень · ${g} класс</b><span>Отдельный блок для углублённой работы; с обязательной программой не смешивается</span><em>${cnt(nOl)}</em></button></div>`}
      ${f.q ? `<h2 class="bs-h">Найдено: ${items.length}</h2>${items.length ? `<div class="bs-list">${items.map(itemRow).join('')}</div>` : '<p class="small">По этому запросу материалов нет.</p>'}` : ''}
    </div>`;
    view.querySelector('#bs-back').onclick = () => { setDir(''); renderBase(); };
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
    let d; try { d = await api(`/api/base/plan/${g}`); } catch (e) { toast(e.message); return; }
    const list = (arr) => `<ul>${arr.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
    const topics = d.topics.map((t) => `<article class="card bs-topic"><h3><span class="bs-n">${t.n}</span> ${esc(t.title)}</h3>
      <div class="bs-kc"><div><h4>Знать</h4>${t.knowList ? list(t.knowList) : `<p>${esc(t.know)}</p>`}</div>
      <div><h4>Уметь</h4>${t.canList ? list(t.canList) : `<p>${esc(t.can || 'в документе не указано')}</p>`}</div></div>${topicMaterials(d.materials, t.n, esc)}</article>`).join('');
    const src = (d.sources || []).map((x) => `<li>${esc(x.replace(/\*\*/g, ''))}</li>`).join('');
    view.innerHTML = `<div class="bs"><div class="page-head"><div><button class="btn sm" id="bs-back">← ${g} класс</button><h1 class="page-title" style="margin-top:8px">Тематическое планирование · ${g} класс</h1>
      <p class="page-sub">Тем: ${d.topics.length}. Без часов и дат: темп и порядок определяет преподаватель.</p></div><div><button class="btn primary" id="bs-open">Открыть темы ученикам ${g} класса</button><p class="small" style="max-width:260px;margin:6px 0 0">Темы появятся в разделе «Мои темы» у учеников этого класса.</p>
        <label class="small" style="display:block;max-width:260px;margin-top:8px"><input type="checkbox" id="bs-drafts"> Показывать ученикам материалы, которые я ещё не проверила</label></div></div>
      <p class="small bs-note">Основа: ${esc(d.normative.title)}${d.normative.url ? ` · <a href="${esc(d.normative.url)}" target="_blank" rel="noopener">документ</a>` : ''}. Тексты тем перенесены из ваших документов без изменений.</p>
      ${d.boundary ? `<div class="card bs-boundary"><b>Граница класса.</b> ${esc(d.boundary)}</div>` : ''}
      <div class="bs-topics">${topics}</div>${olympBlock(d.materials && d.materials.olympiad, esc)}${manualBlock(d.materials, esc)}
      ${(d.units || []).length ? `<h2 class="bs-h">Подробная карта · ${d.units.length} единиц</h2><p class="small">Единицы с содержанием и результатами из вашего документа. Раскройте блок, чтобы увидеть темы.</p>${[...new Set(d.units.map((u) => u.block))].map((b) => `<details class="card bs-unit"><summary><b>${esc(b || 'Без блока')}</b> <span class="small">${d.units.filter((u) => u.block === b).length}</span></summary>${d.units.filter((u) => u.block === b).map((u) => `<article><h4><code>${esc(u.code)}</code> ${esc(u.title)}</h4>${u.content.length ? `<h5>Содержание</h5>${list(u.content)}` : ''}${u.results.length ? `<h5>Результаты</h5>${list(u.results)}` : ''}${u.prereq ? `<p class="small"><b>Предпосылки:</b> ${esc(u.prereq)}</p>` : ''}</article>`).join('')}</details>`).join('')}` : ''}
      ${src ? `<h2 class="bs-h">Источники для наполнения (из плана класса)</h2><ul class="bs-src">${src}</ul>` : ''}
      ${(d.commonSources || []).length ? `<h2 class="bs-h">Общий список источников SLOVO для этого класса</h2>${d.commonSources.map((gr) => `<h3 class="bs-sh">${esc(gr.title)}</h3><ul class="bs-src">${gr.items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`).join('')}` : ''}</div>`;
    view.querySelector('#bs-back').onclick = () => renderBase();
    view.querySelector('#bs-open').onclick = async () => {
      try { const r = await api(`/api/base/plan/${g}/open-topics`, { method: 'POST', body: {} }); toast(r.added ? `Открыто тем: ${r.added}. Всего у учеников ${g} класса: ${r.total}` : `Темы уже открыты (${r.total})`); } catch (e) { toast(e.message || 'Не удалось открыть темы'); }
    };
    const dr = view.querySelector('#bs-drafts');
    api('/api/base/practice-visibility').then((r) => { dr.checked = Boolean(r.showDrafts); }).catch(() => {});
    dr.onchange = async () => { try { await api('/api/base/practice-visibility', { method: 'PUT', body: { showDrafts: dr.checked } }); toast(dr.checked ? 'Ученики видят и непроверенные материалы' : 'Ученики видят только проверенные материалы'); } catch (e) { toast(e.message || 'Не получилось'); dr.checked = !dr.checked; } };
    bindMemos(view);
    bindVariants(view, g, api, esc, toast);
    view.querySelectorAll('.bs-lvf').forEach((box) => {
      const wrap = box.parentElement; let lv = ''; let pf = '';
      const apply = () => {
        wrap.querySelectorAll('.bs-ex-i').forEach((it) => { it.hidden = !((!lv || it.dataset.lv === lv) && (!pf || !it.dataset.pf || it.dataset.pf === pf)); });
        box.querySelectorAll('[data-lvf]').forEach((b) => b.classList.toggle('primary', b.dataset.lvf === lv));
      };
      box.querySelectorAll('[data-lvf]').forEach((b) => { b.onclick = () => { lv = b.dataset.lvf; apply(); }; });
      const sel = box.querySelector('[data-pff]'); if (sel) sel.onchange = () => { pf = sel.value; apply(); };
    });
  }

  async function renderSection(id, ov) {
    ov = ov || await api('/api/base/overview');
    const sec = id ? ov.sections.find((s) => s.id === id) : { title: f.block === 'vpr' ? `ВПР · ${f.grade} класс` : `Олимпиадный уровень · ${f.grade} класс`, hint: f.block === 'vpr' ? 'Материалы Всероссийских проверочных работ' : 'Отдельный блок для углублённой работы' };
    const list = await api(`/api/base/catalog?${qs({ section: id, q: f.q, grade: f.grade, exam: f.exam, block: f.block })}`);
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
    const sec = it.section ? (await api('/api/base/overview')).sections.find((s) => s.id === it.section) : null;
    const set = it.topic && type !== 'topic' ? await api(`/api/base/topic-set?${qs({ grade: it.gradeMin, topic: it.topic })}`).catch(() => null) : null;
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
