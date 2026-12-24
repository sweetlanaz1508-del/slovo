// Обзор «Сигнал»: ближайший урок крупно, неделя с выбором дня, ученики и карточка ученика,
// ход урока (сценарий) с правкой и утверждением, лента дня с переносом, колокольчик с напоминаниями.
// Данные берутся из платформы. Сцена урока подбирается по теме (scenes.js).
import { sceneFor, sceneHtml } from './scenes.js';

export function createSignalView(ctx, opts = {}) {
  const { api, esc, view, toast, state, openRoom, modal, openLessonDialog, openStudentDialog, renderStudentCardView, LESSON_STATUS } = ctx;
  const ui = { home: Boolean(opts.home), sel: null, step: 0, edit: false, bell: false, rem: false, timer: null, day: 0, wk: 0, foc: null };
  const DAY = 864e5;
  const sod = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
  const offOf = (d) => Math.round((sod(d) - sod(new Date())) / DAY);
  const dateOf = (o) => { const d = sod(new Date()); d.setDate(d.getDate() + o); return d; };
  const WD = () => (new Date().getDay() + 6) % 7;
  const dayShort = (o) => (o === 0 ? 'сегодня' : o === 1 ? 'завтра' : o === -1 ? 'вчера' : dateOf(o).toLocaleDateString('ru-RU', { weekday: 'short', day: 'numeric', month: 'short' }));
  const pad = (n) => String(n).padStart(2, '0');
  const hm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const money = (v) => (v ? `${Number(v).toLocaleString('ru-RU')} ₽` : '');
  const first = (n) => String(n || '').trim().split(/\s+/)[0] || 'Без ученика';
  const live = (l) => l.status !== 'cancelled' && l.status !== 'canceled' && l.status !== 'moved';
  const endMs = (l) => new Date(l.startsAt).getTime() + (l.durationMin || 60) * 60000;
  const byStart = (a, b) => new Date(a.startsAt) - new Date(b.startsAt);
  const hue = (id) => { let h = 0; for (const c of String(id || 'x')) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
  const H0 = 8; const H1 = 22; const SPAN = (H1 - H0) * 60;
  let data = { lessons: [], students: [], reminders: [], plan: null, extra: null, prep: null, work: null };
  const setDay = (o) => { ui.day = o; ui.wk = Math.floor((o + WD()) / 7); };
  const cur = () => data.lessons.find((x) => x.id === ui.sel);

  function attention() {
    const t = Date.now(); const items = [];
    const todays = data.lessons.filter((l) => live(l) && offOf(l.startsAt) === 0);
    const unmarked = data.lessons.filter((l) => l.status === 'planned' && endMs(l) < t);
    if (unmarked.length) items.push({ hot: true, text: `Закрыть итоги урока: ${unmarked.length}`, close: unmarked[0].id });
    const w = data.work;
    if (w?.reviewDue) items.push({ hot: true, text: `Пора повторить тем: ${w.reviewDue}`, work: 'review' });
    if (w?.tasksOverdue) items.push({ hot: true, text: `Просроченных задач: ${w.tasksOverdue}`, work: 'tasks' });
    if (w?.makeups) items.push({ text: `Пропусков без отработки: ${w.makeups}`, work: 'absences' });
    if (w?.debt) items.push({ text: `Долг учеников: ${money(w.debt)}`, work: 'money' });
    todays.filter((l) => !l.topic).forEach((l) => items.push({ text: `${first(l.studentName)}: не задана тема`, lesson: l.id }));
    return items;
  }

  function pickSel() {
    const now = Date.now();
    const up = data.lessons.filter((l) => l.status === 'planned' && endMs(l) > now).sort(byStart);
    if (up[0]) return up[0].id;
    const all = data.lessons.filter((l) => l.status !== 'moved').sort((a, b) => byStart(b, a));
    return all[0]?.id ?? null;
  }
  const nextOf = (sid) => data.lessons.filter((l) => l.studentId === sid && l.status === 'planned' && endMs(l) > Date.now()).sort(byStart)[0] || null;

  async function load() {
    const [lessons, students, reminders, work] = await Promise.all([api('/api/lessons'), api('/api/students'), api('/api/reminders').catch(() => []), api('/api/work/summary').catch(() => null)]);
    data = { ...data, lessons, students, reminders, work };
    if (!lessons.some((l) => l.id === ui.sel)) {
      ui.sel = pickSel(); ui.step = 0; ui.foc = null;
      const l = cur(); setDay(l ? offOf(l.startsAt) : 0);
    }
    await loadPlan();
  }
  async function loadPlan() {
    data.plan = null; data.extra = null; data.prep = null;
    const l = cur();
    if (!l?.studentId) return;
    try { data.prep = await api(`/api/students/${l.studentId}/prep?lessonId=${encodeURIComponent(l.id)}`); } catch { data.prep = null; }
    try {
      const plans = (await api(`/api/plans?studentId=${encodeURIComponent(l.studentId)}`)).filter((p) => p.status !== 'finished');
      data.plan = plans.find((p) => p.lessonId === l.id) ?? plans[0] ?? null;
    } catch { data.plan = null; }
    try {
      const [diag, routes] = await Promise.all([api(`/api/students/${l.studentId}/diagnostics`).catch(() => []), api(`/api/routes?studentId=${encodeURIComponent(l.studentId)}`).catch(() => [])]);
      data.extra = { diag: diag[0] || null, route: routes[0] || null };
    } catch { data.extra = null; }
  }

  function bellHtml() {
    const rem = data.reminders.slice(0, 6);
    const att = attention();
    return `<div class="sg-pop" role="dialog" aria-label="Входящие">
      <h4>Входящие</h4>
      ${att.map((i) => `<button class="sg-it ${i.hot ? 'hot' : ''}" ${i.work ? `data-go-work="${i.work}"` : i.close ? `data-close="${i.close}"` : `data-open-lesson="${i.lesson}"`}>${esc(i.text)}</button>`).join('')}
      ${rem.map((r) => `<div class="sg-it rem"><span>${esc(r.text || r.lessonTopic || 'Напоминание')}<small>${esc(r.studentName || '')}</small></span>
        <span class="sg-r2"><button class="sg-sm" data-rem-done="${r.id}">Готово</button><button class="sg-sm" data-rem-snooze="${r.id}">+1 час</button></span></div>`).join('')}
      ${!att.length && !rem.length ? '<p class="sg-mu">Всё разобрано.</p>' : ''}</div>`;
  }

  function weekStrip() {
    const base = -WD() + 7 * ui.wk; const f = (d) => d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
    return `<div class="sg-wkbar"><div class="sg-wkn"><button class="sg-ib" data-wk="-1" aria-label="Прошлая неделя">‹</button><button class="sg-ib" data-wk="1" aria-label="Следующая неделя">›</button><b>${f(dateOf(base))} – ${f(dateOf(base + 6))}</b></div><button class="sg-b2" data-wk="0">Сегодня</button></div>
      <div class="sg-days">${[0, 1, 2, 3, 4, 5, 6].map((i) => { const o = base + i; const n = data.lessons.filter((x) => live(x) && offOf(x.startsAt) === o).length;
        return `<button class="sg-dy ${o === 0 ? 'td' : ''}" aria-pressed="${o === ui.day}" data-day="${o}"><small>${dateOf(o).toLocaleDateString('ru-RU', { weekday: 'short' })}</small><b>${dateOf(o).getDate()}</b><i>${n ? `${n} ${n === 1 ? 'урок' : n < 5 ? 'урока' : 'уроков'}` : 'свободно'}</i></button>`; }).join('')}</div>`;
  }

  function studentCard(l) {
    const s = data.students.find((x) => x.id === l.studentId); if (!s) return '';
    const d = data.extra?.diag; const r = data.extra?.route;
    const steps = r?.steps || []; const done = steps.filter((x) => x.status === 'done').length;
    return `<div class="sg-scard"><div class="sg-sch"><i class="sg-av" aria-hidden="true">${esc((s.fullName || '?').trim().charAt(0).toUpperCase())}</i><div class="sg-sct"><b>${esc(s.fullName)}</b><span class="sg-mu">${s.grade} класс</span></div><label class="sg-pcl">Цена урока<span><input type="number" min="0" step="100" value="${Number(s.defaultRate) || 0}" data-price="${s.id}" aria-label="Цена урока, рублей"> ₽</span></label></div>
      <div class="sg-facts">
      
      <div class="sg-fact"><span class="sg-mu">Цель</span>${esc(s.goals || 'Цель пока не задана')}</div>
      <div class="sg-fact"><span class="sg-mu">Диагностика</span>${d ? `${new Date(d.takenAt).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}. ${(() => { const by = (f) => (d.sections || []).filter((x) => f(x.score)).map((x) => x.skill).filter(Boolean); const a = by((n) => n >= 75); const g = by((n) => n < 45); const h = by((n) => n >= 45 && n < 75); return [a.length && `Уверенно: ${esc(a.join(', '))}`, h.length && `С подсказкой: ${esc(h.join(', '))}`, g.length && `Пока не освоено: ${esc(g.join(', '))}`].filter(Boolean).join('. ') || 'Разделы не заполнены'; })()}` : 'ещё не проводилась'}<br><span class="sg-mu">Маршрут:</span> ${steps.length ? `шаг ${Math.min(done + 1, steps.length)} из ${steps.length}` : 'появится после диагностики'}</div>
      ${data.prep ? `<div class="sg-fact"><span class="sg-mu">Деньги</span>${(() => { const m = data.prep.money; const bits = [m.debt > 0 ? `долг ${money(m.debt)}` : m.credit > 0 ? `аванс ${money(m.credit)}` : 'всё оплачено']; if (m.remaining !== null && m.remaining !== undefined) bits.push(`по абонементу осталось ${m.remaining}`); return bits.join(' · '); })()}</div>` : ''}
      </div>
      <div class="sg-row"><button class="sg-b2" data-timeline="${s.id}">Динамика ученика</button><button class="sg-b2" data-report="${s.id}">Отчёт для родителей</button><button class="sg-b2" data-diag="${s.id}">Провести диагностику</button><button class="sg-b2" data-card="${s.id}">Карточка ученика</button><button class="sg-b2" data-copy="${s.id}">Ссылка для ученика</button></div></div>`;
  }

  function render() {
    const l = cur(); const plan = data.plan;
    const count = attention().length + data.reminders.length;
    const dateStr = new Date().toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' });
    const dayList = data.lessons.filter((x) => x.status !== 'moved' && offOf(x.startsAt) === ui.day).sort(byStart);
    const bar = ui.home ? `<div class="sg-bar"><span class="sg-date">${esc(dateStr)}</span></div>` : `<div class="sg-bar"><button class="sg-b2" data-back>← К расписанию</button><span class="sg-date">Подготовка урока</span></div>`;
    if (!l) {
      const hasSt = (data.students || []).length > 0;
      view.innerHTML = `<div class="sg"><div class="sg-wrap">${bar}<h1 class="sg-h">${hasSt ? 'Назначьте первый урок' : 'Начнём с первого ученика'}</h1>
        <p class="sg-mu">Три шага — и платформа начнёт работать на вас.</p>
        <ol class="sg-steps">
          <li class="${hasSt ? 'done' : 'now'}"><span class="sg-sn1">${hasSt ? '✓' : '1'}</span><div><b>Добавьте ученика</b><small>Имя, класс и цель — этого достаточно.</small></div><button class="sg-b1" data-addst>+ Ученик</button></li>
          <li class="${hasSt ? 'now' : ''}"><span class="sg-sn1">2</span><div><b>Назначьте урок</b><small>Дата, время и тема. Появится в расписании.</small></div><button class="${hasSt ? 'sg-b1' : 'sg-b2'}" data-add>+ Урок</button></li>
          <li><span class="sg-sn1">3</span><div><b>Отправьте ученику ссылку</b><small>В карточке ученика кнопка «Ссылка для ученика» — он зайдёт без регистрации.</small></div><button class="sg-b2" data-gostudents>К ученикам</button></li>
        </ol></div></div>`;
      return bind();
    }
    const st = new Date(l.startsAt);
    const steps = plan?.steps ?? [];
    const c = Math.min(ui.step, Math.max(steps.length - 1, 0));
    const sc = sceneFor(l.topic, steps);
    const active = ui.foc && ui.foc.step === c ? ui.foc.k : c % sc.tok.length;
    const stat = LESSON_STATUS?.[l.status]?.[0] || l.status;
    const hs = hue(l.studentId);
    const activeStudents = data.students.filter((s) => s.status !== 'finished');
    const stepObj = steps[c];
    view.innerHTML = `<div class="sg"><div class="sg-wrap">${bar}
      <section class="sg-hero"><div><div class="sg-eye" id="sg-eye"></div><div class="sg-cd" id="sg-cd" role="timer" aria-label="До начала урока">--:--</div>
        <h1 class="sg-h">${esc(first(l.studentName))}: ${esc(l.topic || 'тема ещё не выбрана')}</h1>
        <div class="sg-chips"><span>${esc(dayShort(offOf(l.startsAt)))}, ${hm(st)} · ${l.durationMin || 60} мин</span><span class="${l.status === 'planned' ? '' : 'ac'}">${esc(stat)}</span>${l.grade ? `<span>${l.grade} класс</span>` : ''}${money(l.price) ? `<span>${money(l.price)}</span>` : ''}</div>
        <div class="sg-row"><button class="sg-b1" data-room="${l.id}" ${l.status === 'cancelled' ? 'disabled' : ''}>${l.status === 'done' ? 'Открыть урок' : 'Начать урок'}</button>${l.status === 'planned' || l.status === 'done' ? `<button class="sg-b2" data-close="${l.id}">${l.status === 'done' ? 'Итоги урока' : 'Закрыть урок'}</button>` : ''}${plan ? `<button class="sg-b2" data-approve ${plan.status === 'approved' ? 'disabled' : ''}>${plan.status === 'approved' ? '✓ Ход утверждён' : 'Утвердить ход'}</button>` : ''}</div>
        <div class="sg-row sub"><button class="sg-tx" data-mv>Перенести</button><button class="sg-tx" data-cn>${l.status === 'cancelled' ? 'Вернуть урок' : 'Отменить урок'}</button>${l.studentId ? `<button class="sg-tx" data-copy="${l.studentId}">Скопировать ссылку для ученика</button>` : ''}</div></div>
        <div class="sg-stage" id="sg-stage"><div class="sg-tilt">${sceneHtml(sc, active, esc)}</div></div></section>
      ${data.prep && !ui.home ? `<section><h2 class="sg-sec">Подготовка к уроку <span>сводка по прошлым занятиям ${esc(first(l.studentName))}</span></h2>${ctx.workView.prepHtml(data.prep)}</section>` : ''}
      <section>${studentCard(l)}</section>
      ${ui.home ? '' : `<section><h2 class="sg-sec">Ход урока</h2><div class="sg-flow">
        <div class="sg-fh"><div><div class="sg-eye">${esc(first(l.studentName))}</div><h3>${plan ? (plan.status === 'approved' ? 'Ход утверждён' : 'Черновик ждёт вашей проверки') : 'Сценария пока нет'}</h3></div>
          <div class="sg-row">${l.studentId ? `<button class="sg-b2" data-ai>${plan ? 'Смоделировать заново (ИИ)' : 'Смоделировать (ИИ)'}</button>` : ''}${l.studentId ? `<button class="sg-b2" data-tpl-apply>Из шаблона</button>` : ''}${plan ? `<button class="sg-b2" data-tpl-save>Сохранить как шаблон</button>` : ''}${plan ? `<button class="sg-b2" data-edit>${ui.edit ? 'Сохранить названия' : 'Править шаги'}</button>` : ''}</div></div>
        ${steps.length ? `<div class="sg-track" style="--p:${steps.length > 1 ? c / (steps.length - 1) * 100 : 0}">${steps.map((s, j) => `<div role="button" tabindex="0" class="sg-sn" data-step="${j}" ${j === c ? 'aria-current="true"' : ''}><i>${j < c ? '✓' : j + 1}</i>${ui.edit ? `<input data-noact aria-label="Шаг ${j + 1}" data-title="${j}" value="${esc(s.title)}">` : `<b>${esc(s.title)}</b>`}<small>${s.minutes} мин · ${j < c ? 'пройден' : j === c ? 'сейчас' : 'дальше'}</small></div>`).join('')}</div>
        <div class="sg-detail"><div class="sg-pane"><h5>Шаг ${c + 1}</h5><p>${esc(stepObj.description || 'Описание не заполнено.')}</p>${stepObj.materials?.length ? `<div class="sg-mat">${stepObj.materials.slice(0, 3).map((m) => `<span class="sg-chip">📄 ${esc(m.title)}</span>`).join('')}</div>` : '<div class="sg-mat none">Материал пока не добавлен <button class="sg-tx" data-lib>Выбрать в базе</button></div>'}</div><div class="sg-pane tea"><h5>🔒 Только для вас · ученик этого не видит</h5><p>${esc(plan.objective || 'Цель урока не задана.')}</p></div></div>`
          : '<p class="sg-mu">Нажмите «Смоделировать (ИИ)»: черновик построится по уровню ученика, вы проверите и утвердите.</p>'}</div></section>`}
      ${ui.rem ? `<div class="sg-pop left" role="dialog" aria-label="Важное"><h4>Ближайшее</h4>${data.lessons.filter((x) => live(x) && new Date(x.startsAt) > Date.now() && offOf(x.startsAt) === 0).sort(byStart).slice(0, 5).map((x) => `<button class="sg-it" data-sel="${x.id}">${hm(new Date(x.startsAt))} · ${esc(first(x.studentName))}</button>`).join('') || '<p class="sg-mu">Больше уроков сегодня нет.</p>'}</div>` : ''}
    </div></div>`;
    view.querySelector('.sg').style.setProperty('--hs', hs);
    bind(); tick(true);
  }

  function setDig(el, str) {
    const prev = el.dataset.v || ''; if (prev === str) return; el.dataset.v = str;
    el.innerHTML = [...str].map((ch, i) => `<span class="sg-dig${prev[i] !== undefined && prev[i] !== ch ? ' flip' : ''}">${ch}</span>`).join('');
  }

  function tick(first_ = false) {
    const l = cur(); if (!l) return;
    const cd = view.querySelector('#sg-cd'); if (!cd) return;
    const start = new Date(l.startsAt).getTime(); const end = endMs(l); const t = Date.now();
    const eye = view.querySelector('#sg-eye'); let txt; let label;
    if (l.status === 'cancelled') { txt = '—'; label = 'Урок отменён'; }
    else if (l.status === 'done') { txt = '✓'; label = 'Урок проведён'; }
    else if (t >= start && t < end) { txt = 'идёт'; label = 'Урок идёт сейчас'; }
    else if (t >= end) { txt = 'прошёл'; label = 'Время урока прошло'; }
    else {
      const s = Math.round((start - t) / 1000); const d = Math.floor(s / 86400); const h = Math.floor(s % 86400 / 3600); const mm = pad(Math.floor(s % 3600 / 60)); const ss = pad(s % 60);
      txt = d ? `${d} дн ${h} ч` : s >= 3600 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
      label = d ? 'До урока' : 'До урока';
    }
    if (first_) delete cd.dataset.v;
    setDig(cd, txt); if (eye) eye.textContent = label;
    const now = new Date(); const m = now.getHours() * 60 + now.getMinutes() - H0 * 60; const nl = view.querySelector('#sg-now');
    if (nl) nl.style.cssText = m >= 0 && m <= SPAN ? `left:${m / SPAN * 100}%` : 'display:none';
  }

  function confetti() {
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    const cols = ['#FF4D2E', '#2F5BFF', '#10A27A', '#FFC83D'];
    for (let i = 0; i < 30; i += 1) {
      const d = document.createElement('i');
      d.style.cssText = `position:fixed;left:50%;top:40%;width:8px;height:12px;border-radius:2px;background:${cols[i % 4]};z-index:3000;pointer-events:none`;
      document.body.append(d);
      const x = (Math.random() - 0.5) * 700; const y = -120 - Math.random() * 260;
      d.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${x}px,${y}px) rotate(${Math.random() * 540}deg)`, opacity: 1, offset: 0.45 }, { transform: `translate(${x * 1.1}px,${y + 520}px) rotate(${Math.random() * 900}deg)`, opacity: 0 }], { duration: 1500, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => d.remove();
    }
  }

  async function reload(keepScroll = true) { const y = window.scrollY; await load(); render(); if (keepScroll) window.scrollTo(0, y); }

  async function copyLink(studentId) {
    let link = await api(`/api/students/${studentId}/call-link`).catch(() => null);
    if (!link?.path) link = await api(`/api/students/${studentId}/call-link`, { method: 'PUT', body: {} });
    const url = `${(window.SLOVO_BASE || location.origin)}${link.path}`;
    try { await navigator.clipboard.writeText(url); toast('Ссылка для ученика скопирована. Регистрация ему не нужна'); } catch { toast(`Ссылка для ученика: ${url}`); }
  }

  function moveDialog(l) {
    const s = new Date(l.startsAt);
    const ymd = `${s.getFullYear()}-${pad(s.getMonth() + 1)}-${pad(s.getDate())}`;
    modal('Перенести урок', `<p class="sg-mu" style="margin:0 0 10px">${esc(first(l.studentName))} · ${esc(l.topic || 'тема не задана')}</p>
      <div class="form-row"><div class="field"><label>День</label><input class="input" type="date" id="mv-d" value="${ymd}"></div><div class="field"><label>Время</label><input class="input" type="time" id="mv-t" value="${hm(s)}"></div></div>
<div class="wk-seg" role="radiogroup" aria-label="Кто попросил"><label><input type="radio" name="mv-w" value="student" checked><span>Попросил ученик</span></label><label><input type="radio" name="mv-w" value="teacher"><span>Я</span></label></div>
      <label class="wk-lab">Причина <input class="input" id="mv-r" placeholder="Необязательно"></label>
      <p class="sg-err" id="mv-e" role="alert" style="color:#d4453b;min-height:20px;margin:6px 0"></p>
      <div class="modal-actions"><button class="btn primary" id="mv-ok">Перенести</button><button class="btn" id="mv-x">Отмена</button></div>`, (dlg, close) => {
      dlg.querySelector('#mv-x').onclick = close;
      dlg.querySelector('#mv-ok').onclick = async () => {
        const e = dlg.querySelector('#mv-e'); const d = dlg.querySelector('#mv-d').value; const t = dlg.querySelector('#mv-t').value;
        if (!d || !t) { e.textContent = 'Укажите день и время.'; return; }
        const ns = new Date(`${d}T${t}:00`); const ne = ns.getTime() + (l.durationMin || 60) * 60000;
        const clash = data.lessons.find((x) => x.id !== l.id && live(x) && new Date(x.startsAt).getTime() < ne && ns.getTime() < endMs(x));
        if (clash) { e.textContent = `Пересекается с уроком: ${first(clash.studentName)}, ${hm(new Date(clash.startsAt))}.`; return; }
        try { await api(`/api/lessons/${l.id}/move`, { method: 'POST', body: { startsAt: ns.toISOString(), reason: dlg.querySelector('#mv-r').value.trim() || 'перенесено в обзоре', initiator: dlg.querySelector('[name=mv-w]:checked').value } }); close(); toast(`Урок перенесён: ${dayShort(offOf(ns))}, ${hm(ns)}`); ui.sel = null; await reload(); } catch (err) { e.textContent = err.message; }
      };
    });
  }

  function cancelDialog(l) {
    modal('Отменить урок', `<p class="sg-mu" style="margin:0 0 10px">${esc(first(l.studentName))} · ${esc(l.topic || 'тема не задана')}</p>
      <div class="wk-seg" role="radiogroup" aria-label="Кто попросил"><label><input type="radio" name="cn-w" value="student" checked><span>Попросил ученик</span></label><label><input type="radio" name="cn-w" value="teacher"><span>Я</span></label></div>
      <label class="wk-lab">Причина <input class="input" id="cn-r" placeholder="Необязательно"></label>
      <p class="sg-mu" style="margin:6px 0">Отмена попадёт в «Работа → Пропуски»: там можно назначить отработку.</p>
      <p class="sg-err" id="cn-e" role="alert" style="color:#d4453b;min-height:20px;margin:6px 0"></p>
      <div class="modal-actions"><button class="btn primary" id="cn-ok">Отменить урок</button><button class="btn" id="cn-x">Не отменять</button></div>`, (dlg, close) => {
      dlg.querySelector('#cn-x').onclick = close;
      dlg.querySelector('#cn-ok').onclick = async () => {
        try {
          await api(`/api/lessons/${l.id}/cancel`, { method: 'POST', body: { reason: dlg.querySelector('#cn-r').value.trim() || 'отменено в обзоре', initiator: dlg.querySelector('[name=cn-w]:checked').value } });
          close(); toast('Урок отменён. Его можно вернуть'); await reload();
        } catch (err) { dlg.querySelector('#cn-e').textContent = err.message; }
      };
    });
  }

  function templateDialog(l) {
    api('/api/templates').then((list) => {
      modal('Применить шаблон', list.length
        ? `<p class="sg-mu" style="margin:0 0 10px">Появится черновик хода урока для ${esc(first(l.studentName))}. Его можно поправить и утвердить.</p><div class="sg-tpl">${list.map((t) => `<button class="sg-it" data-t-apply="${t.id}"><span>${esc(t.title)}<small>${t.steps.length} шагов · использован ${t.uses}</small></span></button>`).join('')}</div><div class="modal-actions"><button class="btn" id="tp-x">Закрыть</button></div>`
        : `<p class="sg-mu">Шаблонов пока нет. Когда сценарий получится, нажмите «Сохранить как шаблон».</p><div class="modal-actions"><button class="btn" id="tp-x">Закрыть</button></div>`, (dlg, close) => {
        dlg.querySelector('#tp-x').onclick = close;
        dlg.querySelectorAll('[data-t-apply]').forEach((b) => {
          b.onclick = async () => { try { await api(`/api/templates/${b.dataset.tApply}/apply`, { method: 'POST', body: { studentId: l.studentId, lessonId: l.id } }); close(); toast('Черновик хода урока создан'); await reload(); } catch (err) { toast(err.message); } };
        });
      });
    }).catch((err) => toast(err.message));
  }

  function saveTemplateDialog() {
    if (!data.plan) return;
    modal('Сохранить как шаблон', `<label class="wk-lab">Название <input class="input" id="tp-n" value="${esc(cur()?.topic || '')}" placeholder="Например: Причастие, 7 класс"></label>
      <p class="sg-mu" style="margin:6px 0">Имя ученика заменится на «{имя}»: шаблон можно применить к любому ученику.</p>
      <div class="modal-actions"><button class="btn primary" id="tp-ok">Сохранить</button><button class="btn" id="tp-x">Отмена</button></div>`, (dlg, close) => {
      dlg.querySelector('#tp-x').onclick = close;
      dlg.querySelector('#tp-ok').onclick = async () => { try { await api(`/api/plans/${data.plan.id}/save-template`, { method: 'POST', body: { title: dlg.querySelector('#tp-n').value.trim() } }); close(); toast('Шаблон сохранён: «Работа → Шаблоны»'); } catch (err) { toast(err.message); } };
    });
  }

  function bind() {
    const st = view.querySelector('#sg-stage');
    if (st) {
      st.onpointermove = (e) => { const r = st.getBoundingClientRect(); st.style.setProperty('--mx', ((e.clientX - r.left) / r.width - 0.5) * 2); st.style.setProperty('--my', ((e.clientY - r.top) / r.height - 0.5) * 2); };
      st.onpointerleave = () => { st.style.setProperty('--mx', 0); st.style.setProperty('--my', 0); };
    }
    view.querySelectorAll('.sg-b1:not(:disabled)').forEach((b) => {
      b.onpointermove = (e) => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${((e.clientX - r.left) / r.width - 0.5) * 8}px,${((e.clientY - r.top) / r.height - 0.5) * 6}px)`; };
      b.onpointerleave = () => { b.style.transform = ''; };
    });
    // перетаскивание урока по ленте (только запланированные)
    view.querySelectorAll('.sg-ls').forEach((b) => {
      b.onpointerdown = (e) => {
        const tl = view.querySelector('#sg-tl'); const r = tl.getBoundingClientRect(); const lesson = data.lessons.find((x) => x.id === b.dataset.t);
        const movable = lesson.status === 'planned';
        const s0 = new Date(lesson.startsAt); const m0 = s0.getHours() * 60 + s0.getMinutes(); const x0 = e.clientX; let moved = false; let m = m0; const dur = Number(b.dataset.dur);
        b.setPointerCapture(e.pointerId); if (movable) b.classList.add('dg');
        const mv = (ev) => { if (!movable) return; const dx = ev.clientX - x0; if (Math.abs(dx) > 4) moved = true; m = Math.max(H0 * 60, Math.min(H1 * 60 - dur, Math.round((m0 + dx / r.width * SPAN) / 15) * 15)); b.style.left = `${(m - H0 * 60) / SPAN * 100}%`; b.firstChild.textContent = `${pad(Math.floor(m / 60))}:${pad(m % 60)}`; };
        const up = async () => {
          b.removeEventListener('pointermove', mv); b.removeEventListener('pointerup', up);
          if (!moved) { ui.sel = lesson.id; ui.step = 0; ui.edit = false; ui.foc = null; await loadPlan(); render(); return; }
          const ns = new Date(s0); ns.setHours(Math.floor(m / 60), m % 60, 0, 0);
          try { await api(`/api/lessons/${lesson.id}/move`, { method: 'POST', body: { startsAt: ns.toISOString(), reason: 'перенесено в обзоре' } }); toast(`Урок перенесён на ${pad(Math.floor(m / 60))}:${pad(m % 60)}`); } catch (err) { toast(err.message); }
          reload();
        };
        b.addEventListener('pointermove', mv); b.addEventListener('pointerup', up);
      };
    });
  }

  view.addEventListener('click', async (e) => {
    if (state.route !== (ui.home ? 'overview' : 'prep')) return;
    const t = e.target; const g = (s) => t.closest(s);
    try {
      if (g('[data-bell]')) { ui.bell = !ui.bell; ui.rem = false; render(); return; }
      if (g('[data-rem]')) { ui.rem = !ui.rem; ui.bell = false; render(); return; }
      let b = g('[data-rem-done]'); if (b) { await api(`/api/reminders/${b.dataset.remDone}/done`, { method: 'POST' }); await reload(); return; }
      b = g('[data-rem-snooze]'); if (b) { await api(`/api/reminders/${b.dataset.remSnooze}/snooze`, { method: 'POST', body: { minutes: 60 } }); toast('Напомню через час'); await reload(); return; }
      b = g('[data-open-lesson]'); if (b) { ui.bell = false; openRoom(b.dataset.openLesson); return; }
      b = g('[data-go]'); if (b) { ctx.navigate(b.dataset.go); return; }
      b = g('[data-room]'); if (b) { openRoom(b.dataset.room); return; }
      b = g('[data-wk]'); if (b) { const v = Number(b.dataset.wk); if (v === 0) { setDay(0); } else { ui.wk += v; ui.day = -WD() + 7 * ui.wk; } render(); return; }
      b = g('[data-day]'); if (b) { ui.day = Number(b.dataset.day); render(); return; }
      b = g('[data-nd]'); if (b) { const steps = data.plan?.steps ?? []; ui.foc = { step: Math.min(ui.step, Math.max(steps.length - 1, 0)), k: Number(b.dataset.nd) }; render(); return; }
      b = g('[data-stu]'); if (b) {
        const n = nextOf(b.dataset.stu);
        if (n) { ui.sel = n.id; setDay(offOf(n.startsAt)); ui.step = 0; ui.edit = false; ui.foc = null; ui.rem = false; await loadPlan(); render(); view.querySelector('.sg-flow')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
        else renderStudentCardView(b.dataset.stu);
        return;
      }
      b = g('[data-sel]'); if (b) { ui.sel = b.dataset.sel; const l = cur(); if (l) setDay(offOf(l.startsAt)); ui.step = 0; ui.edit = false; ui.foc = null; ui.rem = false; await loadPlan(); render(); view.querySelector('.sg-flow')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      b = g('[data-step]'); if (b && !g('[data-noact]')) { ui.step = Number(b.dataset.step); ui.foc = null; render(); return; }
      if (g('[data-add]')) { const d = dateOf(ui.day); openLessonDialog(null, `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T16:00:00`); return; }
      if (g('[data-gostudents]')) { document.querySelector('[data-route="students"]')?.click(); return; }
      if (g('[data-addst]')) { openStudentDialog(null, () => reload()); return; }
      if (g('[data-lib]')) { ctx.navigate('base'); return; }
      if (g('[data-back]')) { ctx.navigate('lessons'); return; }
      b = g('[data-diag]'); if (b) { state.diagStudent = b.dataset.diag; ctx.navigate('diagnostic'); return; }
      b = g('[data-card]'); if (b) { renderStudentCardView(b.dataset.card); return; }
      b = g('[data-copy]'); if (b) { await copyLink(b.dataset.copy); return; }
      if (g('[data-mv]')) { const l = cur(); if (l) moveDialog(l); return; }
      if (g('[data-cn]')) {
        const l = cur(); if (!l) return;
        if (l.status === 'cancelled') { await api(`/api/lessons/${l.id}/restore`, { method: 'POST' }); toast('Урок возвращён в расписание'); await reload(); }
        else cancelDialog(l);
        return;
      }
      b = g('[data-close]'); if (b) {
        ui.bell = false;
        const l = data.lessons.find((x) => x.id === b.dataset.close); if (!l) return;
        ctx.workView.closeLessonDialog(l, async (res, missed) => { await reload(); if (!missed) confetti(); });
        return;
      }
      b = g('[data-accept]'); if (b) {
        await api(`/api/students/${b.dataset.sid}/accept-gaps`, { method: 'POST', body: { skills: JSON.parse(b.dataset.skills), to: b.dataset.accept } });
        toast(b.dataset.accept === 'route' ? 'Добавлено в маршрут' : 'Добавлено в повторение'); await reload(); return;
      }
      b = g('[data-go-work]'); if (b) { state.workTab = b.dataset.goWork; ctx.navigate('work'); return; }
      b = g('[data-report]'); if (b) { ctx.workView.reportDialog(b.dataset.report).catch((err) => toast(err.message)); return; }
      b = g('[data-timeline]'); if (b) { ctx.workView.timelineDialog(b.dataset.timeline).catch((err) => toast(err.message)); return; }
      if (g('[data-tpl-apply]')) { const l = cur(); if (l) templateDialog(l); return; }
      if (g('[data-tpl-save]')) { saveTemplateDialog(); return; }
      if (g('[data-approve]') && data.plan) { await api(`/api/plans/${data.plan.id}/approve`, { method: 'POST' }); toast('Ход урока утверждён'); await reload(); confetti(); return; }
      if (g('[data-edit]')) {
        if (ui.edit && data.plan) {
          const steps = data.plan.steps.map((s, j) => ({ ...s, title: view.querySelector(`[data-title="${j}"]`)?.value || s.title }));
          await api(`/api/plans/${data.plan.id}`, { method: 'PATCH', body: { steps } }); toast('Сохранено');
          ui.edit = false; await reload(); return;
        }
        ui.edit = true; render(); return;
      }
      if (g('[data-ai]')) { const l = cur(); ctx.aiView.openDraftDialog(l.studentId, async () => { await reload(); }); return; }
      if (ui.bell && !g('.sg-pop')) { ui.bell = false; render(); }
    } catch (err) { toast(err.message); }
  });
  view.addEventListener('change', async (e) => {
    if (state.route !== (ui.home ? 'overview' : 'prep')) return;
    const p = e.target.closest?.('[data-price]'); if (!p) return;
    const v = Number(p.value);
    if (!(v >= 0)) { toast('Цена должна быть числом'); return; }
    try { await api(`/api/students/${p.dataset.price}`, { method: 'PATCH', body: { defaultRate: v } }); toast(`Цена урока сохранена: ${money(v) || '0 ₽'}. Для новых занятий`); await reload(); } catch (err) { toast(err.message); }
  });
  document.addEventListener('keydown', async (e) => {
    if (state.route !== (ui.home ? 'overview' : 'prep')) return;
    if (e.key === 'Escape' && (ui.bell || ui.rem)) { ui.bell = false; ui.rem = false; render(); return; }
    const sn = e.target.closest?.('.sg-sn'); if (sn && (e.key === 'Enter' || e.key === ' ') && !e.target.matches('input')) { e.preventDefault(); sn.click(); return; }
    const lb = e.target.closest?.('.sg-ls');
    if (lb && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      e.preventDefault();
      const l = data.lessons.find((x) => x.id === lb.dataset.t); if (!l || l.status !== 'planned') return;
      const s = new Date(l.startsAt); const dur = l.durationMin || 60;
      let m = s.getHours() * 60 + s.getMinutes() + (e.key === 'ArrowRight' ? 15 : -15);
      m = Math.max(H0 * 60, Math.min(H1 * 60 - dur, m));
      const ns = new Date(s); ns.setHours(Math.floor(m / 60), m % 60, 0, 0);
      try { await api(`/api/lessons/${l.id}/move`, { method: 'POST', body: { startsAt: ns.toISOString(), reason: 'перенесено в обзоре' } }); await reload(); view.querySelector(`[data-t="${l.id}"]`)?.focus(); } catch (err) { toast(err.message); }
    }
  });

  async function renderPrep(opts = {}) {
    clearInterval(ui.timer);
    if (opts.lessonId) { ui.sel = opts.lessonId; ui.step = 0; ui.edit = false; ui.foc = null; }
    await load(); render();
    ui.timer = setInterval(() => { if (state.route !== (ui.home ? 'overview' : 'prep')) { clearInterval(ui.timer); return; } tick(); }, 1000);
  }
  return { renderPrep };
}
