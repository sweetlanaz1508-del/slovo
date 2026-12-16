// Администрирование: техническая сводка владельца. Только чтение; правки — в соответствующих разделах.
export function createAdminView(ctx) {
  const { api, esc, view, navigate, toast } = ctx;
  const mb = (b) => (b == null ? '—' : b < 1048576 ? `${Math.round(b / 1024)} КБ` : b < 1073741824 ? `${(b / 1048576).toFixed(1)} МБ` : `${(b / 1073741824).toFixed(1)} ГБ`);
  const dur = (s) => (s < 90 ? `${s} с` : s < 5400 ? `${Math.round(s / 60)} мин` : s < 172800 ? `${Math.round(s / 3600)} ч` : `${Math.round(s / 86400)} дн`);
  const dt = (iso) => { if (!iso) return '—'; const d = new Date(iso); return Number.isNaN(+d) ? '—' : d.toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); };
  const kv = (rows) => `<dl class="ad-kv">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;

  async function renderAdmin() {
    view.innerHTML = '<div class="page-head"><div><h1 class="page-title">Администрирование</h1><p class="page-sub">Загружаю сводку…</p></div></div>';
    let d;
    try { d = await api('/api/admin/overview'); } catch (e) { view.innerHTML = `<div class="page-head"><div><h1 class="page-title">Администрирование</h1><p class="page-sub">Не удалось получить сводку: ${esc(e.message || e)}</p></div></div>`; return; }
    const tot = d.content.grades.reduce((a, g) => ({ topics: a.topics + g.topics, rules: a.rules + g.rules, exercises: a.exercises + g.exercises, olympiad: a.olympiad + g.olympiad }), { topics: 0, rules: 0, exercises: 0, olympiad: 0 });
    const b = d.backups;
    const warn = [];
    if (!b.total) warn.push('Резервных копий нет. Создайте первую в разделе «Резервные копии».');
    else if (!b.verified) warn.push('Ни одна копия не проверена восстановлением.');
    if (d.disk && d.disk.freeBytes < 500 * 1048576) warn.push('Мало свободного места на диске.');
    if (!d.access.codeSet) warn.push('Код доступа не задан.');
    view.innerHTML = `
      <div class="page-head"><div><h1 class="page-title">Администрирование</h1><p class="page-sub">Техническая часть платформы: состояние, данные, учебная база, копии</p></div>
        <div class="toolbar" style="margin:0"><button class="btn primary" id="ad-edit">Править учебную базу</button><button class="btn" id="ad-families">Семьи и подписки</button><button class="btn" id="ad-teacher">Учитель: фразы и вопросы</button><button class="btn" id="ad-upload">Загрузить материалы</button><button class="btn" id="ad-review">Обзор кабинетов</button><button class="btn" id="ad-back">← В кабинет преподавателя</button></div></div>
      ${warn.length ? `<div class="ad-warn" role="status">${warn.map((w) => `<p>${esc(w)}</p>`).join('')}</div>` : '<div class="ad-ok">Всё в порядке: замечаний нет.</div>'}
      <div class="ad-grid">
        <section class="card ad-c"><h2>Платформа</h2>${kv([
          ['Версия', esc(d.app.version)],
          ['Последняя правка', d.app.git ? `${esc(d.app.git.commit)} · ${esc(dt(d.app.git.date))}<br><small>${esc(d.app.git.message)}</small>` : 'нет данных'],
          ['Где запущена', esc(d.access.hosting)],
          ['Работает без перезапуска', esc(dur(d.app.uptimeSec))],
          ['Node.js', esc(d.app.node)],
        ])}</section>
        <section class="card ad-c"><h2>База данных</h2>${kv([
          ['Размер', mb(d.db.sizeBytes)],
          ['Ученики', d.db.rows.students ?? '—'], ['Занятия', d.db.rows.lessons ?? '—'], ['Задания', d.db.rows.assignments ?? '—'], ['Доски', d.db.rows.boards ?? '—'],
          ['Свободно на диске', d.disk ? `${mb(d.disk.freeBytes)} из ${mb(d.disk.totalBytes)}` : '—'],
        ])}</section>
        <section class="card ad-c"><h2>Резервные копии</h2>${kv([
          ['Всего копий', b.total], ['Проверено восстановлением', b.verified],
          ['Последняя', b.last ? `${esc(dt(b.last.createdAt))} ${b.last.verified ? '· проверена' : '· не проверена'}` : 'нет'],
        ])}<div class="ad-act"><button class="btn sm" data-go="backups">Открыть копии</button></div></section>
        <section class="card ad-c"><h2>Доступ</h2>${kv([
          ['Код доступа', d.access.codeSet ? 'задан' : '<b>не задан</b>'],
          ['Источник кода', d.access.envCode ? 'переменная окружения хостинга' : 'файл на компьютере'],
          ['Люди и роли', 'пока один владелец'],
        ])}<p class="ad-note">Роли «преподаватель» и «методист» появятся следующим шагом.</p></section>
      </div>
      <section class="card ad-c ad-wide"><h2>Учебная база</h2>
        <p class="ad-note">Правила и упражнения, которые платформа показывает ученикам. Источников-описаний: ${d.content.sourceFiles} (карты книг: ${d.content.sourceMaps}). Тексты книг в этих описаниях не хранятся.</p>
        <div class="ad-scroll"><table class="ad-t"><thead><tr><th>Класс</th><th>Темы</th><th>Правила</th><th>Упражнения</th><th>Олимпиада</th></tr></thead><tbody>
          ${d.content.grades.map((g) => `<tr><td>${g.grade}</td><td>${g.topics}</td><td>${g.rules}</td><td>${g.exercises}</td><td>${g.olympiad}</td></tr>`).join('')}
        </tbody><tfoot><tr><th>Всего</th><th>${tot.topics}</th><th>${tot.rules}</th><th>${tot.exercises}</th><th>${tot.olympiad}</th></tr></tfoot></table></div>
      </section>`;
    view.querySelector('#ad-edit').onclick = () => ctx.baseEdit.render({ back: () => renderAdmin() });
    view.querySelector('#ad-upload').onclick = () => renderUpload();
    view.querySelector('#ad-families').onclick = () => ctx.familiesView.render();
    view.querySelector('#ad-teacher').onclick = () => ctx.teacherScriptsView.render();
    view.querySelector('#ad-review').onclick = () => renderReview();
    view.querySelector('#ad-back').onclick = () => navigate('overview');
    view.querySelectorAll('[data-go]').forEach((x) => { x.onclick = () => navigate(x.dataset.go); });
  }
  ctx.adminUpload = () => renderUpload();
  const KINDS = [['exercise', 'Упражнение'], ['rule', 'Правило'], ['dictation', 'Диктант'], ['text', 'Текст']];
  const up = { grade: '5', topic: '', kind: 'exercise', profile: '', difficulty: '', mode: 'one', edit: null };
  async function renderUpload() {
    const [plan, list] = await Promise.all([
      api(`/api/base/plan/${up.grade}`).catch(() => null),
      api(`/api/admin/base-items?grade=${up.grade}`).catch(() => []),
    ]);
    const topics = (plan && plan.topics) || [];
    const opt = (v, t, cur) => `<option value="${esc(v)}" ${String(cur) === String(v) ? 'selected' : ''}>${esc(t)}</option>`;
    const one = up.mode === 'one';
    const ed = up.edit ? list.find((x) => x.id === up.edit) : null;
    if (up.edit && !ed) up.edit = null;
    const v = (k) => esc(ed ? (ed[k] ?? '') : '');
    view.innerHTML = `
      <div class="page-head"><div><h1 class="page-title">Загрузка материалов</h1><p class="page-sub">Добавляйте правила, упражнения, диктанты и тексты сами. Они сразу появятся в Учебной базе в нужном классе и теме.</p></div>
        <div class="toolbar" style="margin:0"><button class="btn" id="up-back">← Администрирование</button></div></div>
      <section class="card ad-c ad-wide">
        <div class="ad-form">
          <label>Класс<select class="input" id="up-grade">${[1,2,3,4,5,6,7,8,9,10,11].map((g) => opt(g, g + ' класс', up.grade)).join('')}</select></label>
          <label>Тема<select class="input" id="up-topic">${opt('', 'Без темы (общий блок)', up.topic)}${topics.map((t) => opt(t.n, `${t.n}. ${t.title}`, up.topic)).join('')}</select></label>
          <label>Что добавляем<select class="input" id="up-kind">${KINDS.map(([k, n]) => opt(k, n, up.kind)).join('')}</select></label>
          <label>Для ученика<select class="input" id="up-prof">${[['', 'Для всех'], ['weak', 'Слабый'], ['mid', 'Средний'], ['strong', 'Сильный']].map(([k, n]) => opt(k, n, up.profile)).join('')}</select></label>
          <label>Сложность<select class="input" id="up-lvl">${[['', 'Не указана'], ['basic', 'Базовая'], ['mid', 'Средняя'], ['hard', 'Повышенная']].map(([k, n]) => opt(k, n, up.difficulty)).join('')}</select></label>
        </div>
        ${ed ? `<div class="ad-warn"><p>Вы правите: «${esc(ed.title || ed.kindName)}».</p></div>` : ''}<div class="toolbar" ${ed ? 'hidden' : ''}><button class="btn sm ${one ? 'primary' : ''}" data-mode="one">По одному</button><button class="btn sm ${one ? '' : 'primary'}" data-mode="bulk">Много сразу</button></div>
        ${one ? `
          <label class="ad-l">Название<input class="input" id="up-title" value="${v('title')}" placeholder="Например: Правописание безударных гласных" /></label>
          <label class="ad-l">Задание (что нужно сделать)<input class="input" id="up-instr" value="${v('instr')}" placeholder="Например: Вставьте пропущенные буквы" /></label>
          <label class="ad-l">Текст<textarea class="input" id="up-body" rows="8" placeholder="Для упражнения: каждое предложение с новой строки. Для правила и диктанта: сам текст.">${v('body')}</textarea></label>
          <label class="ad-l">Примеры (для правила)<input class="input" id="up-example" value="${v('example')}" /></label>
          <label class="ad-l">Ответы (каждый с новой строки)<textarea class="input" id="up-answers" rows="3">${v('answers')}</textarea></label>
          <label class="ad-l">Источник и страница<input class="input" id="up-src" value="${v('src')}" placeholder="Например: Разумовская, 5 класс, с. 34" /></label>` : `
          <label class="ad-l">Задание для всех (необязательно)<input class="input" id="up-instr" placeholder="Например: Спишите, вставьте буквы" /></label>
          <label class="ad-l">Вставьте материалы<textarea class="input" id="up-text" rows="12" placeholder="Первая строка каждого блока: название. Дальше: предложения или текст.&#10;Блоки отделяйте строкой из трёх дефисов:&#10;---"></textarea></label>
          <label class="ad-l">Источник и страница<input class="input" id="up-src" /></label>`}
        <label class="ad-chk"><input type="checkbox" id="up-pub" ${!ed || ed.published ? 'checked' : ''} /> Показывать сразу (если снять галочку, материал сохранится как черновик)</label>
        <div class="ad-act"><button class="btn primary" id="up-save">${ed ? 'Сохранить изменения' : 'Сохранить'}</button>${ed ? ' <button class="btn" id="up-cancel">Отменить правку</button>' : ''}</div>
      </section>
      <section class="card ad-c ad-wide"><h2>Уже загружено · ${up.grade} класс · ${list.length}</h2>
        ${list.length ? `<div class="ad-scroll"><table class="ad-t ad-tl"><thead><tr><th>Вид</th><th>Название</th><th>Тема</th><th>Для кого</th><th>Показ</th><th></th></tr></thead><tbody>${list.map((x) => `<tr><td>${esc(x.kindName)}</td><td>${esc(x.title || x.body.slice(0, 60))}</td><td>${x.topic ?? '—'}</td><td>${esc([{ weak: 'слабый', mid: 'средний', strong: 'сильный' }[x.profile], { basic: 'базовая', mid: 'средняя', hard: 'повышенная' }[x.difficulty]].filter(Boolean).join(', ') || 'все')}</td><td>${x.published ? 'да' : 'черновик'}</td><td><button class="btn sm" data-ed="${esc(x.id)}">Править</button> <button class="btn sm" data-tg="${esc(x.id)}" data-p="${x.published ? 1 : 0}">${x.published ? 'Скрыть' : 'Показать'}</button> <button class="btn sm" data-del="${esc(x.id)}">Удалить</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="ad-note">Пока ничего. Добавьте первый материал выше.</p>'}
      </section>`;
    const $ = (id) => view.querySelector(id);
    $('#up-back').onclick = () => renderAdmin();
    const remember = () => { up.grade = $('#up-grade').value; up.topic = $('#up-topic').value; up.kind = $('#up-kind').value; up.profile = $('#up-prof').value; up.difficulty = $('#up-lvl').value; };
    $('#up-grade').onchange = () => { remember(); up.topic = ''; renderUpload(); };
    $('#up-topic').onchange = remember; $('#up-kind').onchange = remember; $('#up-prof').onchange = remember; $('#up-lvl').onchange = remember;
    view.querySelectorAll('[data-mode]').forEach((b) => { b.onclick = () => { remember(); up.mode = b.dataset.mode; renderUpload(); }; });
    view.querySelectorAll('[data-del]').forEach((b) => { b.onclick = async () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Точно удалить?'; return; } await api(`/api/admin/base-items/${b.dataset.del}`, { method: 'DELETE' }); toast('Удалено'); renderUpload(); }; });
    view.querySelectorAll('[data-ed]').forEach((b) => { b.onclick = () => { const x = list.find((i) => i.id === b.dataset.ed); up.edit = x.id; up.mode = 'one'; up.grade = String(x.grade); up.topic = x.topic ?? ''; up.kind = x.kind; up.profile = x.profile || ''; up.difficulty = x.difficulty || ''; renderUpload().then(() => window.scrollTo({ top: 0, behavior: 'smooth' })); }; });
    const cn = $('#up-cancel'); if (cn) cn.onclick = () => { up.edit = null; renderUpload(); };
    view.querySelectorAll('[data-tg]').forEach((b) => { b.onclick = async () => { await api(`/api/admin/base-items/${b.dataset.tg}`, { method: 'PUT', body: { published: b.dataset.p !== '1' } }); renderUpload(); }; });
    $('#up-save').onclick = async () => {
      remember();
      const base = { grade: up.grade, topic: up.topic, kind: up.kind, profile: up.profile || '', difficulty: up.difficulty || '', published: $('#up-pub').checked, src: $('#up-src').value, instr: $('#up-instr').value };
      try {
        if (ed) {
          await api(`/api/admin/base-items/${ed.id}`, { method: 'PUT', body: { ...base, title: $('#up-title').value, body: $('#up-body').value, example: $('#up-example').value, answers: $('#up-answers').value } });
          up.edit = null; toast('Изменения сохранены');
        } else if (one) {
          await api('/api/admin/base-items', { method: 'POST', body: { ...base, title: $('#up-title').value, body: $('#up-body').value, example: $('#up-example').value, answers: $('#up-answers').value } });
          toast('Сохранено');
        } else {
          const r = await api('/api/admin/base-items/bulk', { method: 'POST', body: { ...base, text: $('#up-text').value } });
          toast(`Добавлено: ${r.created}`);
        }
        renderUpload();
      } catch (e) { toast(e.message || 'Не удалось сохранить'); }
    };
  }
  const rv = { area: 'teacher', student: '', kind: 'fix' };
  const KN = { add: 'Добавить', remove: 'Убрать', fix: 'Исправить', question: 'Вопрос' };
  async function renderReview() {
    const [students, notes] = await Promise.all([api('/api/students').catch(() => []), api('/api/admin/review-notes').catch(() => [])]);
    if (rv.area === 'student' && !rv.student && students[0]) rv.student = students[0].id;
    const stu = rv.area === 'student';
    view.innerHTML = `
      <div class="page-head"><div><h1 class="page-title">Обзор кабинетов</h1><p class="page-sub">Смотрите платформу глазами преподавателя и ученика. Справа записывайте, что добавить, убрать или исправить: замечания сохранятся.</p></div>
        <div class="toolbar" style="margin:0"><button class="btn" id="rv-back">← Администрирование</button></div></div>
      <div class="rv-bar">
        <button class="btn sm ${stu ? '' : 'primary'}" data-area="teacher">Кабинет преподавателя</button>
        <button class="btn sm ${stu ? 'primary' : ''}" data-area="student">Кабинет ученика</button>
        ${stu ? `<select class="input" id="rv-stu" aria-label="Ученик">${students.map((x) => `<option value="${esc(x.id)}" ${x.id === rv.student ? 'selected' : ''}>${esc(x.fullName || x.name)}</option>`).join('')}</select>` : ''}
        <button class="btn sm" id="rv-reload">Обновить</button>
        <span class="small">${stu ? 'Это настоящий кабинет ученика: нажатия тоже настоящие.' : ''}</span>
      </div>
      <div class="rv-grid">
        <div class="rv-frame"><iframe id="rv-if" title="Предпросмотр" ${stu && !students.length ? 'hidden' : ''}></iframe>${stu && !students.length ? '<p class="ad-note" style="padding:20px">Сначала добавьте ученика: кабинет ученика открывается на его примере.</p>' : ''}</div>
        <aside class="card rv-notes">
          <h2>Замечания</h2>
          <p class="small">Экран: <b id="rv-screen">—</b></p>
          <div class="rv-kinds">${Object.entries(KN).map(([k, n]) => `<button class="btn sm ${rv.kind === k ? 'primary' : ''}" data-kind="${k}">${n}</button>`).join('')}</div>
          <textarea class="input" id="rv-text" rows="4" placeholder="Например: убрать эту карточку или добавить фильтр по классу"></textarea>
          <div class="ad-act"><button class="btn primary" id="rv-add">Записать</button></div>
          <div class="rv-list">${notes.length ? notes.map((n) => `<div class="rv-n ${n.status}"><div class="small">${n.area === 'student' ? 'Ученик' : 'Преподаватель'} · ${esc(n.screen || 'без экрана')} · <b>${KN[n.kind]}</b></div><p>${esc(n.text)}</p><div><button class="btn sm" data-done="${esc(n.id)}" data-s="${n.status}">${n.status === 'done' ? 'Вернуть' : 'Сделано'}</button> <button class="btn sm" data-rm="${esc(n.id)}">Удалить</button></div></div>`).join('') : '<p class="ad-note">Замечаний пока нет.</p>'}</div>
        </aside>
      </div>`;
    const $ = (q) => view.querySelector(q);
    const fr = $('#rv-if');
    const screenName = () => {
      try {
        const d = fr.contentDocument;
        const t = stu ? (d.querySelector('.w-dk.active .w-lb') || {}).textContent : ((d.querySelector('#view h1') || d.querySelector('.sidebar .active')) || {}).textContent;
        return (t || '').trim().slice(0, 80);
      } catch { return ''; }
    };
    fr.onload = () => { const upd = () => { $('#rv-screen').textContent = screenName() || '—'; }; upd(); setTimeout(upd, 1500); try { fr.contentDocument.addEventListener('click', () => setTimeout(upd, 400)); } catch { /* другой источник */ } };
    if (!(stu && !students.length)) {
      if (stu) { try { await api(`/api/admin/preview-student/${rv.student}`, { method: 'POST' }); } catch (e) { toast(e.message); } fr.src = '/student'; }
      else fr.src = '/#overview';
    }
    $('#rv-back').onclick = () => renderAdmin();
    $('#rv-reload').onclick = () => { if (fr.src) fr.contentWindow.location.reload(); };
    view.querySelectorAll('[data-area]').forEach((b) => { b.onclick = () => { rv.area = b.dataset.area; renderReview(); }; });
    const sel = $('#rv-stu'); if (sel) sel.onchange = () => { rv.student = sel.value; renderReview(); };
    view.querySelectorAll('[data-kind]').forEach((b) => { b.onclick = () => { rv.kind = b.dataset.kind; view.querySelectorAll('[data-kind]').forEach((x) => x.classList.toggle('primary', x === b)); }; });
    $('#rv-add').onclick = async () => {
      const text = $('#rv-text').value.trim(); if (!text) { toast('Напишите замечание'); return; }
      try { await api('/api/admin/review-notes', { method: 'POST', body: { area: rv.area, kind: rv.kind, screen: screenName(), text } }); toast('Записано'); renderReview(); } catch (e) { toast(e.message); }
    };
    view.querySelectorAll('[data-done]').forEach((b) => { b.onclick = async () => { await api(`/api/admin/review-notes/${b.dataset.done}`, { method: 'PUT', body: { status: b.dataset.s === 'done' ? 'open' : 'done' } }); renderReview(); }; });
    view.querySelectorAll('[data-rm]').forEach((b) => { b.onclick = async () => { await api(`/api/admin/review-notes/${b.dataset.rm}`, { method: 'DELETE' }); renderReview(); }; });
  }
  return { renderAdmin };
}
