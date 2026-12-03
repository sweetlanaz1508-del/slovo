// Главный экран: расписание. Слева — мини-календарь и ученики, справа — неделя или день.
// На карточке занятия видны время и стоимость; имя ученика открывает его карточку.

export function createHomeView(ctx) {
  const { api, esc, view, toast, emptyState, state, openLessonDialog, openStudentDialog, openRoom, renderStudentCardView } = ctx;

  const DAYS = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
  const MONTHS = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];
  const MONTHS_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

  const dayStart = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const mondayOf = (d) => addDays(dayStart(d), -((dayStart(d).getDay() + 6) % 7));
  const sameDay = (a, b) => dayStart(a).getTime() === dayStart(b).getTime();
  const hhmm = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  const shortName = (n) => { const p = String(n).trim().split(/\s+/); return p.length > 1 ? `${p[0]} ${p[1][0]}.` : p[0]; };
  const money = (v) => (v === null || v === undefined || v === '' ? '' : `${Number(v).toLocaleString('ru-RU')} ₽`);

  function ui() {
    if (!state.home) state.home = { anchor: new Date().toISOString(), mode: 'month', month: null, query: '' };
    return state.home;
  }

  // «Важное»: что требует внимания. Каждая строка кликабельна.
  function buildAttention(lessons, students, reminders) {
    const t = Date.now();
    const items = [];
    const live = (l) => l.status !== 'cancelled' && l.status !== 'moved';
    const next = lessons.filter((l) => live(l) && l.status === 'planned' && new Date(l.startsAt).getTime() >= t - 15 * 60000)
      .sort((x, y) => new Date(x.startsAt) - new Date(y.startsAt))[0];
    if (next) {
      const min = Math.round((new Date(next.startsAt).getTime() - t) / 60000);
      const when = min <= 0 ? 'идёт сейчас' : min < 60 ? `через ${min} мин` : sameDay(next.startsAt, new Date()) ? `сегодня в ${hhmm(new Date(next.startsAt))}` : `${DAYS[new Date(next.startsAt).getDay()]} ${hhmm(new Date(next.startsAt))}`;
      items.push({ tone: 'now', title: 'Ближайшее занятие', text: `${next.studentName || 'Без ученика'} — ${when}`, lesson: next.id });
    }
    const unmarked = lessons.filter((l) => l.status === 'planned' && new Date(l.startsAt).getTime() + (l.durationMin || 60) * 60000 < t);
    if (unmarked.length) items.push({ tone: 'warn', title: 'Не отмечено проведение', text: `${unmarked.length} занятий прошло — отметьте итог`, lesson: unmarked[0].id });
    const unpaid = lessons.filter((l) => l.status === 'done' && !l.paid && Number(l.price) > 0);
    if (unpaid.length) items.push({ tone: 'warn', title: 'Ждут оплаты', text: `${unpaid.length} зан. на ${money(unpaid.reduce((a, l) => a + Number(l.price), 0))}`, lesson: unpaid[0].id });
    const soon = lessons.filter((l) => live(l) && l.status === 'planned' && !l.topic && new Date(l.startsAt).getTime() > t && new Date(l.startsAt).getTime() < t + 3 * 86400000);
    if (soon.length) items.push({ tone: 'info', title: 'Без темы на 3 дня', text: `${soon.length} зан. — подготовьте урок`, lesson: soon[0].id });
    const idle = students.filter((s) => s.status !== 'archived' && !lessons.some((l) => l.studentId === s.id && live(l) && new Date(l.startsAt).getTime() > t - 14 * 86400000));
    if (idle.length) items.push({ tone: 'info', title: 'Давно не занимались', text: idle.slice(0, 3).map((s) => s.fullName.split(' ')[0]).join(', ') + (idle.length > 3 ? ` и ещё ${idle.length - 3}` : ''), student: idle[0].id });
    reminders.filter((r) => new Date(r.dueAt).getTime() < t + 86400000).slice(0, 4)
      .forEach((r) => items.push({ tone: 'info', title: 'Напоминание', text: r.text || r.lessonTopic || 'Напоминание', lesson: r.lessonId || '' }));
    return items;
  }

  function attentionPanel(items) {
    return `
      <section class="att" aria-label="Важное">
        <header class="att-head">
          <span class="att-bell" aria-hidden="true">🔔${items.length ? `<i>${items.length}</i>` : ''}</span>
          <strong>Важное</strong>
        </header>
        ${items.length ? items.map((i) => `
          <button class="att-item ${i.tone}" ${i.lesson ? `data-att-lesson="${i.lesson}"` : ''} ${i.student ? `data-student="${i.student}"` : ''}>
            <b>${esc(i.title)}</b><span>${esc(i.text)}</span>
          </button>`).join('') : '<p class="small att-empty">Всё спокойно. Ничего срочного.</p>'}
      </section>`;
  }

  function lessonCard(l, students) {
    const st = students.find((s) => s.id === l.studentId);
    const start = new Date(l.startsAt);
    const end = new Date(start.getTime() + (l.durationMin || 60) * 60000);
    const price = money(l.price);
    const done = l.status === 'done' || l.status === 'completed';
    const cancelled = l.status === 'cancelled' || l.status === 'canceled';
    const note = cancelled ? 'отменено' : done ? 'проведено' : '';
    return `
      <article class="lc ${done ? 'is-done' : ''} ${cancelled ? 'is-cancelled' : ''}" data-lesson="${l.id}">
        <div class="lc-time">${hhmm(start)}<span>${hhmm(end)}</span></div>
        <div class="lc-body">
          ${l.studentId
            ? `<button class="lc-student" data-student="${l.studentId}">${esc(l.studentName || st?.fullName || 'Ученик')}</button>`
            : '<span class="lc-student plain">Без ученика</span>'}
          <div class="lc-meta">${l.grade ? `${l.grade} кл. · ` : ''}${esc(l.topic || 'тема не задана')}</div>
        </div>
        <div class="lc-side">
          <div class="lc-price">${price || '<span class="lc-noprice">цена не задана</span>'}</div>
          ${note ? `<div class="lc-note">${note}</div>` : `${l.studentId && start.getTime() > Date.now() - 3600000 ? `<button class="btn sm" data-prep="${l.id}">Подготовить урок</button>` : ''}<button class="btn sm primary" data-room="${l.id}">Начать урок</button>`}
        </div>
      </article>`;
  }

  // Сетка времени: часы по вертикали, дни по горизонтали. Занятия стоят там, где идут по времени.
  const HOUR = 60; // px на час
  function timeGrid(days, inDay, students) {
    const live = days.flatMap((d) => inDay(d)).filter((l) => l.status !== 'cancelled' && l.status !== 'canceled');
    let h0 = 8; let h1 = 21;
    live.forEach((l) => {
      const st = new Date(l.startsAt);
      const en = new Date(st.getTime() + (l.durationMin || 60) * 60000);
      h0 = Math.min(h0, st.getHours());
      h1 = Math.max(h1, en.getHours() + (en.getMinutes() ? 1 : 0));
    });
    h1 = Math.min(Math.max(h1, h0 + 4), 24);
    const hours = Array.from({ length: h1 - h0 }, (_, i) => h0 + i);
    const nowD = new Date();
    const cols = days.map((d) => {
      const items = inDay(d);
      // дорожки для пересекающихся занятий
      const sorted = items.filter((l) => l.status !== 'cancelled' && l.status !== 'canceled').sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt));
      const lanes = []; const laneOf = new Map();
      sorted.forEach((l) => {
        const s0 = new Date(l.startsAt).getTime();
        let i = lanes.findIndex((end) => end <= s0);
        if (i < 0) { i = lanes.length; lanes.push(0); }
        lanes[i] = s0 + (l.durationMin || 60) * 60000;
        laneOf.set(l.id, i);
      });
      const nl = Math.max(lanes.length, 1);
      const blocks = items.map((l) => {
        const st = new Date(l.startsAt);
        const dur = l.durationMin || 60;
        const top = ((st.getHours() + st.getMinutes() / 60) - h0) * HOUR;
        const lane = laneOf.get(l.id) ?? 0;
        const done = l.status === 'done' || l.status === 'completed';
        const canc = l.status === 'cancelled' || l.status === 'canceled';
        const end = new Date(st.getTime() + dur * 60000);
        const isNow = !done && !canc && nowD >= st && nowD <= end;
        const nm = l.studentName || students.find((x) => x.id === l.studentId)?.fullName || 'Без ученика';
        return `
          <article ${!done && !canc ? 'draggable="true"' : ''} class="tb ${done ? 'is-done' : ''} ${canc ? 'is-cancelled' : ''} ${isNow ? 'is-live' : ''} ${(dur < 50) ? 'short' : ''} ${nl > 1 ? 'narrow' : ''}" data-lesson="${l.id}"
            style="top:${top}px;height:${Math.max(dur / 60 * HOUR - 3, 30)}px;left:calc(${lane} * 100% / ${nl} + 2px);width:calc(100% / ${nl} - 4px)">
            <div class="tb-top"><span class="tb-time" title="${hhmm(st)}–${hhmm(end)}">${hhmm(st)}</span><span class="tb-price">${money(l.price) || '—'}</span></div>
            ${l.studentId ? `<button class="tb-name" data-student="${l.studentId}" title="${esc(nm)}">${esc(shortName(nm))}</button>` : `<span class="tb-name plain">${esc(nm)}</span>`}
            <div class="tb-topic">${esc(l.topic || '')}</div>
            ${!done && !canc && l.studentId && st.getTime() > Date.now() - 3600000 ? `<button class="tb-prep" data-prep="${l.id}" aria-label="Подготовить урок: ${esc(nm)}" title="Подготовить урок">✎</button>` : ''}
            ${!done && !canc ? `<button class="tb-go" data-room="${l.id}" aria-label="Начать урок: ${esc(nm)}" title="Начать урок">▶</button>` : ''}
          </article>`;
      }).join('');
      const nowLine = sameDay(d, nowD) && nowD.getHours() >= h0 && nowD.getHours() < h1
        ? `<div class="tg-now" style="top:${((nowD.getHours() + nowD.getMinutes() / 60) - h0) * HOUR}px"></div>` : '';
      return `<div class="tg-col ${sameDay(d, nowD) ? 'today' : ''}" data-colday="${d.toISOString()}" data-h0="${h0}">${blocks}${nowLine}</div>`;
    }).join('');
    return `
      <div class="tg ${days.length === 1 ? 'one' : ''}" style="--cols:${days.length};--hour:${HOUR}px;--rows:${hours.length}">
        <div class="tg-head"><span></span>${days.map((d) => `<div class="tg-day ${sameDay(d, nowD) ? 'today' : ''}"><span>${DAYS[d.getDay()]}</span><b>${d.getDate()}</b></div>`).join('')}</div>
        <div class="tg-body">
          <div class="tg-hours">${hours.map((hh) => `<span style="height:${HOUR}px">${String(hh).padStart(2, '0')}:00</span>`).join('')}</div>
          <div class="tg-cols">${cols}</div>
        </div>
      </div>`;
  }

  const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const isLive = (l) => l.status !== 'cancelled' && l.status !== 'canceled' && l.status !== 'moved';
  const isPlanned = (l) => l.status === 'planned';

  // Месяц: сетка 7 × 5–6 недель. Занятия переносятся перетаскиванием на другой день.
  function monthGrid(anchor, lessons, students) {
    const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
    const start = mondayOf(first);
    const lastDay = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0);
    const weeks = Math.ceil(((mondayOf(lastDay) - start) / 86400000 + 7) / 7);
    const today = new Date();
    const cells = [];
    const hueOf = (id) => { if (!id) return 215; let h = 0; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) % 360; return h; };
    for (let i = 0; i < weeks * 7; i += 1) {
      const d = addDays(start, i);
      const items = lessons.filter((l) => isLive(l) && sameDay(l.startsAt, d)).sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt));
      const shown = items.slice(0, 3);
      const chips = shown.map((l) => {
        const nm = l.studentName || students.find((x) => x.id === l.studentId)?.fullName || 'Без ученика';
        const done = l.status === 'done' || l.status === 'completed';
        return `<button type="button" style="--sh:${hueOf(l.studentId)}" class="mg-chip ${done ? 'is-done' : ''}" ${isPlanned(l) ? 'draggable="true"' : ''} data-lesson="${l.id}" title="${esc(nm)}${l.topic ? ' — ' + esc(l.topic) : ''}${isPlanned(l) ? '. Можно перетащить на другой день' : ''}"><b>${hhmm(new Date(l.startsAt))}</b> ${esc(nm.split(/\s+/)[0])}</button>`;
      }).join('');
      const more = items.length > shown.length ? `<button type="button" class="mg-more" data-goday="${d.toISOString()}">ещё ${items.length - shown.length}</button>` : '';
      const label = `${d.getDate()} ${MONTHS_GEN[d.getMonth()]}, ${DAYS[d.getDay()]}. Занятий: ${items.length}`;
      cells.push(`<div class="mg-cell ${d.getMonth() !== anchor.getMonth() ? 'other' : ''} ${sameDay(d, today) ? 'today' : ''}" role="gridcell" aria-label="${label}" data-cell="${ymd(d)}">
        <div class="mg-num"><button type="button" class="mg-d" data-goday="${d.toISOString()}" aria-label="Открыть день: ${label}">${d.getDate()}</button><button type="button" class="hd-plus" data-addday="${ymd(d)}" aria-label="Добавить занятие ${label}" title="Добавить занятие">＋</button></div>
        <div class="mg-list">${chips}${more}</div>
      </div>`);
    }
    const heads = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((n) => `<div class="mg-wd" role="columnheader">${n}</div>`).join('');
    return `<div class="mg" role="grid" aria-label="${MONTHS[anchor.getMonth()]} ${anchor.getFullYear()}">${heads}${cells.join('')}</div>
      <p class="small mg-hint">Чтобы перенести занятие, перетащите его на другой день. Время сохранится, пересечения проверяются до переноса.</p>`;
  }

  // Перенос с проверкой пересечений и возможностью отмены.
  async function moveTo(l, newStart) {
    const old = new Date(l.startsAt);
    if (newStart.getTime() === old.getTime()) return;
    try {
      const r = await api(`/api/lessons/${l.id}/conflicts?startsAt=${encodeURIComponent(newStart.toISOString())}`);
      if (r.conflicts.length) {
        const c = r.conflicts[0];
        toast(`Нельзя: в это время занятие «${(c.studentName || 'без ученика').split(' ')[0]}», ${hhmm(new Date(c.startsAt))}. Выберите другое время.`);
        return;
      }
      await api(`/api/lessons/${l.id}/move`, { method: 'POST', body: { startsAt: newStart.toISOString(), reason: 'перенесено перетаскиванием', initiator: 'teacher' } });
    } catch (e) { toast(e.message); return; }
    await renderHome();
    undoBar(`Перенесено: ${DAYS[newStart.getDay()]}, ${newStart.getDate()} ${MONTHS_GEN[newStart.getMonth()]}, ${hhmm(newStart)}`, async () => {
      try { await api(`/api/lessons/${l.id}/move`, { method: 'POST', body: { startsAt: old.toISOString(), reason: 'перенос отменён', initiator: 'teacher', force: true } }); toast('Перенос отменён'); } catch (e) { toast(e.message); }
      renderHome();
    });
  }

  function undoBar(text, onUndo) {
    document.querySelectorAll('.undo-bar').forEach((x) => x.remove());
    const el = document.createElement('div');
    el.className = 'undo-bar'; el.setAttribute('role', 'status');
    el.innerHTML = `<span>${esc(text)}</span><button type="button" class="btn sm">Отменить</button>`;
    document.body.append(el);
    const t = setTimeout(() => el.remove(), 9000);
    el.querySelector('button').onclick = () => { clearTimeout(t); el.remove(); onUndo(); };
  }

  async function renderHome() {
    const h = ui();
    const [lessons, students, reminders] = await Promise.all([api('/api/lessons'), api('/api/students'), api('/api/reminders').catch(() => [])]);
    state.lessons = lessons;
    state.students = students;

    const anchor = new Date(h.anchor);
    const days = h.mode === 'day'
      ? [dayStart(anchor)]
      : h.mode === 'month'
        ? []
        : Array.from({ length: 7 }, (_, i) => addDays(dayStart(anchor), i));
    const inDay = (d) => lessons
      .filter((l) => sameDay(l.startsAt, d))
      .sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt));

    // пересечения по времени в один день
    const conflicts = new Set();
    days.forEach((d) => {
      const list = inDay(d).filter((l) => l.status !== 'cancelled' && l.status !== 'canceled');
      list.forEach((a, i) => list.slice(i + 1).forEach((b) => {
        const aEnd = new Date(a.startsAt).getTime() + (a.durationMin || 60) * 60000;
        if (new Date(b.startsAt).getTime() < aEnd) { conflicts.add(a.id); conflicts.add(b.id); }
      }));
    });

    const first = days[0];
    const last = days[days.length - 1];
    const label = h.mode === 'month'
      ? `${MONTHS[anchor.getMonth()]} ${anchor.getFullYear()}`
      : h.mode === 'day'
        ? `${DAYS[first.getDay()]}, ${first.getDate()} ${MONTHS_GEN[first.getMonth()]}`
        : `${first.getDate()} ${MONTHS_GEN[first.getMonth()]} — ${last.getDate()} ${MONTHS_GEN[last.getMonth()]}`;

    const visible = h.mode === 'month'
      ? lessons.filter((l) => { const d = new Date(l.startsAt); return d.getFullYear() === anchor.getFullYear() && d.getMonth() === anchor.getMonth(); })
      : days.flatMap((d) => inDay(d));
    const total = visible.filter((l) => l.status !== 'cancelled' && l.status !== 'canceled')
      .reduce((s, l) => s + (Number(l.price) || 0), 0);

    const q = h.query.trim().toLowerCase();
    const list = students.filter((s) => !q || s.fullName.toLowerCase().includes(q));

    view.innerHTML = `
      <div class="home">
        <aside class="home-side">
          <button class="btn primary wide" id="h-add">+ Занятие</button>
          <button class="btn wide" id="h-add-st">+ Ученик</button>
          <button class="btn wide" id="h-series">Повторяющиеся занятия</button>
          <p class="small" style="margin:10px 2px 0">Нажмите на имя ученика в занятии — откроется его карточка. У будущих занятий есть кнопка «Подготовить урок».</p>
        </aside>
        <section class="home-main">
          <div class="home-bar">
            <div class="seg">
              <button class="${h.mode === 'month' ? 'on' : ''}" data-mode="month">Месяц</button>
              <button class="${h.mode === 'week' ? 'on' : ''}" data-mode="week">Неделя</button>
              <button class="${h.mode === 'day' ? 'on' : ''}" data-mode="day">День</button>
            </div>
            <button class="btn sm" data-nav="-1" aria-label="Назад">‹</button>
            <button class="btn sm" data-nav="0">Сегодня</button>
            <button class="btn sm" data-nav="1" aria-label="Вперёд">›</button>
            <h1 class="home-title">${label}</h1>
            <span class="home-sum">${visible.length} зан. · ${money(total) || '0 ₽'}</span>
          </div>
          ${h.mode === 'month' ? monthGrid(anchor, lessons, students) : timeGrid(days, inDay, students)}
          <div class="home-days agenda ${h.mode}" ${h.mode === 'month' ? 'hidden' : ''}>
            ${days.map((d) => {
              const items = inDay(d);
              return `
              <div class="hd ${sameDay(d, new Date()) ? 'today' : ''}">
                <div class="hd-head"><span>${DAYS[d.getDay()]}</span><b>${d.getDate()}</b><button class="hd-plus" data-addday="${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}" aria-label="Добавить занятие" title="Добавить занятие">＋</button></div>
                <div class="hd-list">${items.length
                  ? items.map((l) => `${conflicts.has(l.id) ? '<div class="lc-warn">пересекается по времени</div>' : ''}${lessonCard(l, students)}`).join('')
                  : '<div class="hd-empty">свободно</div>'}</div>
              </div>`;
            }).join('')}
          </div>
          ${!lessons.length ? emptyState('Занятий пока нет. Нажмите «+ Занятие».') : ''}
        </section>
      </div>`;

    view.querySelector('#h-add').onclick = () => openLessonDialog();
    view.querySelector('#h-add-st').onclick = () => openStudentDialog(null, () => renderHome());
    view.querySelectorAll('[data-addday]').forEach((b) => { b.onclick = () => openLessonDialog(null, `${b.dataset.addday}T16:00:00`); });
    view.querySelector('#h-series').onclick = () => ctx.navigate('calendar');
    view.querySelectorAll('[data-prep]').forEach((b) => {
      b.onclick = (e) => { e.stopPropagation(); ctx.openPrep(b.dataset.prep); };
    });
    view.querySelectorAll('[data-mode]').forEach((b) => { b.onclick = () => { if (b.dataset.mode === 'week' && h.mode !== 'week') h.anchor = new Date().toISOString(); h.mode = b.dataset.mode; renderHome(); }; });
    view.querySelectorAll('[data-nav]').forEach((b) => {
      b.onclick = () => {
        const n = Number(b.dataset.nav);
        h.anchor = (n === 0 ? new Date() : h.mode === 'month' ? new Date(anchor.getFullYear(), anchor.getMonth() + n, 1) : addDays(anchor, n)).toISOString();
        renderHome();
      };
    });
    view.querySelectorAll('[data-student]').forEach((b) => {
      b.onclick = (e) => { e.stopPropagation(); renderStudentCardView(b.dataset.student); };
    });
    view.querySelectorAll('[data-room]').forEach((b) => {
      b.onclick = (e) => { e.stopPropagation(); openRoom(b.dataset.room); };
    });
    view.querySelectorAll('.lc, .tb, .mg-chip').forEach((c) => {
      c.onclick = () => openLessonDialog(lessons.find((l) => l.id === c.dataset.lesson));
    });
    view.querySelectorAll('[data-goday]').forEach((b) => { b.onclick = () => { h.anchor = b.dataset.goday; h.mode = 'day'; renderHome(); }; });

    // перетаскивание
    let drag = null;
    view.querySelectorAll('[draggable="true"]').forEach((el) => {
      el.addEventListener('dragstart', (e) => {
        drag = { id: el.dataset.lesson, dy: e.offsetY || 0 };
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', el.dataset.lesson);
        el.classList.add('dragging');
      });
      el.addEventListener('dragend', () => { el.classList.remove('dragging'); view.querySelectorAll('.drop').forEach((x) => x.classList.remove('drop')); });
    });
    const targets = view.querySelectorAll('.mg-cell, .tg-col');
    targets.forEach((t) => {
      t.addEventListener('dragover', (e) => { if (!drag) return; e.preventDefault(); e.dataTransfer.dropEffect = 'move'; t.classList.add('drop'); });
      t.addEventListener('dragleave', () => t.classList.remove('drop'));
      t.addEventListener('drop', (e) => {
        e.preventDefault(); t.classList.remove('drop');
        if (!drag) return;
        const l = lessons.find((x) => x.id === drag.id); const dy = drag.dy; drag = null;
        if (!l) return;
        const old = new Date(l.startsAt);
        let target;
        if (t.classList.contains('mg-cell')) {
          const [Y, M, D] = t.dataset.cell.split('-').map(Number);
          target = new Date(Y, M - 1, D, old.getHours(), old.getMinutes(), 0, 0);
        } else {
          const rect = t.getBoundingClientRect();
          const mins = Number(t.dataset.h0) * 60 + Math.round(((e.clientY - rect.top - dy) / HOUR * 60) / 15) * 15;
          const base = new Date(t.dataset.colday);
          target = new Date(base.getFullYear(), base.getMonth(), base.getDate(), 0, Math.max(0, Math.min(mins, 24 * 60 - 15)), 0, 0);
        }
        moveTo(l, target);
      });
    });
  }

  return { renderHome, lessonCard, dayStart, addDays, sameDay, hhmm, DAYS, MONTHS_GEN, money };
}
