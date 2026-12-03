// Расписание в кабинете ученика: неделя, месяц, список. Только чтение — переносит занятия репетитор.
const MONTHS = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];
const MONTHS_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const WD = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const WD_LONG = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const p2 = (n) => String(n).padStart(2, '0');
const hhmm = (d) => `${p2(d.getHours())}:${p2(d.getMinutes())}`;
const ymd = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const monday = (d) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
const FORMAT = { online: 'онлайн', offline: 'очно', onsite: 'очно' };

export async function paintSchedule(body, api, state) {
  const ui = state.sched || (state.sched = { view: 'week', anchor: new Date(), open: null });
  body.innerHTML = '<p class="small">Загружаю расписание…</p>';
  let all = [];
  try { all = await api('/api/student/lessons'); } catch (e) { body.innerHTML = `<div class="card"><p>Не удалось загрузить расписание. Попробуйте обновить страницу.</p></div>`; return; }
  const lessons = all.filter((l) => l.status !== 'cancelled').map((l) => ({ ...l, d: new Date(l.startsAt) })).sort((a, b) => a.d - b.d);
  const today = new Date();
  const byDay = (d) => lessons.filter((l) => ymd(l.d) === ymd(d));
  const done = (l) => l.status === 'done' || l.status === 'completed';
  const chip = (l) => `<button type="button" class="ss-l ${done(l) ? 'done' : ''}" data-l="${l.id}"><b>${hhmm(l.d)}</b><span>${esc(l.topic || 'Занятие')}</span></button>`;

  function title() {
    const a = ui.anchor;
    if (ui.view === 'month') return `${MONTHS[a.getMonth()]} ${a.getFullYear()}`;
    if (ui.view === 'list') return 'Ближайшие занятия';
    const s = monday(a); const e = addDays(s, 6);
    return s.getMonth() === e.getMonth() ? `${s.getDate()}–${e.getDate()} ${MONTHS_GEN[s.getMonth()]}` : `${s.getDate()} ${MONTHS_GEN[s.getMonth()]} – ${e.getDate()} ${MONTHS_GEN[e.getMonth()]}`;
  }
  function week() {
    const s = monday(ui.anchor);
    return `<div class="ss-week">${Array.from({ length: 7 }, (_, i) => {
      const d = addDays(s, i); const items = byDay(d); const td = ymd(d) === ymd(today);
      return `<section class="ss-day ${td ? 'today' : ''} ${items.length ? '' : 'empty'}"><h3><small>${WD[i]}</small><b>${d.getDate()}</b></h3>${items.length ? items.map(chip).join('') : '<p class="ss-free">свободный день</p>'}</section>`;
    }).join('')}</div>`;
  }
  function month() {
    const a = ui.anchor; const first = new Date(a.getFullYear(), a.getMonth(), 1); const s = monday(first);
    const weeks = Math.ceil(((first.getDay() + 6) % 7 + new Date(a.getFullYear(), a.getMonth() + 1, 0).getDate()) / 7);
    const cells = Array.from({ length: weeks * 7 }, (_, i) => {
      const d = addDays(s, i); const items = byDay(d);
      return `<div class="ss-cell ${d.getMonth() !== a.getMonth() ? 'other' : ''} ${ymd(d) === ymd(today) ? 'today' : ''}"><span class="ss-n">${d.getDate()}</span>${items.slice(0, 2).map((l) => `<button type="button" class="ss-dot ${done(l) ? 'done' : ''}" data-l="${l.id}">${hhmm(l.d)}</button>`).join('')}${items.length > 2 ? `<small>ещё ${items.length - 2}</small>` : ''}</div>`;
    }).join('');
    return `<div class="ss-month"><div class="ss-wd">${WD.map((x) => `<span>${x}</span>`).join('')}</div><div class="ss-grid">${cells}</div></div>`;
  }
  function list() {
    const up = lessons.filter((l) => l.d >= new Date(today.getFullYear(), today.getMonth(), today.getDate()));
    if (!up.length) return '<div class="card ss-empty"><b>Занятий пока нет</b><p class="small">Когда репетитор назначит урок, он появится здесь.</p></div>';
    return `<div class="ss-list">${up.slice(0, 30).map((l) => `<button type="button" class="ss-row" data-l="${l.id}"><span class="ss-when"><b>${l.d.getDate()}</b><small>${MONTHS_GEN[l.d.getMonth()]}</small></span><span class="ss-what"><b>${esc(l.topic || 'Занятие')}</b><small>${WD_LONG[l.d.getDay()]}, ${hhmm(l.d)}${l.durationMin ? ` · ${l.durationMin} мин` : ''}</small></span></button>`).join('')}</div>`;
  }
  function detail() {
    const l = lessons.find((x) => String(x.id) === String(ui.open)); if (!l) return '';
    return `<div class="card ss-detail"><button class="ss-x" data-close aria-label="Закрыть">✕</button><h3>${esc(l.topic || 'Занятие')}</h3>
      <p>${WD_LONG[l.d.getDay()]}, ${l.d.getDate()} ${MONTHS_GEN[l.d.getMonth()]} в ${hhmm(l.d)}${l.durationMin ? `, ${l.durationMin} минут` : ''}</p>
      ${l.format ? `<p class="small">Формат: ${esc(FORMAT[l.format] || l.format)}</p>` : ''}${l.objective ? `<p class="small">Цель: ${esc(l.objective)}</p>` : ''}
      ${done(l) ? '<p class="ss-ok">✓ Занятие проведено</p>' : '<p class="small">Подключиться можно кнопкой «Подключиться к уроку» вверху, когда урок начнётся.</p>'}</div>`;
  }
  function paint() {
    body.innerHTML = `<div class="ss"><div class="ss-bar">
      <div class="ss-seg" role="tablist">${[['week', 'Неделя'], ['month', 'Месяц'], ['list', 'Список']].map(([k, n]) => `<button role="tab" aria-selected="${ui.view === k}" data-v="${k}">${n}</button>`).join('')}</div>
      ${ui.view === 'list' ? '' : '<button class="ss-nav" data-nav="-1" aria-label="Назад">‹</button><button class="ss-nav ss-today" data-nav="0">Сегодня</button><button class="ss-nav" data-nav="1" aria-label="Вперёд">›</button>'}
      <h2>${esc(title())}</h2></div>
      ${ui.view === 'week' ? week() : ui.view === 'month' ? month() : list()}${detail()}</div>`;
    body.querySelectorAll('[data-v]').forEach((b) => { b.onclick = () => { ui.view = b.dataset.v; ui.open = null; paint(); }; });
    body.querySelectorAll('[data-nav]').forEach((b) => { b.onclick = () => {
      const n = Number(b.dataset.nav);
      if (n === 0) ui.anchor = new Date(); else if (ui.view === 'month') ui.anchor = new Date(ui.anchor.getFullYear(), ui.anchor.getMonth() + n, 1); else ui.anchor = addDays(ui.anchor, 7 * n);
      ui.open = null; paint();
    }; });
    body.querySelectorAll('[data-l]').forEach((b) => { b.onclick = () => { ui.open = b.dataset.l; paint(); body.querySelector('.ss-detail')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }; });
    body.querySelector('[data-close]')?.addEventListener('click', () => { ui.open = null; paint(); });
  }
  paint();
}
