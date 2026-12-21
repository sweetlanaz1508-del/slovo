// Раздел «Работа»: задачи, повторение, пропуски, деньги, шаблоны + окна «Закрыть урок» и «Динамика ученика».
// Всё связано с учеником и уроком: платформа помнит за преподавателя и подсказывает следующий шаг.

export function createWorkView(ctx) {
  const { api, esc, view, toast, state, modal } = ctx;
  const TABS = [['tasks', 'Задачи'], ['review', 'Повторение'], ['absences', 'Пропуски'], ['money', 'Деньги'], ['templates', 'Шаблоны'], ['link', 'Связь']];
  const ui = { tab: 'tasks', money: null, open: new Set() };
  const DAY = 864e5;
  const rub = (v) => `${Number(v || 0).toLocaleString('ru-RU')} ₽`;
  const day = (iso) => (iso ? new Date(iso).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }) : '');
  const dayShort = (iso) => (iso ? new Date(iso).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' }) : '');
  const first = (n) => String(n || '').trim().split(/\s+/)[0] || '';
  const plural = (n, a, b, c) => (n % 10 === 1 && n % 100 !== 11 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? b : c);
  function rel(iso) {
    const d = Math.round((new Date(iso) - Date.now()) / DAY);
    if (d < 0) return `просрочено на ${-d} ${plural(-d, 'день', 'дня', 'дней')}`;
    if (d === 0) return 'сегодня';
    if (d === 1) return 'завтра';
    return `через ${d} ${plural(d, 'день', 'дня', 'дней')}`;
  }
  const localInput = (d) => { const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };

  /* ---------- Закрытие урока ---------- */
  async function closeLessonDialog(lesson, onDone) {
    let note = null; let money = null;
    try { [note, money] = await Promise.all([api(`/api/lessons/${lesson.id}/note`).catch(() => null), lesson.studentId ? api(`/api/students/${lesson.studentId}/money`).catch(() => null) : null]); } catch { /* без подсказок */ }
    const price = lesson.price ?? money?.rate ?? 0;
    const credit = money?.credit || 0;
    modal('Закрыть урок', `
      <p class="sg-mu" style="margin:0 0 12px">${esc(first(lesson.studentName))} · ${esc(lesson.topic || 'тема не задана')}</p>
      <div class="wk-seg" role="radiogroup" aria-label="Результат урока">
        <label><input type="radio" name="cl-r" value="done" checked><span>Урок прошёл</span></label>
        <label><input type="radio" name="cl-r" value="missed"><span>Ученик не пришёл</span></label>
      </div>
      <div id="cl-done" class="wk-form">
        <label>Что получилось<textarea id="cl-l" rows="2" placeholder="Каждая тема с новой строки">${esc(note?.learned || '')}</textarea></label>
        <label>Что не закрепилось <em>— попадёт в повторение</em><textarea id="cl-s" rows="2" placeholder="Например: н и нн в причастиях">${esc(note?.shaky || '')}</textarea></label>
        <div class="wk-two"><label>Домашнее задание<input id="cl-h" value="${esc(note?.homework || '')}" placeholder="Что задали"></label>
        <label>В следующий раз<input id="cl-n" value="${esc(note?.nextFocus || '')}" placeholder="Что взять в работу"></label></div>
        ${price ? `<label class="wk-chk"><input type="checkbox" id="cl-p" ${lesson.paid || credit >= price ? 'checked' : ''}><span>Урок оплачен · ${rub(price)}${credit >= price ? `<small>Хватает аванса ${rub(credit)}: спишется автоматически</small>` : ''}</span></label>` : ''}
      </div>
      <div id="cl-miss" class="wk-form" hidden><label>Причина<input id="cl-r2" placeholder="Не пришёл, не предупредил"></label><p class="sg-mu" style="margin:0">Пропуск попадёт в раздел «Пропуски»: там можно назначить отработку.</p></div>
      <p class="wk-err" id="cl-e" role="alert"></p>
      <div class="modal-actions"><button class="btn primary" id="cl-ok">Сохранить итоги</button><button class="btn" id="cl-x">Отмена</button></div>`, (dlg, close) => {
      const radios = dlg.querySelectorAll('[name=cl-r]');
      const sync = () => { const m = dlg.querySelector('[name=cl-r]:checked').value === 'missed'; dlg.querySelector('#cl-done').hidden = m; dlg.querySelector('#cl-miss').hidden = !m; };
      radios.forEach((r) => { r.onchange = sync; });
      dlg.querySelector('#cl-x').onclick = close;
      dlg.querySelector('#cl-ok').onclick = async () => {
        const missed = dlg.querySelector('[name=cl-r]:checked').value === 'missed';
        const v = (s) => dlg.querySelector(s)?.value.trim() || '';
        try {
          const res = await api(`/api/lessons/${lesson.id}/close`, { method: 'POST', body: missed ? { result: 'missed', reason: v('#cl-r2') } : { result: 'done', learned: v('#cl-l'), shaky: v('#cl-s'), homework: v('#cl-h'), nextFocus: v('#cl-n'), paid: Boolean(dlg.querySelector('#cl-p')?.checked) } });
          close();
          const bits = [];
          if (missed) bits.push('Пропуск записан, отработку можно назначить в «Пропусках»');
          else {
            bits.push('Урок закрыт');
            if (res.review.length) bits.push(`в повторение: ${res.review.length}`);
            if (res.tasks.length) bits.push(`задач: ${res.tasks.length}`);
            if (res.resolved.length) bits.push(`подтверждено: ${res.resolved.length}`);
          }
          toast(bits.join(' · '));
          onDone?.(res, missed);
        } catch (e) { dlg.querySelector('#cl-e').textContent = e.message; }
      };
    });
  }

  /* ---------- Динамика ученика ---------- */
  const KIND = { diagnostic: ['Диагностика', 'bl'], learned: ['Получилось', 'ok'], shaky: ['Не закрепилось', 'ac'], solved: ['Решено', 'ok'], cancelled: ['Отмена', ''], moved: ['Перенос', ''], missed: ['Пропуск', 'ac'] };
  const SK = { solved: ['решено', 'ok'], improved: ['стало лучше', 'bl'], same: ['без изменений', ''], worse: ['стало хуже', 'ac'] };
  const picture = (v) => [v.strong.length && `<b>уверенно:</b> ${esc(v.strong.join(', '))}`, v.hint.length && `<b>с подсказкой:</b> ${esc(v.hint.join(', '))}`, v.gaps.length && `<b>пока не освоено:</b> ${esc(v.gaps.join(', '))}`].filter(Boolean).join('<br>') || 'разделы не заполнены';
  async function timelineDialog(studentId) {
    const t = await api(`/api/students/${studentId}/timeline`);
    const head = t.start
      ? `<div class="wk-pic"><h4 class="wk-h4">С чего начали · ${day(t.start.at)}</h4><p>${picture(t.start)}</p></div>${t.now ? `<div class="wk-pic"><h4 class="wk-h4">Сейчас · ${day(t.now.at)}</h4><p>${picture(t.now)}</p></div>` : '<p class="sg-mu">Повторная диагностика покажет, что изменилось.</p>'}`
      : '<p class="wk-head">Диагностики пока не было. Проведите первую: она станет точкой отсчёта.</p>';
    modal(`Динамика: ${first(t.student.name)}`, `${head}
      <div class="wk-stats"><span><b>${t.lessonsDone}</b> ${plural(t.lessonsDone, 'урок проведён', 'урока проведено', 'уроков проведено')}</span><span><b>${t.solved}</b> ${plural(t.solved, 'проблема решена', 'проблемы решены', 'проблем решено')}</span><span><b>${t.open}</b> в работе</span></div>
      ${t.skills.length ? `<h4 class="wk-h4">Что изменилось по разделам</h4><div class="wk-skills">${t.skills.map((s) => `<div><span>${esc(s.skill)}</span><i>${esc(s.fromLabel)} → ${esc(s.toLabel)}</i><em class="wk-tag ${SK[s.status][1]}">${SK[s.status][0]}</em></div>`).join('')}</div>` : ''}
      <h4 class="wk-h4">Что происходило</h4>
      ${t.events.length ? `<ol class="wk-ev">${t.events.map((e) => `<li><time>${dayShort(e.at)}</time><span class="wk-tag ${(KIND[e.kind] || ['', ''])[1]}">${esc((KIND[e.kind] || [e.title])[0])}</span><span>${esc(e.text || e.title)}${e.topic ? ` <small>· ${esc(e.topic)}</small>` : ''}</span></li>`).join('')}</ol>` : '<p class="sg-mu">Записей пока нет. Они появятся после первого закрытого урока.</p>'}
      <div class="modal-actions"><button class="btn" id="tl-x">Закрыть</button></div>`, (dlg, close) => { dlg.querySelector('#tl-x').onclick = close; });
  }

  /* ---------- Карточка «Подготовка к уроку» (для обзора) ---------- */
  const SUG = { diagnostic: 'Диагностика', homework: 'ДЗ', review: 'Повторить', recurring: 'Повторяется', plan: 'Ваша заметка', skill: 'Навык', makeup: 'Отработка' };
  function prepHtml(p) {
    const m = p.money || {};
    const chips = [];
    if (m.debt > 0) chips.push(`<span class="ac">Долг ${rub(m.debt)}</span>`);
    if (m.remaining !== null && m.remaining !== undefined) chips.push(`<span>По абонементу осталось ${m.remaining}</span>`);
    if (p.makeups) chips.push(`<span class="ac">Ждёт отработки: ${p.makeups}</span>`);
    if (p.dueReview) chips.push(`<span class="ac">Пора повторить: ${p.dueReview}</span>`);
    return `<div class="wk-prep"><p class="wk-sum">${esc(p.summary)}</p>
      ${p.suggestions.length ? `<ul class="wk-sug">${p.suggestions.map((s) => `<li><b>${esc(SUG[s.kind] || 'Совет')}</b><span>${esc(s.text)}<small>${esc(s.why)}</small>${s.kind === 'diagnostic' ? `<span class="wk-acts" style="margin-top:8px"><button class="sg-sm" data-accept="review" data-skills="${esc(JSON.stringify(s.skills))}" data-sid="${p.student.id}">В повторение</button><button class="sg-sm" data-accept="route" data-skills="${esc(JSON.stringify(s.skills))}" data-sid="${p.student.id}">В маршрут</button></span>` : ''}</span></li>`).join('')}</ul>` : '<p class="sg-mu">Подсказок пока нет: после закрытия урока они появятся сами.</p>'}
      <div class="sg-chips" style="margin:0 0 4px">${chips.join('')}</div>
      <div class="sg-row"><button class="sg-b2" data-go-work="review">Повторение</button><button class="sg-b2" data-timeline="${p.student.id}">Динамика ученика</button></div></div>`;
  }

  /* ---------- Раздел «Работа» ---------- */
  async function renderWork() {
    ui.sum = await api('/api/work/summary');
    ui.students = (await api('/api/students')).filter((s) => s.status !== 'finished');
    if (state.workTab) { ui.tab = state.workTab; state.workTab = null; }
    await draw();
  }
  const stu = (selected = '', any = 'Без ученика') => `<option value="">${any}</option>${ui.students.map((s) => `<option value="${s.id}" ${s.id === selected ? 'selected' : ''}>${esc(s.fullName)}</option>`).join('')}`;

  async function draw() {
    const s = ui.sum;
    const stat = (n, label, tab, hot) => `<button class="sg-sc wk-stat ${hot && n ? 'hot' : ''}" data-tab="${tab}"><b>${n}</b><small>${label}</small></button>`;
    view.innerHTML = `<div class="sg wk"><div class="sg-wrap">
      <div><h1 class="sg-h" style="margin-top:0">Работа</h1><p class="sg-mu" style="margin:0">Что нужно сделать, повторить и учесть. Всё привязано к ученику и уроку.</p></div>
      <div class="wk-stats4">${stat(s.toClose, 'уроков без итогов', 'tasks', true)}${stat(s.reviewDue, 'тем пора повторить', 'review', true)}${stat(s.makeups, 'пропусков без отработки', 'absences', true)}${stat(rub(s.debt), `долг${s.debtors ? `: ${s.debtors} ${plural(s.debtors, 'ученик', 'ученика', 'учеников')}` : ''}`, 'money', s.debt)}</div>
      <div class="wk-tabs" role="tablist">${TABS.map(([k, n]) => `<button role="tab" aria-selected="${k === ui.tab}" data-tab="${k}">${n}</button>`).join('')}</div>
      <div id="wk-body"></div></div></div>`;
    await drawTab();
  }

  async function drawTab() {
    const body = view.querySelector('#wk-body'); if (!body) return;
    if (ui.tab === 'tasks') return drawTasks(body);
    if (ui.tab === 'review') return drawReview(body);
    if (ui.tab === 'absences') return drawAbsences(body);
    if (ui.tab === 'money') return drawMoney(body);
    if (ui.tab === 'link') return drawLink(body);
    return drawTemplates(body);
  }

  async function drawTasks(body) {
    const all = await api('/api/tasks?status=all');
    const open = all.filter((t) => t.status !== 'done'); const done = all.filter((t) => t.status === 'done').slice(0, 10);
    const item = (t) => `<li class="wk-row ${t.status === 'done' ? 'dn' : ''}"><button class="wk-tick" data-task="${t.id}" aria-label="${t.status === 'done' ? 'Вернуть в работу' : 'Отметить выполненной'}" aria-pressed="${t.status === 'done'}">${t.status === 'done' ? '✓' : ''}</button>
      <span class="wk-main"><b>${esc(t.title)}</b><small>${[t.studentName && esc(first(t.studentName)), t.lessonStartsAt && `к уроку ${dayShort(t.lessonStartsAt)}`, t.dueAt && `${t.overdue ? '<i class="ac">' : '<i>'}срок: ${dayShort(t.dueAt)}</i>`].filter(Boolean).join(' · ')}</small></span>
      <button class="wk-x" data-deltask="${t.id}" aria-label="Удалить задачу">×</button></li>`;
    body.innerHTML = `<form class="wk-add" id="tk-form"><input id="tk-t" placeholder="Новая задача: что сделать" required aria-label="Задача"><select id="tk-s" aria-label="Ученик">${stu()}</select><select id="tk-k" aria-label="Вид"><option value="other">Другое</option><option value="write">Написать</option><option value="check">Проверить</option><option value="prepare">Подготовить</option></select><input type="date" id="tk-d" aria-label="Срок"><button class="sg-b1" type="submit">Добавить</button></form>
      <ul class="wk-list">${open.map(item).join('') || '<li class="sg-mu" style="padding:18px 0">Открытых задач нет. Домашние задания и подготовка к урокам появятся здесь после закрытия урока.</li>'}</ul>
      ${done.length ? `<details class="wk-more"><summary>Выполнено: ${done.length}</summary><ul class="wk-list">${done.map(item).join('')}</ul></details>` : ''}`;
  }

  async function drawReview(body) {
    const items = await api('/api/review?status=open');
    const dots = (r) => Array.from({ length: r.stages }, (_, i) => `<i class="${i < r.stage - 1 ? 'on' : ''}"></i>`).join('');
    const group = new Map();
    for (const r of items) { if (!group.has(r.studentId)) group.set(r.studentId, { name: r.studentName, list: [] }); group.get(r.studentId).list.push(r); }
    body.innerHTML = `<form class="wk-add" id="rv-form"><select id="rv-s" required aria-label="Ученик"><option value="">Ученик</option>${ui.students.map((s) => `<option value="${s.id}">${esc(s.fullName)}</option>`).join('')}</select><input id="rv-t" placeholder="Тема или навык, к которому нужно вернуться" required aria-label="Тема"><button class="sg-b1" type="submit">Добавить</button></form>
      <p class="sg-mu" style="margin:0 0 6px">Тема возвращается через 2, 5, 12, 30 и 60 дней. «Получилось» отодвигает срок, «Не получилось» начинает заново.</p>
      ${[...group.entries()].map(([sid, g]) => `<h3 class="wk-grp">${esc(g.name)}</h3><ul class="wk-list">${g.list.map((r) => `<li class="wk-row"><span class="wk-main"><b>${esc(r.title)}</b><small>${r.source === 'diagnostic' ? 'из диагностики · ' : r.source === 'manual' ? 'добавлено вручную · ' : ''}<i class="${r.overdue ? 'ac' : ''}">${rel(r.dueAt)}</i></small></span><span class="wk-dots" title="Этап ${r.stage} из ${r.stages}">${dots(r)}</span>
        <span class="wk-acts"><button class="sg-sm" data-rv="${r.id}" data-ok="1">Получилось</button><button class="sg-sm" data-rv="${r.id}" data-ok="0">Не получилось</button><button class="wk-x" data-rvdone="${r.id}" aria-label="Закрыть тему как решённую" title="Решено">✓</button></span></li>`).join('')}</ul>`).join('') || '<p class="sg-mu" style="padding:18px 0">Список пуст. Темы попадают сюда сами: из пункта «Не закрепилось» при закрытии урока и из слабых разделов диагностики.</p>'}`;
  }

  const ABS = { cancelled: 'Отмена', moved: 'Перенос', missed: 'Пропуск' };
  const WHO = { student: 'по инициативе ученика', teacher: 'по вашей инициативе', unknown: '' };
  const MK = { needed: ['Нужна отработка', 'ac'], scheduled: ['Отработка назначена', 'bl'], done: ['Отработано', 'ok'], none: ['Отработка не нужна', ''] };
  async function drawAbsences(body) {
    const all = await api('/api/absences');
    const pend = all.filter((a) => a.kind !== 'moved' && ['needed', 'scheduled'].includes(a.makeup));
    const rest = all.filter((a) => !pend.includes(a)).slice(0, 25);
    const row = (a, actions) => `<li class="wk-row"><span class="wk-main"><b>${esc(first(a.studentName))}: ${esc(a.lessonTopic || 'урок')}</b><small>${ABS[a.kind]} · был ${day(a.originalStartsAt)} ${WHO[a.initiator]}${a.reason ? ` · ${esc(a.reason)}` : ''}${a.makeupStartsAt ? ` · отработка ${day(a.makeupStartsAt)}` : ''}</small></span><span class="wk-tag ${MK[a.makeup][1]}">${a.kind === 'moved' ? 'Перенесён' : MK[a.makeup][0]}</span>${actions}</li>`;
    body.innerHTML = `<h3 class="wk-grp">Ждут решения: ${pend.length}</h3><ul class="wk-list">${pend.map((a) => row(a, `<span class="wk-acts">${a.makeup === 'needed' ? `<button class="sg-sm" data-mk="${a.id}">Назначить отработку</button><button class="sg-sm" data-abs="${a.id}" data-st="none">Не нужна</button>` : `<button class="sg-sm" data-abs="${a.id}" data-st="done">Отработано</button>`}</span>`)).join('') || '<li class="sg-mu" style="padding:14px 0">Всё разобрано: ни один пропуск не потерялся.</li>'}</ul>
      ${rest.length ? `<details class="wk-more"><summary>История: ${rest.length}</summary><ul class="wk-list">${rest.map((a) => row(a, '')).join('')}</ul></details>` : ''}
      <p class="sg-mu">Отмены, переносы на другой день и пропуски записываются сами, когда вы делаете их в «Главной» или в расписании.</p>`;
  }

  async function drawMoney(body) {
    const f = await api('/api/finance'); ui.money = f;
    const t = f.totals;
    body.innerHTML = `<form class="wk-pay" id="pay-form"><label for="pay-t"><b>Как ученику оплатить занятие</b><small>Ученик увидит это в своём кабинете рядом со стоимостью. Платформа деньги не принимает и не переводит: только показывает ваши реквизиты.</small></label><textarea id="pay-t" rows="2" placeholder="Например: перевод по СБП на +7 900 000-00-00 (Сбербанк, Светлана К.)">${esc(f.payInfo || '')}</textarea>
      <input id="pay-l" type="url" placeholder="Ссылка на оплату (необязательно), https://…" value="${esc(f.payLink || '')}" aria-label="Ссылка на оплату">
      <div class="wk-qr"><label class="sg-b2" for="pay-q">${f.payQr ? 'Заменить QR' : 'Загрузить QR из банка'}</label><input id="pay-q" type="file" accept="image/png,image/jpeg,image/webp" hidden>${f.payQr ? `<img src="${f.payQr}" alt="QR для оплаты" width="72" height="72"><button type="button" class="sg-sm" id="pay-qx">Убрать QR</button>` : '<small>Скриншот QR-кода из приложения банка, до 500 КБ.</small>'}</div>
      <button class="sg-b2" type="submit">Сохранить способ оплаты</button></form>
      <div class="wk-stats4"><div class="sg-sc wk-stat"><b>${rub(t.debt)}</b><small>долг учеников</small></div><div class="sg-sc wk-stat"><b>${rub(t.credit)}</b><small>авансы</small></div><div class="sg-sc wk-stat"><b>${t.monthDone}</b><small>уроков в этом месяце</small></div><div class="sg-sc wk-stat"><b>${rub(t.monthReceived)}</b><small>получено в этом месяце</small></div></div>
      <ul class="wk-list">${f.students.map((m) => `<li class="wk-row wk-fin"><span class="wk-main"><b>${esc(m.studentName)}</b><small>${rub(m.rate)} за урок · проведено ${m.done}${m.lastPaymentAt ? ` · оплата ${dayShort(m.lastPaymentAt)}` : ''}${m.subscription ? ` · абонемент: осталось ${m.subscription.remaining} из ${m.subscription.total}` : ''}</small>
        ${m.unpaid.length ? `<details class="wk-more"><summary>Не оплачено: ${m.unpaid.length}</summary><ul class="wk-mini">${m.unpaid.map((u) => `<li>${dayShort(u.startsAt)} · ${esc(u.topic || 'урок')} <b>${rub(u.price)}</b></li>`).join('')}</ul></details>` : ''}</span>
        <span class="wk-num ${m.debt ? 'ac' : ''}">${m.debt ? `долг ${rub(m.debt)}` : m.credit ? `аванс ${rub(m.credit)}` : 'всё оплачено'}</span>
        <span class="wk-acts"><button class="sg-sm" data-pay="${m.studentId}">Принять оплату</button><button class="sg-sm" data-sub="${m.studentId}">Абонемент</button></span></li>`).join('') || '<li class="sg-mu" style="padding:18px 0">Добавьте ученика, и здесь появится учёт занятий и оплат.</li>'}</ul>
      <p class="sg-mu">Это рабочий контроль, а не бухгалтерия: оплата сама засчитывается в самые старые неоплаченные уроки, а излишек остаётся авансом.</p>`;
  }


  /* ---------- Связь с учеником: адрес, по которому ученик открывает ссылки ---------- */
  async function drawLink(body) {
    const cur = (await api('/api/public-url')).url;
    window.SLOVO_BASE = cur;

    body.innerHTML = `<div class="wk-pay"><b>${cur ? 'Ученики могут открыть ваши ссылки' : 'Пока ссылки открываются только у вас на компьютере'}</b>
      <p class="sg-mu" style="margin:6px 0 10px">${cur ? `Адрес для учеников: <b>${esc(cur)}</b>. Все ссылки (звонок, диагностика, задания, отчёт родителям) теперь строятся с ним. Он действует, пока открыто окно запуска.` : 'Чтобы ученик из своей сети открыл звонок, диагностику или отчёт, нужен интернет-адрес. Закройте SLOVO и запустите его файлом ZAPUSTIT-SLOVO.cmd: адрес появится здесь сам. Если запускали иначе, вставьте адрес вручную.'}</p>
      <form id="pub-form"><input id="pub-u" type="url" placeholder="https://….trycloudflare.com" value="${esc(cur)}" aria-label="Адрес для учеников"><button class="sg-b2" type="submit">Сохранить адрес</button></form>
    </div>
    <ul class="wk-list"><li class="wk-row"><span class="wk-main"><b>Видео в платформе</b><small>Работает прямо в браузере, без регистрации ученика: он нажимает колокольчик в своей ссылке, у вас появляется звонок. Если у ученика строгая домашняя сеть и картинка не появилась, вставьте в карточку ученика ссылку Яндекс Телемоста: звонок откроет её.</small></span></li>
    <li class="wk-row"><span class="wk-main"><b>Перед первым уроком</b><small>1) Откройте ссылку ученика на своём телефоне как будто вы ученик. 2) Нажмите колокольчик. 3) Ответьте на звонок здесь и проверьте звук и картинку. 4) Разрешите камеру и микрофон в браузере.</small></span></li></ul>`;
  }

  async function drawTemplates(body) {
    const list = await api('/api/templates');
    body.innerHTML = `${list.length ? `<ul class="wk-list">${list.map((t) => `<li class="wk-row"><span class="wk-main"><b>${esc(t.title)}</b><small>${t.grade ? `${t.grade} класс · ` : ''}${t.steps.length} ${plural(t.steps.length, 'шаг', 'шага', 'шагов')} · использован ${t.uses} ${plural(t.uses, 'раз', 'раза', 'раз')}${t.objective ? ` · ${esc(t.objective.slice(0, 90))}` : ''}</small></span><span class="wk-acts"><button class="sg-sm" data-tpl="${t.id}">Применить к ученику</button><button class="wk-x" data-deltpl="${t.id}" aria-label="Удалить шаблон">×</button></span></li>`).join('')}</ul>`
      : '<p class="sg-mu" style="padding:18px 0">Шаблонов пока нет. Когда сценарий урока получился, откройте «Главная» → «Ход урока» → «Сохранить как шаблон». Имя ученика заменится на «{имя}», и шаблон можно применить к любому другому.</p>'}`;
  }

  /* ---------- События ---------- */
  function ask(title, fields, okText, onOk) {
    modal(title, `<div class="wk-form">${fields}</div><p class="wk-err" id="q-e" role="alert"></p><div class="modal-actions"><button class="btn primary" id="q-ok">${okText}</button><button class="btn" id="q-x">Отмена</button></div>`, (dlg, close) => {
      dlg.querySelector('#q-x').onclick = close;
      dlg.querySelector('#q-ok').onclick = async () => { try { await onOk(dlg); close(); } catch (e) { dlg.querySelector('#q-e').textContent = e.message; } };
    });
  }
  const refresh = async () => { ui.sum = await api('/api/work/summary'); await draw(); };

  view.addEventListener('submit', async (e) => {
    if (state.route !== 'work') return;
    e.preventDefault();
    try {
      if (e.target.id === 'pub-form') {
        const r = await api('/api/public-url', { method: 'PUT', body: { url: view.querySelector('#pub-u').value } });
        window.SLOVO_BASE = r.url; toast(r.url ? 'Адрес сохранён. Ссылки для учеников теперь с ним' : 'Адрес очищен'); await draw();
      } else if (e.target.id === 'pay-form') {
        await api('/api/settings/payment', { method: 'PUT', body: { text: view.querySelector('#pay-t').value, link: view.querySelector('#pay-l').value } });
        toast('Способ оплаты сохранён. Ученик увидит его в кабинете');
      } else if (e.target.id === 'tk-form') {
        const d = view.querySelector('#tk-d').value;
        await api('/api/tasks', { method: 'POST', body: { title: view.querySelector('#tk-t').value, studentId: view.querySelector('#tk-s').value || null, kind: view.querySelector('#tk-k').value, dueAt: d ? new Date(`${d}T12:00:00`).toISOString() : null } });
        await refresh();
      } else if (e.target.id === 'rv-form') {
        await api('/api/review', { method: 'POST', body: { studentId: view.querySelector('#rv-s').value, title: view.querySelector('#rv-t').value } });
        await refresh();
      }
    } catch (err) { toast(err.message); }
  });

  view.addEventListener('change', async (e) => {
    if (e.target.id !== 'pay-q' || !e.target.files[0]) return;
    const file = e.target.files[0];
    if (file.size > 500_000) { toast('Картинка больше 500 КБ: сделайте скриншот поменьше'); return; }
    try {
      const data = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(file); });
      await api('/api/settings/payment', { method: 'PUT', body: { qr: data } });
      toast('QR сохранён. Ученик увидит его в кабинете'); await refresh();
    } catch (err) { toast(err.message); }
  });

  view.addEventListener('click', async (e) => {
    if (state.route !== 'work') return;
    if (e.target.closest('#pay-qx')) { try { await api('/api/settings/payment', { method: 'PUT', body: { qr: '' } }); await refresh(); } catch (err) { toast(err.message); } return; }
    const g = (s) => e.target.closest(s);
    try {
      let b = g('[data-tab]'); if (b) { ui.tab = b.dataset.tab; await draw(); return; }
      b = g('[data-task]'); if (b) { const done = b.getAttribute('aria-pressed') === 'true'; await api(`/api/tasks/${b.dataset.task}`, { method: 'PATCH', body: { status: done ? 'todo' : 'done' } }); await refresh(); return; }
      b = g('[data-deltask]'); if (b) { await api(`/api/tasks/${b.dataset.deltask}`, { method: 'DELETE' }); await refresh(); return; }
      b = g('[data-rv]'); if (b) { await api(`/api/review/${b.dataset.rv}/result`, { method: 'POST', body: { ok: b.dataset.ok === '1' } }); toast(b.dataset.ok === '1' ? 'Отлично, вернёмся позже' : 'Вернёмся через 2 дня'); await refresh(); return; }
      b = g('[data-rvdone]'); if (b) { await api(`/api/review/${b.dataset.rvdone}/resolve`, { method: 'POST' }); toast('Тема отмечена как решённая'); await refresh(); return; }
      b = g('[data-abs]'); if (b) { await api(`/api/absences/${b.dataset.abs}`, { method: 'PATCH', body: { makeup: b.dataset.st } }); await refresh(); return; }
      b = g('[data-mk]'); if (b) {
        const d = new Date(Date.now() + 2 * DAY); d.setHours(16, 0, 0, 0);
        ask('Назначить отработку', `<label>День и время<input type="datetime-local" id="q-d" value="${localInput(d)}"></label>`, 'Назначить', async (dlg) => {
          await api(`/api/absences/${b.dataset.mk}/makeup`, { method: 'POST', body: { startsAt: new Date(dlg.querySelector('#q-d').value).toISOString() } }); toast('Отработка добавлена в расписание'); await refresh();
        }); return;
      }
      b = g('[data-pay]'); if (b) {
        const m = ui.money.students.find((x) => x.studentId === b.dataset.pay);
        ask(`Оплата: ${first(m.studentName)}`, `<label>Сумма, ₽<input type="number" min="1" step="100" id="q-a" value="${m.debt || m.rate || ''}"></label><label>Заметка<input id="q-n" placeholder="Например: перевод на карту"></label>`, 'Записать', async (dlg) => {
          await api('/api/payments', { method: 'POST', body: { studentId: b.dataset.pay, amount: Number(dlg.querySelector('#q-a').value), note: dlg.querySelector('#q-n').value } }); toast('Оплата записана и засчитана в уроки'); await refresh();
        }); return;
      }
      b = g('[data-sub]'); if (b) {
        const m = ui.money.students.find((x) => x.studentId === b.dataset.sub);
        ask(`Абонемент: ${first(m.studentName)}`, `<label>Занятий в абонементе<input type="number" min="1" max="200" id="q-c" value="8"></label><label>Оплачено, ₽<input type="number" min="0" step="100" id="q-a" value="${(m.rate || 0) * 8}"></label>`, 'Добавить', async (dlg) => {
          await api('/api/subscriptions', { method: 'POST', body: { studentId: b.dataset.sub, lessonsTotal: Number(dlg.querySelector('#q-c').value), amount: Number(dlg.querySelector('#q-a').value) } }); toast('Абонемент добавлен'); await refresh();
        }); return;
      }
      b = g('[data-tpl]'); if (b) {
        ask('Применить шаблон', `<label>Ученик<select id="q-s">${stu('', 'Выберите ученика')}</select></label><p class="sg-mu" style="margin:0">Появится черновик хода урока. Его можно поправить и утвердить в «Главной».</p>`, 'Применить', async (dlg) => {
          const sid = dlg.querySelector('#q-s').value; if (!sid) throw new Error('Выберите ученика');
          await api(`/api/templates/${b.dataset.tpl}/apply`, { method: 'POST', body: { studentId: sid } }); toast('Черновик хода урока создан. Он в «Главной»'); await refresh();
        }); return;
      }
      b = g('[data-deltpl]'); if (b) { await api(`/api/templates/${b.dataset.deltpl}`, { method: 'DELETE' }); await refresh(); return; }
    } catch (err) { toast(err.message); }
  });


  /* ---------- Отчёт для родителей: решает преподаватель ---------- */
  const SEC = [['lessons', 'Сколько занятий проведено'], ['topics', 'Темы'], ['learned', 'Что получилось'], ['solved', 'Закрытые проблемы'], ['levels', 'Где ученик сейчас (по диагностике)'], ['focus', 'Над чем работаем дальше']];
  const reportUrl = (tok) => `${(window.SLOVO_BASE || location.origin)}/r/${tok}`;
  async function copyText(text) { try { await navigator.clipboard.writeText(text); toast('Ссылка скопирована'); } catch { window.prompt('Скопируйте ссылку', text); } }

  async function reportDialog(studentId) {
    const [draft, reports] = await Promise.all([api(`/api/students/${studentId}/report-draft`), api(`/api/students/${studentId}/reports`)]);
    const ls = (a) => (a || []).join('\n');
    const old = reports.length ? `<h4 class="wk-h4">Уже созданные</h4><ul class="wk-list">${reports.map((r) => `<li class="wk-row"><span class="wk-main"><b>${esc(r.title)}</b><small>${r.status === 'published' ? 'опубликован ' + dayShort(r.publishedAt) : r.status === 'revoked' ? 'отозван' : 'черновик'} · создан ${dayShort(r.createdAt)}</small></span><span class="wk-acts">${r.status === 'published' ? `<button class="sg-sm" data-rcopy="${r.token}">Копировать ссылку</button><button class="sg-sm" data-rrevoke="${r.id}">Отозвать</button>` : ''}<button class="wk-x" data-rdel="${r.id}" aria-label="Удалить">×</button></span></li>`).join('')}</ul>` : '';
    modal(`Отчёт для родителей: ${first(draft.studentName)}`, `<p class="sg-mu">Собрано из занятий и заметок за последние 30 дней. Выберите, что показать родителю, и поправьте формулировки. Личные заметки и гипотезы ИИ в отчёт не попадают.</p>
      <label class="wk-fl">Ваше сообщение родителю<textarea id="rp-m" rows="8" placeholder="Например: за месяц Аня стала увереннее писать диктанты…">${esc(draft.message || '')}</textarea></label>
      ${SEC.map(([k, label]) => `<div class="wk-fl"><label class="wk-chk"><input type="checkbox" data-sh="${k}" ${draft.show[k] ? 'checked' : ''}> ${label}</label>${k === 'lessons' ? `<small class="sg-mu">проведено ${draft.lessons.held}, не состоялось ${draft.lessons.missed}</small>` : k === 'levels' ? `<small class="sg-mu">${draft.levels.length ? draft.levels.map((x) => `${esc(x.skill)}: ${esc(x.label)}`).join('; ') : 'диагностики пока нет'}</small>` : `<textarea data-ln="${k}" rows="3" placeholder="по одному пункту в строке">${esc(ls(draft[k]))}</textarea>`}</div>`).join('')}
      ${old}
      <div class="modal-actions"><button class="btn" id="rp-x">Закрыть</button><button class="btn" id="rp-d">Сохранить черновик</button><button class="btn primary" id="rp-p">Опубликовать и скопировать ссылку</button></div>`, (dlg, close) => {
      const build = () => {
        const body = { ...draft, message: dlg.querySelector('#rp-m').value, show: {} };
        dlg.querySelectorAll('[data-sh]').forEach((c) => { body.show[c.dataset.sh] = c.checked; });
        dlg.querySelectorAll('[data-ln]').forEach((t) => { body[t.dataset.ln] = t.value.split('\n').map((x) => x.trim()).filter(Boolean); });
        return body;
      };
      const save = async (status) => {
        const r = await api(`/api/students/${studentId}/reports`, { method: 'POST', body: { body: build() } });
        return status ? api(`/api/reports/${r.id}`, { method: 'PATCH', body: { status } }) : r;
      };
      dlg.querySelector('#rp-x').onclick = close;
      dlg.querySelector('#rp-d').onclick = async () => { try { await save(); toast('Черновик сохранён'); close(); } catch (err) { toast(err.message); } };
      dlg.querySelector('#rp-p').onclick = async () => { try { const r = await save('published'); await copyText(reportUrl(r.token)); close(); } catch (err) { toast(err.message); } };
      dlg.addEventListener('click', async (e) => {
        const b = e.target.closest('button'); if (!b) return;
        try {
          if (b.dataset.rcopy) copyText(reportUrl(b.dataset.rcopy));
          else if (b.dataset.rrevoke) { await api(`/api/reports/${b.dataset.rrevoke}`, { method: 'PATCH', body: { status: 'revoked' } }); toast('Ссылка отозвана: родитель её больше не откроет'); close(); }
          else if (b.dataset.rdel) { await api(`/api/reports/${b.dataset.rdel}`, { method: 'DELETE' }); toast('Отчёт удалён'); close(); }
        } catch (err) { toast(err.message); }
      });
    });
  }

  return { renderWork, closeLessonDialog, timelineDialog, reportDialog, prepHtml };
}
