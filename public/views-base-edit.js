// Редактор учебной базы: класс → тема → правила и упражнения. Правка сохраняется сразу в ту же базу, которую видят ученики.
export function createBaseEditView(ctx) {
  const { api, esc, view, toast } = ctx;
  const st = { grade: 5, topic: null, open: null, sure: null, back: null };
  const LV = [['basic', 'Базовый'], ['advanced', 'Усложнённый'], ['olympiad', 'Олимпиадный']];
  const opt = (v, t, cur) => `<option value="${esc(v)}" ${String(cur) === String(v) ? 'selected' : ''}>${esc(t)}</option>`;

  async function render(o = {}) {
    if (o.grade) st.grade = Number(o.grade);
    if (o.topic !== undefined) st.topic = o.topic;
    if (o.back) st.back = o.back;
    if (o.grade && o.topic === undefined) st.topic = null;
    st.open = null; st.sure = null;
    await paint();
  }

  async function paint() {
    view.innerHTML = '<div class="empty">Загружаю…</div>';
    let plan; let sums;
    try { [plan, sums] = await Promise.all([api(`/api/base/plan/${st.grade}`), api(`/api/admin/base-edit/${st.grade}`).catch(() => [])]); }
    catch (e) { view.innerHTML = `<div class="empty">${esc(e.message || 'Не удалось загрузить класс')}</div>`; return; }
    const cnt = Object.fromEntries(sums.map((x) => [x.n, x]));
    if (st.topic == null && plan.topics[0]) st.topic = plan.topics[0].n;
    const topicList = plan.topics.map((t) => {
      const c = cnt[t.n] || { rules: 0, exercises: 0 };
      return `<button class="be-t ${t.n === st.topic ? 'on' : ''}" data-t="${t.n}"><b>${t.n}.</b> ${esc(t.title)}<span class="small">правил: ${c.rules} · упражнений: ${c.exercises}</span></button>`;
    }).join('');
    view.innerHTML = `
      <div class="page-head"><div><h1 class="page-title">Правка учебной базы</h1>
        <p class="page-sub">Выберите класс и тему, затем нажмите «Править» у нужного правила или упражнения. Изменения сохраняются сразу — ученики увидят их при следующем открытии темы.</p></div>
        <div class="toolbar" style="margin:0">${st.back ? '<button class="btn" id="be-back">← Назад</button>' : ''}<button class="btn" id="be-up">Загрузить новые материалы</button></div></div>
      <div class="be-grades" role="tablist" aria-label="Класс">${[1,2,3,4,5,6,7,8,9,10,11].map((g) => `<button class="btn sm ${g === st.grade ? 'primary' : ''}" data-g="${g}">${g} класс</button>`).join('')}</div>
      <div class="be-grid"><nav class="be-topics" aria-label="Темы ${st.grade} класса"><h2 class="be-h">Темы · ${st.grade} класс</h2>${topicList || '<p class="small">В этом классе пока нет тем.</p>'}</nav>
      <div class="be-main" id="be-main"><div class="empty">Загружаю тему…</div></div></div>`;
    const $ = (q) => view.querySelector(q);
    view.querySelectorAll('[data-g]').forEach((b) => { b.onclick = () => { st.grade = Number(b.dataset.g); st.topic = null; paint(); }; });
    view.querySelectorAll('[data-t]').forEach((b) => { b.onclick = () => { st.topic = Number(b.dataset.t); st.open = null; st.sure = null; paint(); }; });
    const bk = $('#be-back'); if (bk) bk.onclick = () => st.back();
    $('#be-up').onclick = () => { if (ctx.adminUpload) ctx.adminUpload(); else toast('Откройте «Администрирование» → «Загрузить материалы»'); };
    if (st.topic != null) await paintTopic(plan);
  }

  async function paintTopic(plan) {
    const main = view.querySelector('#be-main');
    let d;
    try { d = await api(`/api/admin/base-edit/${st.grade}/${st.topic}`); } catch (e) { main.innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; }
    const tp = plan.topics.find((t) => t.n === st.topic);
    const card = (kind, x, total) => {
      const key = `${kind}:${x.i}`;
      const isOpen = st.open === key;
      const title = kind === 'rules' ? x.title : `${x.kind} — ${x.instr}`;
      const sub = kind === 'rules' ? esc(x.text.slice(0, 140)) + (x.text.length > 140 ? '…' : '') : `${x.items.length} примеров${x.answers.length ? ', есть ответы' : ', без ответов'} · ${(LV.find((l) => l[0] === x.levelId) || [0, ''])[1]}`;
      const del = st.sure === key;
      return `<article class="card be-i ${isOpen ? 'open' : ''}"><div class="be-row"><div class="be-tt"><b>${x.i + 1}. ${esc(title)}</b><div class="small">${sub}</div></div>
        <div class="be-b"><button class="btn sm" data-mv="${key}" data-dir="up" aria-label="Поднять выше" ${x.i === 0 ? 'disabled' : ''}>↑</button><button class="btn sm" data-mv="${key}" data-dir="down" aria-label="Опустить ниже" ${x.i === total - 1 ? 'disabled' : ''}>↓</button>
        <button class="btn sm primary" data-ed="${key}">${isOpen ? 'Закрыть' : 'Править'}</button><button class="btn sm ${del ? 'danger' : ''}" data-rm="${key}">${del ? 'Да, удалить' : 'Удалить'}</button></div></div>
        ${isOpen ? form(kind, x) : ''}</article>`;
    };
    const form = (kind, x) => kind === 'rules' ? `<div class="be-f" data-form="${kind}:${x.i}">
        <label class="ad-l">Название правила<input class="input" data-f="title" value="${esc(x.title)}" /></label>
        <label class="ad-l">Текст правила<textarea class="input" data-f="text" rows="7">${esc(x.text)}</textarea></label>
        <label class="ad-l">Примеры<input class="input" data-f="example" value="${esc(x.example)}" /></label>
        <label class="ad-l">Как запомнить (необязательно)<input class="input" data-f="trick" value="${esc(x.trick)}" /></label>
        <label class="ad-l">Источник (книга, параграф)<input class="input" data-f="src" value="${esc(x.src)}" /></label>
        <div class="ad-act"><button class="btn primary" data-save="${kind}:${x.i}">Сохранить</button> <button class="btn" data-cancel>Отмена</button></div></div>`
      : `<div class="be-f" data-form="${kind}:${x.i}">
        <div class="ad-form"><label>Тип упражнения<input class="input" data-f="kind" value="${esc(x.kind)}" placeholder="Например: Вставь букву" /></label>
        <label>Уровень<select class="input" data-f="levelId">${LV.map(([k, n]) => opt(k, n, x.levelId)).join('')}</select></label></div>
        <label class="ad-l">Задание ученику<input class="input" data-f="instr" value="${esc(x.instr)}" placeholder="Например: Вставь пропущенную букву и запиши слово" /></label>
        <label class="ad-l">Примеры (каждый с новой строки)<textarea class="input" data-f="items" rows="7">${esc((x.items || []).join('\n'))}</textarea></label>
        <label class="ad-l">Правильные ответы (по одному на строку, в том же порядке, что и примеры)<textarea class="input" data-f="answers" rows="5">${esc((x.answers || []).join('\n'))}</textarea></label>
        <p class="small">Если ответы указаны, платформа сама проверит работу ученика. Если оставить пустым — ученик проверит себя сам, а ты увидишь его ответ.</p>
        <label class="ad-l">Источник (книга, параграф)<input class="input" data-f="src" value="${esc(x.src)}" /></label>
        <div class="ad-act"><button class="btn primary" data-save="${kind}:${x.i}">Сохранить</button> <button class="btn" data-cancel>Отмена</button></div></div>`;
    const blank = { rules: { i: 'new', title: '', text: '', example: '', trick: '', src: '' }, exercises: { i: 'new', kind: '', levelId: 'basic', instr: '', items: [], answers: [], src: '' } };
    const newCard = (kind) => st.open === `${kind}:new` ? `<article class="card be-i open"><div class="be-row"><div class="be-tt"><b>${kind === 'rules' ? 'Новое правило' : 'Новое упражнение'}</b></div></div>${form(kind, blank[kind])}</article>` : '';
    main.innerHTML = `<h2 class="be-h">${st.topic}. ${esc(tp ? tp.title : '')}</h2>
      <section><div class="be-sh"><h3>Правила · ${d.rules.length}</h3><button class="btn sm" data-add="rules">+ Добавить правило</button></div>${newCard('rules')}${d.rules.map((x) => card('rules', x, d.rules.length)).join('') || '<p class="small">Правил в теме пока нет.</p>'}</section>
      <section><div class="be-sh"><h3>Упражнения · ${d.exercises.length}</h3><button class="btn sm" data-add="exercises">+ Добавить упражнение</button></div>${newCard('exercises')}${d.exercises.map((x) => card('exercises', x, d.exercises.length)).join('') || '<p class="small">Упражнений в теме пока нет.</p>'}</section>`;
    const again = () => paintTopic(plan);
    const split = (k) => k.split(':');
    main.querySelectorAll('[data-add]').forEach((b) => { b.onclick = () => { st.open = `${b.dataset.add}:new`; again(); }; });
    main.querySelectorAll('[data-ed]').forEach((b) => { b.onclick = () => { st.open = st.open === b.dataset.ed ? null : b.dataset.ed; st.sure = null; again(); }; });
    main.querySelectorAll('[data-cancel]').forEach((b) => { b.onclick = () => { st.open = null; again(); }; });
    main.querySelectorAll('[data-rm]').forEach((b) => { b.onclick = async () => {
      if (st.sure !== b.dataset.rm) { st.sure = b.dataset.rm; again(); return; }
      const [k, i] = split(b.dataset.rm); st.sure = null;
      try { await api(`/api/admin/base-edit/${st.grade}/${st.topic}/${k}/${i}`, { method: 'DELETE' }); toast('Удалено'); st.open = null; paint(); } catch (e) { toast(e.message); }
    }; });
    main.querySelectorAll('[data-mv]').forEach((b) => { b.onclick = async () => {
      const [k, i] = split(b.dataset.mv);
      try { await api(`/api/admin/base-edit/${st.grade}/${st.topic}/${k}/${i}/move`, { method: 'POST', body: { dir: b.dataset.dir } }); st.open = null; again(); } catch (e) { toast(e.message); }
    }; });
    main.querySelectorAll('[data-save]').forEach((b) => { b.onclick = async () => {
      const [k, i] = split(b.dataset.save);
      const body = {}; main.querySelectorAll(`[data-form="${b.dataset.save}"] [data-f]`).forEach((f) => { body[f.dataset.f] = f.value; });
      try { await api(`/api/admin/base-edit/${st.grade}/${st.topic}/${k}/${i}`, { method: 'PUT', body }); toast('Сохранено'); st.open = null; paint(); } catch (e) { toast(e.message || 'Не удалось сохранить'); }
    }; });
  }
  return { render };
}
