// Интеллектуальный контур: граф методической базы и профиль освоения навыков.
import { levelLabel } from './levels.js';

export function createIntellectView(ctx) {
  const { api, esc, view, modal, toast, pill, emptyState, state } = ctx;

  const ERROR_LABELS = {
    none: 'Ошибки нет',
    rule_misapplied: 'Правило применено неверно',
    rule_forgotten: 'Правило забыто',
    inattention: 'Невнимательность',
    guessing: 'Угадывание',
    task_misread: 'Задание понято неверно',
    insufficient_practice: 'Недостаточно практики',
    unclassified: 'Причина не определена',
  };

  const STEP_LABELS = {
    review: 'Повторение',
    warmup: 'Разминка',
    explain: 'Разбор',
    practice: 'Практика',
    transfer: 'Перенос',
    reflection: 'Итог',
    custom: 'Свой шаг',
  };

  const masteryKind = (m) => (m >= 75 ? 'ok' : m >= 45 ? 'warn' : 'danger');

  /* ---------- Обзор контура ---------- */

  async function renderIntellect() {
    const [overview, graph, materialLinks] = await Promise.all([
      api('/api/intellect/overview'),
      api('/api/intellect/graph/skills'),
      api('/api/intellect/material-links'),
    ]);

    view.innerHTML = `
      <div class="page-head">
        <div>
          <h1 class="page-title">Навыки и повторение</h1>
          <p class="page-sub">какие навыки у ученика освоены, что пора повторить, сценарии занятий</p>
        </div>
      </div>

      <div class="grid cards">
        <div class="card"><h3>Навыков</h3><div class="metric-value">${overview.skills}</div><div class="row-sub">связей: ${overview.skillEdges}</div></div>
        <div class="card"><h3>Тем</h3><div class="metric-value">${overview.topics}</div><div class="row-sub">связей материалов: ${overview.materialLinks}</div></div>
        <div class="card"><h3>Отслеживается</h3><div class="metric-value">${overview.trackedSkills}</div><div class="row-sub">попыток: ${overview.attempts}</div></div>
        <div class="card"><h3>Пора повторить</h3><div class="metric-value">${overview.dueStates}</div><div class="row-sub">сценариев: ${overview.plans}</div></div>
      </div>

      <div class="grid two mt">
        <div class="card">
          <h3>Граф навыков</h3>
          <div id="sk-graph"></div>
        </div>
        <div class="card">
          <h3>Связи материалов</h3>
          <div id="ml-list"></div>
        </div>
      </div>
    `;

    /* --- Граф навыков --- */
    const graphBox = view.querySelector('#sk-graph');
    if (!graph.skills.length) {
      graphBox.innerHTML = `<div class="empty">Навыков пока нет. Заведите их в Библиотеке → Умения, затем свяжите.<br /><button class="btn sm mt" data-go="library">Открыть библиотеку</button></div>`;
      graphBox.querySelector('[data-go]').onclick = () => ctx.navigate('library');
    } else {
      graphBox.innerHTML = `
        <p class="small">Стрелка читается так: «предпосылка → навык». Слабые предпосылки подсвечены у ученика в карточке.</p>
        <div class="list">${graph.edges
          .map(
            (e) => `<div class="row">
              <div class="row-main">
                <div class="row-title">${esc(e.from)} → ${esc(e.to)}</div>
                <div class="row-sub">${e.kind === 'prerequisite' ? 'предпосылка' : e.kind === 'part_of' ? 'часть целого' : 'связано'}${e.note ? ` · ${esc(e.note)}` : ''}</div>
              </div>
              <div class="row-actions"><button class="btn sm danger" data-del-edge="${e.id}">Убрать</button></div>
            </div>`,
          )
          .join('')}</div>
        ${graph.edges.length ? '' : '<div class="empty mt">Связей нет. Добавьте первую — это основа для выявления пробелов.</div>'}
        <button class="btn sm mt" id="add-edge">Связать навыки</button>
      `;
      graphBox.querySelectorAll('[data-del-edge]').forEach((btn) => {
        btn.onclick = async () => {
          await api(`/api/intellect/graph/skills/${btn.dataset.delEdge}`, { method: 'DELETE' });
          toast('Связь убрана');
          renderIntellect();
        };
      });
      graphBox.querySelector('#add-edge').onclick = () => openEdgeDialog(graph.skills);
    }

    /* --- Связи материалов --- */
    const mlBox = view.querySelector('#ml-list');
    mlBox.innerHTML = materialLinks.length
      ? `<div class="list">${materialLinks
          .map(
            (l) => `<div class="row">
              <div class="row-main">
                <div class="row-title">${esc(l.material)}</div>
                <div class="row-sub">${l.skill ? `навык: ${esc(l.skill)}` : ''}${l.topic ? ` тема: ${esc(l.topic)}` : ''} · ${roleLabel(l.role)}</div>
              </div>
              <div class="row-actions"><button class="btn sm danger" data-del-ml="${l.id}">Убрать</button></div>
            </div>`,
          )
          .join('')}</div>`
      : emptyState('Материалы не привязаны к навыкам. Пока связей нет, сценарий не сможет подобрать материал.');
    mlBox.querySelectorAll('[data-del-ml]').forEach((btn) => {
      btn.onclick = async () => {
        await api(`/api/intellect/material-links/${btn.dataset.delMl}`, { method: 'DELETE' });
        toast('Связь убрана');
        renderIntellect();
      };
    });
  }

  function roleLabel(role) {
    return (
      {
        explain: 'объяснение',
        practice: 'практика',
        test: 'проверка',
        example: 'пример',
        reference: 'справка',
      }[role] || role
    );
  }

  function openEdgeDialog(skills) {
    const html = `
      <div class="field"><label>Что является предпосылкой</label>
        <select class="select" id="e-from">${skills.map((s) => `<option value="${s.id}">${esc(s.name)}${s.area ? ` — ${esc(s.area)}` : ''}</option>`).join('')}</select>
      </div>
      <div class="field"><label>Для какого навыка</label>
        <select class="select" id="e-to">${skills.map((s) => `<option value="${s.id}">${esc(s.name)}${s.area ? ` — ${esc(s.area)}` : ''}</option>`).join('')}</select>
      </div>
      <div class="field"><label>Тип связи</label>
        <select class="select" id="e-kind">
          <option value="prerequisite">предпосылка</option>
          <option value="part_of">часть целого</option>
          <option value="related">просто связано</option>
        </select>
      </div>
      <div class="modal-actions">
        <button class="btn" id="e-cancel">Отмена</button>
        <button class="btn primary" id="e-save">Связать</button>
      </div>
    `;
    modal('Связь навыков', html, (dialog, close) => {
      dialog.querySelector('#e-cancel').onclick = close;
      dialog.querySelector('#e-save').onclick = async () => {
        const fromSkillId = dialog.querySelector('#e-from').value;
        const toSkillId = dialog.querySelector('#e-to').value;
        if (fromSkillId === toSkillId) {
          toast('Навык не может быть предпосылкой сам для себя');
          return;
        }
        try {
          await api('/api/intellect/graph/skills', {
            method: 'POST',
            body: { fromSkillId, toSkillId, kind: dialog.querySelector('#e-kind').value },
          });
          close();
          toast('Связь добавлена');
          renderIntellect();
        } catch (e) {
          toast(e.message);
        }
      };
    });
  }

  /* ---------- Блок профиля в карточке ученика ---------- */

  async function skillProfileBlock(studentId) {
    let data;
    try {
      data = await api(`/api/students/${studentId}/skills`);
    } catch {
      return '<div class="small">Профиль навыков недоступен.</div>';
    }
    if (!data.skills.length) {
      return `<div class="empty">Попыток пока нет. Отметьте первую — и здесь появится освоение.<br />
        <button class="btn sm mt" id="pf-add">Отметить попытку</button></div>`;
    }
    return `
      <div class="list">${data.skills
        .map(
          (s) => `<div>
            <div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline">
              <div class="row-title">${esc(s.skill)}</div>
              <div class="small">${levelLabel(s.mastery)}${s.mastery >= 80 ? ' · порог 80% пройден' : ` · до порога 80%: ${80 - s.mastery}%`}${s.isDue ? ' · пора повторить' : ''}</div>
            </div>
            <div class="progress mt" style="margin:6px 0 4px"><span style="width:${s.mastery}%;background:${s.mastery >= 75 ? 'linear-gradient(90deg,#22a06b,#4ecb8f)' : s.mastery >= 45 ? 'linear-gradient(90deg,#c98a00,#f0b429)' : 'linear-gradient(90deg,#d64545,#ef7a7a)'}"></span></div>
            <div class="row-sub">попыток ${s.attempts} · верно ${s.correct} · серия ${s.streak} · подсказок ${s.hintsUsed}${s.dueAt ? ` · повтор ${fmtShort(s.dueAt)}` : ''}</div>
          </div>`,
        )
        .join('')}</div>
      ${data.gaps.length ? `<div class="mt"><div class="small">Слабые предпосылки</div>${data.gaps
        .slice(0, 4)
        .map((g) => `<div class="row-sub">${esc(g.prerequisite)} → ${esc(g.skill)} · ${levelLabel(g.mastery)}</div>`)
        .join('')}</div>` : ''}
      <button class="btn sm mt" id="pf-add">Отметить попытку</button>
    `;
  }

  function fmtShort(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    return d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' });
  }

  async function openAttemptDialog(studentId, onDone) {
    let skills = [];
    try {
      skills = await api('/api/skills');
    } catch {
      skills = [];
    }
    if (!skills.length) {
      toast('Сначала заведите навыки в Библиотеке');
      return;
    }
    const html = `
      <div class="field"><label>Навык</label>
        <select class="select" id="at-skill">${skills.map((s) => `<option value="${s.id}">${esc(s.name)}${s.area ? ` — ${esc(s.area)}` : ''}</option>`).join('')}</select>
      </div>
      <div class="field"><label>Результат</label>
        <select class="select" id="at-correct">
          <option value="1">Верно</option>
          <option value="0">Ошибка</option>
        </select>
      </div>
      <div class="field"><label>Подсказок</label>
        <input class="input" id="at-hints" type="number" min="0" max="10" value="0" />
      </div>
      <div class="field"><label>Причина ошибки (если ошибка)</label>
        <select class="select" id="at-error">
          ${Object.entries(ERROR_LABELS)
            .filter(([k]) => k !== 'none')
            .map(([k, v]) => `<option value="${k}">${esc(v)}</option>`)
            .join('')}
        </select>
      </div>
      <div class="field"><label>Секунд на ответ</label>
        <input class="input" id="at-sec" type="number" min="0" max="3600" value="0" />
      </div>
      <div class="modal-actions">
        <button class="btn" id="at-cancel">Отмена</button>
        <button class="btn primary" id="at-save">Записать</button>
      </div>
    `;
    modal('Отметить попытку', html, (dialog, close) => {
      dialog.querySelector('#at-cancel').onclick = close;
      dialog.querySelector('#at-save').onclick = async () => {
        const correct = dialog.querySelector('#at-correct').value === '1';
        try {
          const res = await api(`/api/students/${studentId}/attempts`, {
            method: 'POST',
            body: {
              skillId: dialog.querySelector('#at-skill').value,
              correct,
              hintsUsed: Number(dialog.querySelector('#at-hints').value) || 0,
              errorKind: correct ? 'none' : dialog.querySelector('#at-error').value,
              seconds: Number(dialog.querySelector('#at-sec').value) || 0,
            },
          });
          close();
          toast(res.state ? `Сейчас: ${levelLabel(res.state.mastery)}` : 'Попытка записана');
          if (onDone) onDone(res);
        } catch (e) {
          toast(e.message);
        }
      };
    });
  }

  /* ---------- Сценарий занятия ---------- */

  function renderPlanEdit(plan) {
    const steps = plan.steps.map((s) => ({ ...s }));
    const kinds = Object.entries(STEP_LABELS);
    const paint = () => {
      view.innerHTML = `
        <div class="page-head"><div><button class="btn ghost sm" id="pe-back">← К сценарию</button>
          <h1 class="page-title" style="margin-top:8px">Правка сценария занятия</h1>
          <p class="page-sub">${esc(plan.student)}. Меняйте название, время и описание этапов, переставляйте их стрелками, удаляйте лишние и добавляйте свои. Ничего не сохранится, пока вы не нажмёте «Сохранить».</p></div>
          <div class="toolbar" style="margin:0"><button class="btn primary" id="pe-save">Сохранить</button></div></div>
        <label class="ad-l" style="display:flex;flex-direction:column;gap:4px;font-weight:600">Цель занятия<input class="input" id="pe-obj" value="${esc(plan.objective)}" /></label>
        <div class="list mt">${steps.map((s, i) => `<div class="card" data-i="${i}">
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;justify-content:space-between"><b>${i + 1}. Этап</b>
            <div><button class="btn sm" data-up="${i}" ${i === 0 ? 'disabled' : ''} aria-label="Выше">↑</button> <button class="btn sm" data-down="${i}" ${i === steps.length - 1 ? 'disabled' : ''} aria-label="Ниже">↓</button> <button class="btn sm danger" data-rm="${i}">Убрать этап</button></div></div>
          <div class="ad-form" style="margin-top:8px"><label>Тип этапа<select class="input" data-f="kind">${kinds.map(([k, n]) => `<option value="${esc(k)}" ${k === s.kind ? 'selected' : ''}>${esc(n)}</option>`).join('')}${kinds.some(([k]) => k === s.kind) ? '' : `<option selected value="${esc(s.kind)}">${esc(s.kind)}</option>`}</select></label>
            <label>Название этапа<input class="input" data-f="title" value="${esc(s.title)}" /></label>
            <label>Минут<input class="input" type="number" min="1" max="180" data-f="minutes" value="${esc(s.minutes)}" /></label></div>
          <label class="ad-l" style="display:flex;flex-direction:column;gap:4px;font-weight:600">Что делаем на этом этапе<textarea class="input" rows="3" data-f="description">${esc(s.description || '')}</textarea></label>
        </div>`).join('')}</div>
        <div class="toolbar mt"><button class="btn" id="pe-add">+ Добавить этап</button></div>`;
      const sync = () => view.querySelectorAll('[data-i]').forEach((c) => { const s = steps[Number(c.dataset.i)]; c.querySelectorAll('[data-f]').forEach((f) => { s[f.dataset.f] = f.dataset.f === 'minutes' ? Number(f.value) || 10 : f.value; }); });
      view.querySelector('#pe-back').onclick = () => renderPlan(plan);
      view.querySelector('#pe-add').onclick = () => { sync(); steps.push({ kind: 'custom', title: 'Новый этап', minutes: 10, description: '', skillIds: [], skills: [], materials: [], branch: {} }); paint(); };
      view.querySelectorAll('[data-up]').forEach((b) => { b.onclick = () => { sync(); const i = Number(b.dataset.up); [steps[i - 1], steps[i]] = [steps[i], steps[i - 1]]; paint(); }; });
      view.querySelectorAll('[data-down]').forEach((b) => { b.onclick = () => { sync(); const i = Number(b.dataset.down); [steps[i + 1], steps[i]] = [steps[i], steps[i + 1]]; paint(); }; });
      view.querySelectorAll('[data-rm]').forEach((b) => { b.onclick = () => { sync(); if (steps.length <= 1) { toast('В сценарии должен остаться хотя бы один этап'); return; } steps.splice(Number(b.dataset.rm), 1); paint(); }; });
      view.querySelector('#pe-save').onclick = async () => {
        sync();
        try { const res = await api(`/api/plans/${plan.id}`, { method: 'PATCH', body: { objective: view.querySelector('#pe-obj').value, steps } }); toast('Сценарий сохранён'); renderPlan(res); } catch (e) { toast(e.message || 'Не удалось сохранить'); }
      };
    };
    paint();
  }

  async function renderPlan(plan) {
    view.innerHTML = `
      <div class="page-head">
        <div>
          <button class="btn ghost sm" id="pl-back">← Ученики</button>
          <h1 class="page-title" style="margin-top:8px">Сценарий занятия</h1>
          <p class="page-sub">${esc(plan.student)}${plan.grade ? ` · ${plan.grade} класс` : ''} · ${esc(plan.objective)}</p>
        </div>
        <div class="toolbar" style="margin:0">
          ${plan.status === 'draft' ? '<button class="btn primary" id="pl-approve">Утвердить</button>' : pill(plan.status === 'finished' ? 'завершён' : 'утверждён', 'ok')}
          <button class="btn primary" id="pl-play">Открыть урок</button>
          ${plan.status !== 'finished' ? '<button class="btn" id="pl-edit">Править сценарий</button>' : ''}
          <button class="btn danger" id="pl-del">Удалить</button>
        </div>
      </div>
      <div id="pl-steps"></div>
      ${plan.log.length ? `<div class="card mt"><h3>Ход занятия</h3>${plan.log
        .map((l) => `<div class="row-sub">${esc(l.title || 'шаг')} — ${esc(outcomeLabel(l.outcome))}${l.note ? ` · ${esc(l.note)}` : ''}</div>`)
        .join('')}</div>` : ''}
    `;
    view.querySelector('#pl-back').onclick = () => ctx.renderStudentCardView(plan.studentId);
    if (plan.status === 'draft') {
      view.querySelector('#pl-approve').onclick = async () => {
        const res = await api(`/api/plans/${plan.id}/approve`, { method: 'POST' });
        toast('Сценарий утверждён — можно вести занятие');
        renderPlan(res);
      };
    }
    view.querySelector('#pl-play').onclick = () => ctx.lessonPlayer.open(plan.id);
    const ed = view.querySelector('#pl-edit'); if (ed) ed.onclick = () => renderPlanEdit(plan);
    view.querySelector('#pl-del').onclick = async () => {
      if (!confirm('Удалить сценарий?')) return;
      await api(`/api/plans/${plan.id}`, { method: 'DELETE' });
      toast('Сценарий удалён');
      ctx.renderStudentCardView(plan.studentId);
    };

    const box = view.querySelector('#pl-steps');
    box.innerHTML = `<div class="list">${plan.steps
      .map(
        (s, i) => `<div class="card" style="${i < plan.currentStep ? 'opacity:.62' : ''}">
          <div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline">
            <div>
              <div class="row-title">${i + 1}. ${esc(s.title)}</div>
              <div class="row-sub">${esc(STEP_LABELS[s.kind] || s.kind)} · ${s.minutes} мин</div>
            </div>
            ${i < plan.currentStep ? pill('пройден', 'ok') : i === plan.currentStep ? pill('сейчас', 'warn') : pill('дальше', 'muted')}
          </div>
          ${s.description ? `<p class="small mt">${esc(s.description)}</p>` : ''}
          ${s.skills?.length ? `<div class="mt">${s.skills.map((k) => pill(k, 'muted')).join(' ')}</div>` : ''}
          ${s.materials?.length ? `<div class="row-sub mt">Материалы: ${s.materials.map((m) => esc(m.title)).join('; ')}</div>` : ''}
          ${s.branch?.ifStrong || s.branch?.ifWeak ? `<div class="row-sub mt">${s.branch.ifStrong ? `Если сильный: ${esc(s.branch.ifStrong)} ` : ''}${s.branch.ifWeak ? `Если слабый: ${esc(s.branch.ifWeak)}` : ''}</div>` : ''}
          ${i === plan.currentStep && plan.status !== 'finished' ? `<div class="toolbar mt">
            <button class="btn sm primary" data-done="${i}">Выполнено</button>
            <button class="btn sm" data-partial="${i}">Частично</button>
            <button class="btn sm" data-skip="${i}">Пропустить</button>
            <button class="btn sm" data-attempt="${i}">Отметить ответ</button>
          </div>` : ''}
        </div>`,
      )
      .join('')}</div>`;

    const adv = async (i, outcome) => {
      const note = outcome === 'partial' ? prompt('Что получилось, а что нет?') || '' : '';
      const res = await api(`/api/plans/${plan.id}/advance`, { method: 'POST', body: { step: i, outcome, note } });
      renderPlan(res);
    };
    box.querySelectorAll('[data-done]').forEach((b) => (b.onclick = () => adv(Number(b.dataset.done), 'done')));
    box.querySelectorAll('[data-partial]').forEach((b) => (b.onclick = () => adv(Number(b.dataset.partial), 'partial')));
    box.querySelectorAll('[data-skip]').forEach((b) => (b.onclick = () => adv(Number(b.dataset.skip), 'skipped')));
    box.querySelectorAll('[data-attempt]').forEach((b) => {
      b.onclick = () => openAttemptDialog(plan.studentId, () => toast('Попытка сохранена в профиль'));
    });
  }

  function outcomeLabel(o) {
    return { done: 'выполнено', partial: 'частично', skipped: 'пропущено', failed: 'не удалось' }[o] || o;
  }

  async function openPlanDialog(studentId, onDone) {
    let skills = [];
    try {
      skills = await api('/api/skills');
    } catch {
      skills = [];
    }
    const html = `
      <div class="field"><label>О чём урок (можно несколько тем, каждая с новой строки)</label>
        <textarea class="input" id="pd-topics" rows="3" placeholder="Например:&#10;Н и НН в прилагательных&#10;Правописание приставок"></textarea>
        <small style="color:var(--muted)">Напишите темы своими словами. Если тема есть в базе, возьму из неё правила и упражнения, если нет — подскажу, что добавить.</small>
      </div>
      <div class="field"><label>Цель занятия (необязательно)</label>
        <input class="input" id="pd-obj" placeholder="Например: применять правило в новом контексте" />
      </div>
      <div class="field"><label>Длительность, минут</label>
        <input class="input" id="pd-dur" type="number" min="20" max="180" value="60" />
      </div>
      <div class="field"><label>Фокус по навыкам (необязательно; если не выбирать — возьму слабые навыки)</label>
        <select class="select" id="pd-focus" multiple size="5">
          ${skills.map((s) => `<option value="${s.id}">${esc(s.name)}${s.area ? ` — ${esc(s.area)}` : ''}</option>`).join('')}
        </select>
      </div>
      <div class="modal-actions">
        <button class="btn" id="pd-cancel">Отмена</button>
        <button class="btn" id="pd-build">Собрать сценарий для правки</button>
        <button class="btn primary" id="pd-start">Начать урок</button>
      </div>
    `;
    modal('Новый сценарий занятия', html, (dialog, close) => {
      dialog.querySelector('#pd-cancel').onclick = close;
      dialog.querySelector('#pd-start').onclick = () => { const t = dialog.querySelector('#pd-topics').value; close(); ctx.sessionPlayer.start(studentId, t); };
      dialog.querySelector('#pd-build').onclick = async () => {
        const focusSkillIds = [...dialog.querySelector('#pd-focus').selectedOptions].map((o) => o.value);
        try {
          const plan = await api(`/api/students/${studentId}/plans`, {
            method: 'POST',
            body: {
              objective: dialog.querySelector('#pd-obj').value.trim(),
              topics: dialog.querySelector('#pd-topics').value,
              durationMin: Number(dialog.querySelector('#pd-dur').value) || 60,
              focusSkillIds,
            },
          });
          close();
          toast('Сценарий собран — проверьте и утвердите');
          if (onDone) onDone(plan);
        } catch (e) {
          toast(e.message);
        }
      };
    });
  }

  return { renderIntellect, skillProfileBlock, openAttemptDialog, openPlanDialog, renderPlan, ERROR_LABELS };
}
