import { lessonTimer } from './lesson-timer.js';
/* Пространство урока (вид преподавателя): ход сценария по шагам, видеосвязь, подсказки ИИ.
   Видео идёт напрямую между браузерами; сервер передаёт только служебные сигналы. */

export function createRoomView(ctx) {
  const { api, esc, view, toast, pill, emptyState, fmtDate, fmtTime, navigate, aiView, state } = ctx;
  let call = null;

  async function leave() {
    if (call) { try { await call.stop(); } catch { /* уже закрыт */ } call = null; }
  }

  const OUTCOMES = [['done', 'Получилось', 'primary'], ['partial', 'Частично', ''], ['failed', 'Не получилось', ''], ['skipped', 'Пропустить', '']];

  function railHtml(steps, current) {
    return `<div class="rail" aria-label="Ход урока">${steps.map((s, i) => `<span class="rail-dot ${i < current ? 'done' : i === current ? 'current' : 'next'}">${esc(s.title)} · ${s.minutes} мин</span>`).join('')}</div>`;
  }

  const TILE_COLORS = ['#dbe4ff', '#d3f9d8', '#fff3bf', '#ffe3e3', '#e5dbff', '#c5f6fa'];
  const STOP = new Set(['который', 'которые', 'потому', 'когда', 'также', 'после', 'перед', 'между', 'очень', 'можно', 'нужно', 'через']);
  /* Коллаж шага: умения, слова из первоисточника и темы материалов — живая «стена слов» для показа на экране. */
  function collageHtml(s) {
    const words = new Map();
    const add = (w, weight) => { const k = String(w).trim(); if (k.length > 2) words.set(k, (words.get(k) ?? 0) + weight); };
    (s.skills ?? []).forEach((w) => add(w, 100));
    (s.materials ?? []).forEach((m) => add(m.title, 50));
    for (const x of s.sources ?? []) {
      for (const w of String(x.excerpt ?? '').toLowerCase().replace(/[^а-яё\s-]/g, ' ').split(/\s+/)) if (w.length >= 6 && !STOP.has(w)) add(w, 1);
    }
    const list = [...words.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map((e) => e[0]);
    if (!list.length) return '';
    return `<div class="collage" aria-hidden="true"><span class="big-em">🔎</span>${list.map((w, i) => `<span class="tile" style="background:${TILE_COLORS[i % 6]};--r:${(i % 5) - 2}deg;--d:${i * 60}ms">${esc(w)}</span>`).join('')}</div>`;
  }

  function stepHtml(plan) {
    const steps = plan.steps;
    if (plan.status === 'finished' || plan.currentStep >= steps.length) {
      return `<div class="step-main"><h2 class="step-title">Сценарий пройден</h2><p class="step-text">Зафиксируйте итог занятия и решение о следующем шаге в карточке ученика.</p></div>`;
    }
    const s = steps[plan.currentStep];
    const sources = (s.sources ?? []).map((x) => `<blockquote class="source-quote">${esc(x.excerpt)}<cite>${esc(x.citation)}</cite></blockquote>`).join('');
    const mats = (s.materials ?? []).map((m) => `<li>${esc(m.title)}</li>`).join('');
    return `
      <div class="step-main">
        <h2 class="step-title">${esc(s.title)}</h2>
        ${collageHtml(s)}
        <div class="step-meta">Шаг ${plan.currentStep + 1} из ${steps.length} · ${s.minutes} мин${(s.skills ?? []).length ? ` · ${esc(s.skills.join(', '))}` : ''}</div>
        <div class="step-text">${esc(s.description)}</div>
        ${sources || '<p class="small">Утверждённого первоисточника к этому шагу нет — материал возьмите из своей базы.</p>'}
        ${mats ? `<div class="ai-label">Материалы</div><ul>${mats}</ul>` : ''}
        ${(s.branch?.ifStrong || s.branch?.ifWeak) ? `
          <div class="ai-label"><span class="private-tag">Только вам</span> · развилка</div>
          <ul>${s.branch.ifStrong ? `<li><b>Если идёт легко:</b> ${esc(s.branch.ifStrong)}</li>` : ''}${s.branch.ifWeak ? `<li><b>Если трудно:</b> ${esc(s.branch.ifWeak)}</li>` : ''}</ul>` : ''}
        <div class="field mt"><label>Заметка по шагу (видите только вы)</label><input class="input" id="step-note" /></div>
        <div class="room-actions">${OUTCOMES.map(([k, t, c]) => `<button class="btn ${c}" data-outcome="${k}">${t}</button>`).join('')}</div>
      </div>`;
  }

  // Компоновка рабочего пространства: размеры областей сохраняются на этом устройстве.
  const LAYOUT_KEY = 'slovo-room-layout';
  const LIMITS = { sideW: [280, 640, 340], planH: [240, 900, 0] };
  function loadLayout() { try { return JSON.parse(localStorage.getItem(LAYOUT_KEY) || '{}'); } catch { return {}; } }
  function saveLayout(l) { try { localStorage.setItem(LAYOUT_KEY, JSON.stringify(l)); } catch { /* не страшно */ } }
  function applyLayout(root, l) {
    const set = (name, v, unit = 'px') => { if (Number.isFinite(v)) root.style.setProperty(name, `${v}${unit}`); else root.style.removeProperty(name); };
    set('--side-w', l.sideW); set('--video-h', l.videoH); set('--plan-h', l.planH);
  }
  function clampTo(key, v) { const [lo, hi] = LIMITS[key]; return Math.max(lo, Math.min(hi, Math.round(v))); }
  // Разделитель: тянется мышью или пальцем, двигается стрелками, Home/Esc возвращают размер по умолчанию.
  function makeSplit(el, root, key, axis, current, invert = false) {
    const layout = loadLayout();
    const commit = (v) => { layout[key] = clampTo(key, v); applyLayout(root, layout); saveLayout(layout); el.setAttribute('aria-valuenow', String(layout[key])); };
    el.setAttribute('aria-valuemin', String(LIMITS[key][0])); el.setAttribute('aria-valuemax', String(LIMITS[key][1]));
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault(); el.setPointerCapture(e.pointerId);
      const start = axis === 'x' ? e.clientX : e.clientY; const base = current();
      el.classList.add('on');
      const move = (ev) => { const d = (axis === 'x' ? ev.clientX : ev.clientY) - start; commit(base + (invert ? -d : d)); };
      const up = () => { el.classList.remove('on'); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); };
      el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    });
    el.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 60 : 20;
      const dec = axis === 'x' ? 'ArrowLeft' : 'ArrowUp'; const inc = axis === 'x' ? 'ArrowRight' : 'ArrowDown';
      if (e.key === dec || e.key === inc) { e.preventDefault(); const d = (e.key === inc ? step : -step) * (invert ? -1 : 1); commit(current() + d); }
      if (e.key === 'Home' || e.key === 'Escape') { e.preventDefault(); delete layout[key]; applyLayout(root, layout); saveLayout(layout); }
    });
  }


  /* ---------- Два независимых окна видео ---------- */
  const VW_KEY = 'slovo-room-vwin';
  function makeVideoWindows(room) {
    const layer = room.querySelector('#vfloat');
    const wins = { remote: layer.querySelector('#vw-remote'), local: layer.querySelector('#vw-local') };
    const RATIO = 4 / 3; const MIN_W = 150;
    let st = {}; let zTop = 5;
    const load = () => { try { return JSON.parse(localStorage.getItem(VW_KEY) || '{}'); } catch { return {}; } };
    const save = () => { try { localStorage.setItem(VW_KEY, JSON.stringify(st)); } catch { /* не страшно */ } };
    const area = () => { const r = room.getBoundingClientRect(); return { w: r.width, h: r.height }; };
    const barH = 28;
    function defaults() {
      const a = area(); const narrow = a.w < 760;
      const w = narrow ? 150 : 240; const h = Math.round(w / RATIO) + barH;
      const x = Math.max(8, a.w - w - 16);
      return { remote: { x, y: 70, w, h, z: 6, max: false }, local: { x, y: 70 + h + 12, w, h, z: 7, max: false } };
    }
    function clamp(s) {
      const a = area();
      s.w = Math.max(MIN_W, Math.min(s.w, a.w - 8)); s.h = Math.round((s.w - 0) / RATIO) + barH;
      if (s.h > a.h - 8) { s.h = Math.max(barH + 60, a.h - 8); s.w = Math.round((s.h - barH) * RATIO); }
      s.x = Math.max(0, Math.min(s.x, a.w - s.w)); s.y = Math.max(0, Math.min(s.y, a.h - s.h));
      return s;
    }
    function paint() {
      for (const k of Object.keys(wins)) {
        const s = st[k]; const el = wins[k];
        el.classList.toggle('max', Boolean(s.max));
        if (s.max) { el.style.cssText = `z-index:${s.z};`; el.querySelector('[data-act=max]').textContent = '⤡'; el.querySelector('[data-act=max]').title = 'Вернуть прежний размер'; continue; }
        el.querySelector('[data-act=max]').textContent = '⤢'; el.querySelector('[data-act=max]').title = 'Развернуть';
        el.style.cssText = `left:${s.x}px;top:${s.y}px;width:${s.w}px;height:${s.h}px;z-index:${s.z};`;
      }
    }
    function init() {
      const d = defaults(); const saved = load();
      for (const k of Object.keys(wins)) st[k] = clamp({ ...d[k], ...(saved[k] || {}), max: false });
      paint();
    }
    const front = (k) => { zTop += 1; st[k].z = zTop; paint(); save(); };
    for (const [k, el] of Object.entries(wins)) {
      const bar = el.querySelector('.vw-bar'); const grip = el.querySelector('.vw-grip');
      el.addEventListener('pointerdown', () => { if (st[k].z !== zTop) front(k); });
      bar.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button') || st[k].max) return;
        e.preventDefault(); bar.setPointerCapture(e.pointerId);
        const sx = e.clientX; const sy = e.clientY; const ox = st[k].x; const oy = st[k].y;
        const move = (ev) => { st[k].x = ox + ev.clientX - sx; st[k].y = oy + ev.clientY - sy; clamp(st[k]); paint(); };
        const up = () => { bar.removeEventListener('pointermove', move); bar.removeEventListener('pointerup', up); bar.removeEventListener('pointercancel', up); save(); };
        bar.addEventListener('pointermove', move); bar.addEventListener('pointerup', up); bar.addEventListener('pointercancel', up);
      });
      grip.addEventListener('pointerdown', (e) => {
        if (st[k].max) return;
        e.preventDefault(); e.stopPropagation(); grip.setPointerCapture(e.pointerId);
        const sx = e.clientX; const ow = st[k].w;
        const move = (ev) => { st[k].w = ow + ev.clientX - sx; clamp(st[k]); paint(); };
        const up = () => { grip.removeEventListener('pointermove', move); grip.removeEventListener('pointerup', up); grip.removeEventListener('pointercancel', up); save(); };
        grip.addEventListener('pointermove', move); grip.addEventListener('pointerup', up); grip.addEventListener('pointercancel', up);
      });
      bar.addEventListener('keydown', (e) => {
        if (!e.key.startsWith('Arrow') || st[k].max) return;
        e.preventDefault(); const step = 12; const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0; const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        if (e.shiftKey) { st[k].w += dx || dy * RATIO; } else { st[k].x += dx; st[k].y += dy; }
        clamp(st[k]); paint(); save();
      });
      el.querySelector('[data-act=front]').onclick = () => front(k);
      el.querySelector('[data-act=max]').onclick = () => { st[k].max = !st[k].max; if (st[k].max) { zTop += 1; st[k].z = zTop; } paint(); save(); };
    }
    const onResize = () => { if (!document.body.contains(layer)) { window.removeEventListener('resize', onResize); return; } for (const k of Object.keys(wins)) clamp(st[k]); paint(); };
    window.addEventListener('resize', onResize);
    init();
    return { reset() { try { localStorage.removeItem(VW_KEY); } catch { /* */ } const d = defaults(); for (const k of Object.keys(wins)) st[k] = d[k]; paint(); } };
  }

  async function renderRoom(lessonId) {
    await leave();
    const lesson = await api(`/api/lessons/${lessonId}`);
    const plans = lesson.studentId ? (await api(`/api/plans?studentId=${encodeURIComponent(lesson.studentId)}`)).filter((p) => p.status !== 'finished') : [];
    let autoTried = false; let autoNote = '';
    let plan = plans.find((p) => p.lessonId === lesson.id) ?? plans[0] ?? null;

    view.innerHTML = `
      <div class="room">
        <section class="room-stage">
          <div class="room-head">
            <div>
              <button class="btn ghost sm" id="room-back">← Расписание</button>
              <h1 class="page-title" style="margin-top:6px">${esc(lesson.topic || 'Занятие')}</h1>
              <p class="page-sub">${esc(lesson.studentName || 'без ученика')}${lesson.grade ? ` · ${lesson.grade} класс` : ''} · ${esc(fmtDate(lesson.startsAt, false))} ${esc(fmtTime(lesson.startsAt))} · ${lesson.durationMin} мин${lesson.price ? ` · <span id="room-cost" title="Цена урока, пересчитанная по фактической продолжительности"></span>` : ''}</p>
            </div>
            <div class="toolbar" style="margin:0">
              ${plans.length > 1 ? `<select class="select" id="plan-pick">${plans.map((p) => `<option value="${p.id}" ${plan?.id === p.id ? 'selected' : ''}>${esc((p.objective || 'сценарий').slice(0, 40))}</option>`).join('')}</select>` : ''}
              <span id="room-timer"></span>
              <button class="btn ghost sm" id="room-reset" title="Вернуть размеры областей по умолчанию">Вернуть компоновку</button>
              <button class="btn" id="room-done">Занятие проведено</button>
            </div>
          </div>
          <div id="plan-area"></div>
          <div class="room-split h" id="sp-plan" role="separator" aria-orientation="horizontal" aria-label="Высота плана и учебного материала. Стрелки вверх и вниз меняют размер" tabindex="0" title="Потяните, чтобы изменить высоту плана и материала"></div>
        </section>
        <div class="room-split v" id="sp-side" role="separator" aria-orientation="vertical" aria-label="Ширина боковой панели. Стрелки влево и вправо меняют размер" tabindex="0" title="Потяните, чтобы изменить ширину боковой панели"></div>
        <aside class="side-stack">
          <div class="card">
            <h3>Видеосвязь</h3>
            <p class="small" id="vstate" style="margin:0 0 8px">Видео откроется в двух окнах поверх рабочей области: окно ученика и ваше. Их можно двигать, менять размер и разворачивать.</p>
            <div class="video-controls">
              <button class="btn sm primary" id="v-start" ${lesson.studentId ? '' : 'disabled'}>Начать видеовстречу</button>
              <button class="btn sm hidden" id="v-mic">Микрофон</button>
              <button class="btn sm hidden" id="v-cam">Камера</button>
              <button class="btn sm danger hidden" id="v-stop">Завершить</button>
              ${lesson.meetingUrl ? `<a class="btn sm" href="${esc(lesson.meetingUrl)}" target="_blank" rel="noopener">Внешняя ссылка</a>` : ''}
              ${lesson.boardId ? `<button class="btn sm" id="v-board">Доска</button>` : ''}
            </div>
            <p class="small" style="margin:8px 0 0">Ученик подключается из своего кабинета. Видео не записывается и не проходит через сервер.</p>
          </div>
          <div class="card ai-card">
            <h3>Аналитика и рекомендации ИИ <span class="private-tag">только вам</span></h3>
            ${lesson.studentId ? `<div class="toolbar" style="margin:0 0 8px"><button class="btn sm" id="cp-before">Перед</button><button class="btn sm" id="cp-during">Сейчас</button><button class="btn sm" id="cp-after">После</button></div><div id="cp-out" class="ai-box small">Нажмите, чтобы получить подсказку.</div>
              <div class="marks"><div class="ai-label">Отметка по ходу урока</div>
                <select class="select" id="mk-skill"></select>
                <div class="toolbar" style="margin:6px 0 0"><button class="btn sm" data-mark="ok">Сам, верно</button><button class="btn sm" data-mark="hint">С подсказкой</button><button class="btn sm" data-mark="err">Ошибка</button></div>
                <p class="small" style="margin:6px 0 0">После отметки подсказка «Сейчас» обновится. Ученик её не видит.</p></div>` : emptyState('Нужен ученик.')}
          </div>
        </aside>
        <div class="vfloat" id="vfloat" aria-label="Окна видеосвязи">
          <section class="vwin" id="vw-remote" data-w="remote" aria-label="Окно видео: ученик"><header class="vw-bar" tabindex="0" title="Перетащите за заголовок; стрелки двигают окно, Shift+стрелки меняют размер"><span>Ученик</span><span class="vw-btns"><button type="button" data-act="front" aria-label="На передний план" title="На передний план">▲</button><button type="button" data-act="max" aria-label="Развернуть" title="Развернуть">⤢</button></span></header><div class="vw-body"><div class="video-note" id="vnote">Видео ещё не запущено</div></div><i class="vw-grip" aria-hidden="true"></i></section>
          <section class="vwin" id="vw-local" data-w="local" aria-label="Окно видео: вы"><header class="vw-bar" tabindex="0" title="Перетащите за заголовок; стрелки двигают окно, Shift+стрелки меняют размер"><span>Вы</span><span class="vw-btns"><button type="button" data-act="front" aria-label="На передний план" title="На передний план">▲</button><button type="button" data-act="max" aria-label="Развернуть" title="Развернуть">⤢</button></span></header><div class="vw-body"></div><i class="vw-grip" aria-hidden="true"></i></section>
        </div>
      </div>`;

    view.querySelector('#room-back').onclick = () => navigate('lessons');
    const roomEl = view.querySelector('.room');
    applyLayout(roomEl, loadLayout());
    makeSplit(view.querySelector('#sp-side'), roomEl, 'sideW', 'x', () => view.querySelector('.side-stack').getBoundingClientRect().width, true);
    const vwins = makeVideoWindows(roomEl);
    makeSplit(view.querySelector('#sp-plan'), roomEl, 'planH', 'y', () => view.querySelector('#plan-area').getBoundingClientRect().height);
    view.querySelector('#room-reset').onclick = () => { saveLayout({}); applyLayout(roomEl, {}); vwins.reset(); toast('Компоновка возвращена'); };
    view.querySelector('#room-done').onclick = async () => {
      try { await api(`/api/lessons/${lesson.id}`, { method: 'PATCH', body: { status: 'done' } }); toast('Занятие отмечено проведённым'); } catch (e) { toast(e.message); }
    };
    view.querySelector('#v-board')?.addEventListener('click', () => navigate('boards'));
    view.querySelector('#plan-pick')?.addEventListener('change', async (e) => { plan = await api(`/api/plans/${e.target.value}`); drawPlan(); });

    { const th = view.querySelector('#room-timer'); if (th) lessonTimer(th, lesson); }
    const cpOut = view.querySelector('#cp-out');
    const costEl = view.querySelector('#room-cost');
    if (costEl) {
      const paint = () => {
        if (!document.body.contains(costEl)) { clearInterval(costTimer); return; }
        const start = new Date(lesson.startsAt).getTime(); const now = Date.now(); const plan = lesson.durationMin || 60;
        const spent = Math.max(0, Math.min(Math.round((now - start) / 60000), 240));
        const rub = (v) => `${Math.round(v).toLocaleString('ru-RU')} ₽`;
        costEl.textContent = spent > 0 && now >= start && spent <= plan * 1.6 && lesson.status === 'planned'
          ? `идёт ${spent} мин · по факту ${rub(Number(lesson.price) * spent / plan)} из ${rub(lesson.price)}`
          : `стоимость ${rub(lesson.price)}`;
      };
      const costTimer = setInterval(paint, 30000); paint();
    }
    for (const phase of ['before', 'during', 'after']) view.querySelector(`#cp-${phase}`)?.addEventListener('click', () => aiView.showCopilot(lesson.studentId, phase, cpOut));

    async function fillSkills() {
      const sel = view.querySelector('#mk-skill'); if (!sel) return;
      const fromPlan = plan ? [...new Set(plan.steps.flatMap((st) => (st.skillIds ?? []).map((id, i) => [id, st.skills?.[i] ?? id])).map((x) => JSON.stringify(x)))].map((x) => JSON.parse(x)) : [];
      const all = fromPlan.length ? fromPlan : (await api('/api/skills').catch(() => [])).map((k) => [k.id, k.name]);
      sel.innerHTML = all.map(([id, name]) => `<option value="${id}">${esc(name)}</option>`).join('') || '<option value="">нет умений</option>';
    }
    view.querySelectorAll('[data-mark]').forEach((b) => {
      b.onclick = async () => {
        const skillId = view.querySelector('#mk-skill')?.value;
        if (!skillId) return toast('Выберите умение');
        const m = b.dataset.mark;
        try {
          await api(`/api/students/${lesson.studentId}/attempts`, { method: 'POST', body: { skillId, correct: m !== 'err', hintsUsed: m === 'hint' ? 1 : 0, source: 'lesson-room' } });
          toast('Отмечено'); aiView.showCopilot(lesson.studentId, 'during', cpOut);
        } catch (e) { toast(e.message); }
      };
    });

    function drawPlan() {
      fillSkills();
      const area = view.querySelector('#plan-area');
      if (!plan && lesson.studentId && !autoTried) {
        autoTried = true;
        area.innerHTML = '<div class="step-main"><p class="small">ИИ моделирует урок по цели и маршруту ученика…</p></div>';
        api(`/api/students/${lesson.studentId}/ai/lesson`, { method: 'POST', body: { topic: /занятие$/i.test(lesson.topic || '') ? '' : (lesson.topic || '') } })
          .then(async (r) => {
            if (r.status === 'draft_ready') { plan = await api(`/api/plans/${r.planId}`); drawPlan(); toast('Урок смоделирован — проверьте и утвердите'); }
            else { autoNote = r.message || 'Для модели нужна цель ученика.'; drawPlan(); }
          }).catch((e) => { autoNote = e.message; drawPlan(); });
        return;
      }
      if (!plan) {
        area.innerHTML = `<div class="step-main">${emptyState(autoNote || 'У ученика нет сценария.')}<div class="room-actions">${lesson.studentId ? '<button class="btn primary" id="mk-plan">Составить черновик (ИИ)</button>' : ''}</div></div>`;
        area.querySelector('#mk-plan')?.addEventListener('click', () => aiView.openDraftDialog(lesson.studentId, (p) => { plan = p; drawPlan(); }));
        return;
      }
      area.innerHTML = `
        ${plan.status === 'draft' ? `<p>${pill('черновик — не утверждён вами', 'warn')} <button class="btn sm" id="approve">Утвердить сценарий</button></p>` : ''}
        ${railHtml(plan.steps, plan.currentStep)}${stepHtml(plan)}
        <form class="revise" id="revise" aria-label="Изменить сценарий словами">
          <label class="small" for="rv-text">Хотите изменить урок? Напишите обычными словами — сценарий пересоберётся целиком.</label>
          <div class="toolbar" style="margin:6px 0 0"><input class="input" id="rv-text" placeholder="например: короче, без теории, больше практики по пунктуации, добавь контроль" style="flex:1;min-width:180px"><button class="btn sm primary" id="rv-go" type="submit">Перестроить</button></div>
          <p class="small" id="rv-note" style="margin:6px 0 0" aria-live="polite"></p>
        </form>`;
      area.querySelector('#revise')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const t = area.querySelector('#rv-text').value.trim(); if (!t) return;
        const btn = area.querySelector('#rv-go'); btn.disabled = true;
        try {
          const r = await api(`/api/plans/${plan.id}/revise`, { method: 'POST', body: { request: t } });
          plan = r.plan; drawPlan(); toast(`Сценарий перестроен: ${r.changes.join('; ')}`);
        } catch (err) { area.querySelector('#rv-note').textContent = err.message; btn.disabled = false; }
      });
      area.querySelector('#approve')?.addEventListener('click', async () => { plan = await api(`/api/plans/${plan.id}/approve`, { method: 'POST' }); drawPlan(); toast('Сценарий утверждён'); });
      area.querySelectorAll('[data-outcome]').forEach((b) => {
        b.onclick = async () => {
          try {
            plan = await api(`/api/plans/${plan.id}/advance`, { method: 'POST', body: { outcome: b.dataset.outcome, note: area.querySelector('#step-note')?.value ?? '' } });
            drawPlan();
          } catch (e) { toast(e.message); }
        };
      });
    }
    drawPlan();

    /* ---- Видео ---- */
    const vbox = view.querySelector('#vw-remote .vw-body');
    const note = (t) => { const n = vbox.querySelector('#vnote'); if (n) n.textContent = t; };
    const toggleTrack = (kind, btn) => {
      const tracks = kind === 'audio' ? call?.localStream?.getAudioTracks() : call?.localStream?.getVideoTracks();
      if (!tracks?.length) return;
      const on = !tracks[0].enabled; tracks.forEach((t) => { t.enabled = on; });
      btn.textContent = `${kind === 'audio' ? 'Микрофон' : 'Камера'}: ${on ? 'вкл' : 'выкл'}`;
    };
    view.querySelector('#v-start').onclick = async () => {
      const startBtn = view.querySelector('#v-start');
      startBtn.disabled = true;
      try {
        if (lesson.format !== 'online') throw new Error('Видео доступно только для занятий в формате «онлайн». Измените формат занятия.');
        const [{ SlovoVideoCall }, room, cfg] = await Promise.all([
          import('/video-call.js'), api(`/api/lessons/${lesson.id}/video-room`, { method: 'POST' }), api('/api/video/config'),
        ]);
        call = new SlovoVideoCall({ role: 'teacher', roomId: room.id, iceServers: cfg.iceServers });
        call.addEventListener('remote-track', (e) => {
          let rv = vbox.querySelector('video.remote');
          if (!rv) { rv = document.createElement('video'); rv.className = 'remote'; rv.autoplay = true; rv.playsInline = true; vbox.prepend(rv); }
          rv.srcObject = e.detail.streams[0]; vbox.querySelector('#vnote')?.remove();
        });
        call.addEventListener('connection-state', (e) => note(e.detail === 'connected' ? '' : `Связь: ${e.detail}`));
        call.addEventListener('remote-hangup', () => { toast('Ученик вышел'); });
        call.addEventListener('error', (e) => toast(e.detail?.message || 'Ошибка видеосвязи'));
        await call.start();
        const lv = document.createElement('video'); lv.className = 'local'; lv.muted = true; lv.autoplay = true; lv.playsInline = true; lv.srcObject = call.localStream; view.querySelector('#vw-local .vw-body').append(lv);
        note('Ждём ученика…');
        ['#v-mic', '#v-cam', '#v-stop'].forEach((id) => view.querySelector(id).classList.remove('hidden'));
        startBtn.classList.add('hidden');
      } catch (e) { toast(e.message); startBtn.disabled = false; call = null; }
    };
    if (state.autoVideo && lesson.studentId) { state.autoVideo = false; setTimeout(() => view.querySelector('#v-start')?.click(), 300); }
    view.querySelector('#v-mic').onclick = (e) => toggleTrack('audio', e.currentTarget);
    view.querySelector('#v-cam').onclick = (e) => toggleTrack('video', e.currentTarget);
    view.querySelector('#v-stop').onclick = async () => { await leave(); renderRoom(lessonId); };
  }

  return { renderRoom, leave };
}
