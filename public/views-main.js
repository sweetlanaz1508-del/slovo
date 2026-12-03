// Главная преподавателя: неделя на 7 дней (сегодня и следующие шесть) и единый блок «Актуальные задачи».
// Полные списки учеников, домашних заданий и финансов здесь не дублируются: у каждой записи есть переход к ученику, занятию или заданию.

import { createSignalView } from './views-signal.js';

export function createMainView(ctx) {
  const { api, esc, view, toast, state, openRoom, openLessonDialog, openStudentDialog, renderStudentCardView, home } = ctx;
  const { dayStart, addDays, sameDay, hhmm, DAYS, MONTHS_GEN, money } = home;

  const pl = (n, a, b, c) => (n % 10 === 1 && n % 100 !== 11 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? b : c);
  const first = (n) => String(n || '').trim().split(/\s+/)[0] || '';
  const live = (l) => l.status !== 'cancelled' && l.status !== 'canceled' && l.status !== 'moved';
  const endMs = (l) => new Date(l.startsAt).getTime() + (l.durationMin || 60) * 60000;

  async function load() {
    const [lessons, students, reminders, tasks, review, toCheck, plans] = await Promise.all([
      api('/api/lessons'), api('/api/students'),
      api('/api/reminders').catch(() => []),
      api('/api/tasks?status=open').catch(() => []),
      api('/api/review?status=open&dueOnly=1').catch(() => []),
      api('/api/submissions').catch(() => []),
      api('/api/plans').catch(() => []),
    ]);
    state.lessons = lessons; state.students = students;
    return { lessons, students, reminders, tasks, review, toCheck, plans };
  }

  // Актуальные задачи: каждая запись ведёт к ученику, занятию или заданию.
  function buildItems(d) {
    const now = Date.now(); const items = [];
    const week = now + 7 * 86400000;
    d.lessons.filter((l) => l.status === 'planned' && endMs(l) < now).forEach((l) => items.push({
      tone: 'hot', kind: 'Итоги занятия', text: `${first(l.studentName) || 'Занятие'}: отметьте, как прошло`, lesson: l.id, act: 'close', actText: 'Закрыть занятие', student: l.studentId,
    }));
    d.toCheck.forEach((s) => items.push({
      tone: 'hot', kind: 'Домашнее задание', text: `${first(s.studentName)}: «${s.assignmentTitle}» ждёт проверки`, student: s.studentId, act: 'check', actText: 'Проверить',
    }));
    const planned = new Set(d.plans.filter((p) => p.lessonId).map((p) => p.lessonId));
    d.lessons.filter((l) => live(l) && l.status === 'planned' && l.studentId && new Date(l.startsAt).getTime() > now && new Date(l.startsAt).getTime() < week && !planned.has(l.id)).slice(0, 5).forEach((l) => {
      const d0 = new Date(l.startsAt);
      items.push({ tone: 'info', kind: 'Подготовка урока', text: `${first(l.studentName)}, ${sameDay(d0, new Date()) ? 'сегодня' : DAYS[d0.getDay()] + ' ' + d0.getDate() + ' ' + MONTHS_GEN[d0.getMonth()]} в ${hhmm(d0)}: сценарий не подготовлен`, lesson: l.id, act: 'prep', actText: 'Подготовить урок', student: l.studentId });
    });
    d.tasks.forEach((t) => items.push({
      tone: t.overdue ? 'hot' : 'task', kind: t.overdue ? 'Задача просрочена' : 'Задача', text: t.title + (t.studentName ? ` · ${first(t.studentName)}` : ''), task: t.id, student: t.studentId, lesson: t.lessonId, act: 'task', actText: 'Готово',
    }));
    d.reminders.slice(0, 6).forEach((r) => items.push({
      tone: 'info', kind: 'Напоминание', text: `${r.text || r.lessonTopic || 'Напоминание'}${r.studentName ? ` · ${first(r.studentName)}` : ''}`, rem: r.id, lesson: r.lessonId || '', student: r.studentId, act: 'rem', actText: 'Готово',
    }));
    // Короткое напоминание о повторении: подробности и действия — в карточке ученика
    const bySt = new Map();
    d.review.forEach((r) => { const a = bySt.get(r.studentId) || { name: r.studentName, titles: [] }; a.titles.push(r.title); bySt.set(r.studentId, a); });
    bySt.forEach((a, sid) => items.push({
      tone: 'info', kind: 'Повторение', text: `${first(a.name)}: пора вернуться к ${a.titles.slice(0, 2).join('; ')}${a.titles.length > 2 ? ` и ещё ${a.titles.length - 2}` : ''}`, student: sid, act: 'student', actText: 'Открыть карточку',
    }));
    return items;
  }

  function weekHtml(d) {
    const today = dayStart(new Date());
    const days = Array.from({ length: 7 }, (_, i) => addDays(today, i));
    return `<div class="mn-week" role="list">${days.map((day) => {
      const list = d.lessons.filter((l) => l.status !== 'moved' && sameDay(l.startsAt, day)).sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt));
      const sum = list.filter(live).reduce((s, l) => s + (Number(l.price) || 0), 0);
      return `<div class="mn-day ${sameDay(day, today) ? 'today' : ''}" role="listitem">
        <div class="mn-dh"><b>${sameDay(day, today) ? 'Сегодня' : DAYS[day.getDay()]}</b><span>${day.getDate()} ${MONTHS_GEN[day.getMonth()]}</span></div>
        ${list.length ? list.map((l) => {
          const st = new Date(l.startsAt); const canc = !live(l); const done = l.status === 'done' || l.status === 'completed';
          const future = !canc && !done && st.getTime() > Date.now() - 3600000;
          return `<article class="mn-ls ${canc ? 'is-cancelled' : ''} ${done ? 'is-done' : ''}" data-lesson="${l.id}">
            <div class="mn-t">${hhmm(st)}–${hhmm(new Date(endMs(l)))} <em>${money(l.price) || ''}</em></div>
            ${l.studentId ? `<button class="mn-name" data-student="${l.studentId}">${esc(l.studentName || 'Ученик')}</button>` : '<span class="mn-name plain">Без ученика</span>'}
            <div class="mn-tp">${esc(canc ? 'отменено' : done ? 'проведено' : (l.topic || 'тема не задана'))}</div>
            ${future ? `<div class="mn-act">${l.studentId ? `<button class="btn sm" data-prep="${l.id}">Подготовка</button>` : ''}${sameDay(new Date(l.startsAt), new Date()) ? `<button class="btn sm primary" data-room="${l.id}">Начать</button>` : ''}</div>` : ''}
          </article>`;
        }).join('') : '<div class="mn-free">свободно</div>'}
        ${list.length ? `<div class="mn-sum">${money(sum) ? `${money(sum)}` : ''}</div>` : ''}
      </div>`;
    }).join('')}</div>`;
  }

  function tasksHtml(items) {
    return `<ul class="mn-tasks">${items.map((i, n) => `<li class="mn-task ${i.tone}">
      <span class="mn-kind">${esc(i.kind)}</span>
      <span class="mn-tx">${esc(i.text)}</span>
      <span class="mn-ac">
        <button class="btn sm ${i.act === 'task' || i.act === 'rem' ? '' : 'primary'}" data-do="${n}">${esc(i.actText)}</button>
        ${i.student && i.act !== 'student' ? `<button class="btn sm" data-card="${i.student}">Карточка ученика</button>` : ''}
        ${i.act === 'rem' ? `<button class="btn sm" data-snooze="${n}">+1 час</button>` : ''}
      </span></li>`).join('')}</ul>`;
  }


  function statsHtml(d) {
    const t = Date.now();
    const today = d.lessons.filter((l) => live(l) && sameDay(l.startsAt, new Date()));
    const wkEnd = addDays(dayStart(new Date()), 7).getTime();
    const week = d.lessons.filter((l) => live(l) && new Date(l.startsAt).getTime() >= dayStart(new Date()).getTime() && new Date(l.startsAt).getTime() < wkEnd);
    const sum = week.reduce((a, l) => a + (Number(l.price) || 0), 0);
    const stat = (n, t2, id) => `<button class="mn-stat" ${id ? `data-go="${id}"` : ''}><b>${n}</b><span>${t2}</span></button>`;
    return `<div class="mn-stats">${stat(today.length, pl(today.length, 'занятие сегодня', 'занятия сегодня', 'занятий сегодня'), 'schedule')}${stat(week.length, 'на неделе', 'schedule')}${stat(d.toCheck ? d.toCheck.length : 0, 'работ на проверку', 'assignments')}${stat(d.students.filter((x) => x.status !== 'archived').length, 'учеников', 'students')}${sum ? `<div class="mn-stat static"><b>${money(sum)}</b><span>за неделю</span></div>` : ''}</div>`;
  }

  async function renderMain() {
    const d = await load();
    const items = buildItems(d);
    const dateStr = new Date().toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' });
    view.innerHTML = `<div class="mn">
      <div class="page-head"><div><p class="page-sub mn-date">${esc(dateStr)}</p></div>
        <div class="toolbar" style="margin:0"><button class="btn" id="mn-st">+ Ученик</button><button class="btn primary" id="mn-ls">+ Занятие</button></div></div>
      <div id="mn-signal"></div>
      ${statsHtml(d)}
      <section class="mn-sec"><h2>Актуальные задачи ${items.length ? `<span class="mn-cnt">${items.length}</span>` : ''}</h2>
        <form class="mn-add" id="mn-form"><input class="input" id="mn-new" placeholder="Новая задача или напоминание для себя" aria-label="Новая задача" maxlength="200" /><button class="btn" type="submit">Добавить</button></form>
        ${items.length ? tasksHtml(items) : '<p class="small mn-empty">Срочного нет: занятия отмечены, проверять нечего.</p>'}
      </section>
      <section class="mn-sec"><h2>Неделя <span class="small">сегодня и шесть следующих дней</span></h2>${weekHtml(d)}</section>
    </div>`;

    { const holder = view.querySelector('#mn-signal'); if (holder) { const sv = createSignalView({ ...ctx, view: holder }, { home: true }); sv.renderPrep({}).catch((e) => { holder.innerHTML = `<p class="small">${esc(e.message)}</p>`; }); } }
    view.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => ctx.navigate(b.dataset.go); });
    view.querySelectorAll('[data-hero="new"]').forEach((b) => { b.onclick = () => openLessonDialog(); });
    view.querySelector('#mn-ls').onclick = () => openLessonDialog();
    view.querySelector('#mn-st').onclick = () => openStudentDialog(null, () => renderMain());
    view.querySelector('#mn-form').onsubmit = async (e) => {
      e.preventDefault();
      const v = view.querySelector('#mn-new').value.trim(); if (!v) return;
      try { await api('/api/tasks', { method: 'POST', body: { title: v } }); await renderMain(); } catch (err) { toast(err.message); }
    };
    view.querySelectorAll('[data-student]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); renderStudentCardView(b.dataset.student); }; });
    view.querySelectorAll('[data-card]').forEach((b) => { b.onclick = () => renderStudentCardView(b.dataset.card); });
    view.querySelectorAll('[data-room]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); openRoom(b.dataset.room); }; });
    view.querySelectorAll('[data-prep]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); ctx.openPrep(b.dataset.prep); }; });
    view.querySelectorAll('.mn-ls').forEach((c) => { c.onclick = () => openLessonDialog(d.lessons.find((l) => l.id === c.dataset.lesson)); });
    view.querySelectorAll('[data-snooze]').forEach((b) => { b.onclick = async () => { const i = items[Number(b.dataset.snooze)]; try { await api(`/api/reminders/${i.rem}/snooze`, { method: 'POST', body: { minutes: 60 } }); toast('Напомню через час'); await renderMain(); } catch (err) { toast(err.message); } }; });
    view.querySelectorAll('[data-do]').forEach((b) => {
      b.onclick = async () => {
        const i = items[Number(b.dataset.do)];
        try {
          if (i.act === 'close') { const l = d.lessons.find((x) => x.id === i.lesson); ctx.workView.closeLessonDialog(l, () => renderMain()); return; }
          if (i.act === 'prep') { ctx.openPrep(i.lesson); return; }
          if (i.act === 'check') { state.assignTab = 'check'; ctx.navigate('assignments'); return; }
          if (i.act === 'student') { renderStudentCardView(i.student); return; }
          if (i.act === 'task') { await api(`/api/tasks/${i.task}`, { method: 'PATCH', body: { status: 'done' } }); await renderMain(); return; }
          if (i.act === 'rem') { await api(`/api/reminders/${i.rem}/done`, { method: 'POST' }); await renderMain(); }
        } catch (err) { toast(err.message); }
      };
    });
  }

  return { renderMain };
}
