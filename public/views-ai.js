/* ИИ-помощник преподавателя в карточке ученика: анализ, черновик занятия, подсказки.
   Всё, что показывает ИИ, — предложения. Гипотезы подписаны как гипотезы; решение за преподавателем. */

export function createAiView(ctx) {
  const { api, esc, modal, toast, pill, emptyState } = ctx;

  const list = (items, render) => (items.length ? `<ul>${items.map(render).join('')}</ul>` : '');

  function analysisHtml(r) {
    const a = r.analysis;
    if (!a) return emptyState('Анализ недоступен.');
    return `
      <p>${esc(a.summary)}</p>
      <div class="ai-label">Что наблюдалось (факты)</div>
      ${list(a.facts, (f) => `<li>${esc(f.claim)} <span class="small">· наблюдений: ${f.evidenceRefs.length}</span></li>`) || '<p class="small">Фактов нет.</p>'}
      <div class="ai-label">Гипотезы — это не факты и не диагноз</div>
      ${a.hypotheses.map((h) => `
        <div class="ai-hyp">
          <div>${esc(h.claim)} ${pill(`уверенность: ${{ low: 'низкая', medium: 'средняя', high: 'высокая' }[h.confidence] || h.confidence}`, 'muted')}</div>
          <div class="small">Основание: ${esc(h.confidenceBasis)}</div>
          <div class="small">Другие объяснения: ${esc(h.alternatives.join(' · '))}</div>
          <div class="small">Что опровергло бы: ${esc(h.whatWouldDisconfirm)}</div>
        </div>`).join('') || '<p class="small">Гипотез нет.</p>'}
      <div class="ai-label">Как это проверить на занятии</div>
      ${list(a.probes, (p) => `<li>${esc(p.prompt)} <span class="small">— ${esc(p.purpose)}</span></li>`) || '<p class="small">—</p>'}
      <div class="ai-label">Предложения (решаете вы)</div>
      ${list(a.recommendations, (x) => `<li>${esc(x.action)} <span class="small">· ${esc(x.rationale)}</span></li>`) || '<p class="small">—</p>'}
      <div class="ai-label">Ограничения</div>
      ${list(a.limitations, (l) => `<li class="small">${esc(l)}</li>`)}`;
  }

  async function showAnalysis(studentId, out) {
    out.innerHTML = '<div class="small">Анализирую…</div>';
    try {
      const r = await api(`/api/students/${studentId}/ai/analysis`);
      out.innerHTML = r.observationCount
        ? analysisHtml(r)
        : emptyState('Попыток ученика с привязкой к навыку пока нет. Внесите их в «Освоение навыков» или через задания — ИИ не выдумывает данные.');
    } catch (e) { out.innerHTML = `<div class="empty">${esc(e.message)}</div>`; }
  }

  function copilotHtml(c) {
    const items = (c.knownFacts ?? c.facts ?? []);
    return `
      ${c.note ? `<p>${esc(c.note)}</p>` : ''}
      ${items.length ? `<div class="ai-label">Известно</div>${list(items, (f) => `<li>${esc(f.claim)}</li>`)}` : ''}
      ${(c.openQuestions ?? []).length ? `<div class="ai-label">Что выяснить</div>${list(c.openQuestions, (q) => `<li>${esc(q.question)}</li>`)}` : ''}
      ${(c.suggestedProbes ?? c.nextQuestionSuggestions ?? []).length ? `<div class="ai-label">Вопросы и проверки</div>${list(c.suggestedProbes ?? c.nextQuestionSuggestions, (p) => `<li>${esc(p.prompt ?? p)}</li>`)}` : ''}
      ${(c.alternativeExplanations ?? []).length ? `<div class="ai-label">Другие способы объяснить</div>${list(c.alternativeExplanations, (x) => `<li>${esc(x)}</li>`)}` : ''}
      ${(c.nextStepSuggestions ?? []).length ? `<div class="ai-label">Следующий шаг</div>${list(c.nextStepSuggestions, (x) => `<li>${esc(x.action)}</li>`)}` : ''}
      ${(c.dataWarnings ?? []).length ? `<div class="ai-label">Предупреждения</div>${list(c.dataWarnings, (x) => `<li class="small">${esc(x)}</li>`)}` : ''}`;
  }

  async function showCopilot(studentId, phase, out) {
    out.innerHTML = '<div class="small">Готовлю подсказки…</div>';
    try {
      const c = await api(`/api/students/${studentId}/ai/copilot/${phase}`, { method: 'POST', body: {} });
      out.innerHTML = copilotHtml(c) || emptyState('Подсказок пока нет.');
    } catch (e) { out.innerHTML = `<div class="empty">${esc(e.message)}</div>`; }
  }

  async function openDraftDialog(studentId, onDone) {
    const [student, skills, status] = await Promise.all([
      api(`/api/students/${studentId}`), api('/api/skills').catch(() => []), api('/api/ai/status').catch(() => ({ frames: {} })),
    ]);
    const topicList = [
      ...(await api(`/api/students/${studentId}/exam-prep/topics`).catch(() => [])).map((t) => ({ name: t.title })),
      ...(await api(`/api/topics?grade=${student.grade || ''}`).catch(() => [])),
    ].filter((t, i, a) => a.findIndex((x) => x.name === t.name) === i);
    const next = await api(`/api/students/${studentId}/next-steps`).catch(() => null);
    const sug = next?.lessonTopics?.suggestions ?? [];
    const sugHtml = sug.length
      ? `<div class="field"><label>Что предлагает платформа по данным ученика</label><div class="list">${sug.map((x, i) => `
          <div class="row"><div class="row-main"><div class="row-title">${esc(x.inBase ? (x.topicTitle || `Тема № ${x.topicN}`) : x.skill)}</div>
            <div class="row-sub">${esc(x.skill)} · ${esc(x.reason)}${x.note ? ` · ${esc(x.note)}` : ''}</div></div>
            ${x.inBase ? `<button class="btn sm" data-sug="${i}">Взять</button>` : ''}</div>`).join('')}</div></div>`
      : (next?.lessonTopics?.note ? `<p class="small">${esc(next.lessonTopics.note)}</p>` : '');
    const html = sugHtml + `
      <datalist id="d-topics">${topicList.map((t) => `<option value="${esc(t.name)}"></option>`).join('')}</datalist>
      <div class="field"><label>Цель занятия</label><textarea class="textarea" id="d-goal" rows="2">${esc(student.goals || '')}</textarea>
        <p class="small" style="margin:6px 0 0">По умолчанию — цель ученика. Урок подстраивается под неё.</p></div>
      <div class="field"><label>Критерий достижения (как поймём, что получилось)</label>
        <input class="input" id="d-crit" placeholder="например: верно выполняет 2 новых задания без подсказок и объясняет ход" /></div>
      <div class="form-row">
        <div class="field"><label>Тема</label><input class="input" id="d-topic" list="d-topics" placeholder="выберите тему из программы класса или впишите свою" /></div>
        <div class="field"><label>Длительность</label>
          <select class="select" id="d-dur"><option>30</option><option selected>45</option><option>60</option><option>90</option></select></div>
      </div>
      <div class="field"><label>Целевое умение (можно несколько)</label>
        <select class="select" id="d-skill" multiple size="4">${skills.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></div>
      <div class="field"><label>Методическая рамка</label>
        <select class="select" id="d-frame"><option value="">Определить по теме</option>
          ${Object.entries(status.frames || {}).map(([k, v]) => `<option value="${k}">${esc(v.label)}</option>`).join('')}</select></div>
      <div id="d-out"></div>
      <div class="modal-actions"><button class="btn" id="d-cancel">Закрыть</button><button class="btn primary" id="d-go">Составить черновик</button></div>`;
    modal('Черновик занятия (ИИ)', html, (dialog, close) => {
      dialog.querySelector('#d-cancel').onclick = close;
      dialog.querySelectorAll('[data-sug]').forEach((b) => {
        b.onclick = () => {
          const x = sug[Number(b.dataset.sug)];
          dialog.querySelector('#d-topic').value = x.topicTitle || x.skill;
          const opt = x.skillId && dialog.querySelector(`#d-skill option[value="${x.skillId}"]`);
          if (opt) opt.selected = true;
          toast('Тема подставлена: проверьте цель и составьте черновик');
        };
      });
      dialog.querySelector('#d-go').onclick = async () => {
        const out = dialog.querySelector('#d-out');
        out.innerHTML = '<div class="small">Составляю…</div>';
        try {
          const r = await api(`/api/students/${studentId}/ai/lesson`, { method: 'POST', body: {
            goal: dialog.querySelector('#d-goal').value.trim(),
            successCriterion: dialog.querySelector('#d-crit').value.trim(),
            topic: dialog.querySelector('#d-topic').value.trim(),
            durationMin: Number(dialog.querySelector('#d-dur').value),
            skillIds: [...dialog.querySelector('#d-skill').selectedOptions].map((o) => o.value),
            frame: dialog.querySelector('#d-frame').value || undefined,
          } });
          if (r.status !== 'draft_ready') {
            const fl = r.firstLesson;
            const mat = (m) => `<li class="small"><b>${esc(m.title || m.kind || '')}</b> ${esc(String(m.text || m.instr || m.body || '').slice(0, 200))}</li>`;
            out.innerHTML = `<p>${esc(r.message || 'Данных недостаточно.')}</p>${list(r.teacherQuestions || [], (q) => `<li>${esc(q)}</li>`)}${list(r.probes || [], (p) => `<li>${esc(p.prompt)}</li>`)}
              ${fl ? `<div class="ai-label">Для первой диагностики · тема № ${esc(String(fl.topicN))} «${esc(fl.topicTitle)}»</div><p class="small">${esc(fl.note)}</p>${fl.rules.length ? `<div class="ai-label">Правило</div>${list(fl.rules, mat)}` : ''}${fl.tasks.length ? `<div class="ai-label">Задания</div>${list(fl.tasks, mat)}` : ''}` : ''}`;
            return;
          }
          out.innerHTML = `
            <p>${pill('черновик, не опубликован', 'muted')} Рамка: <b>${esc(r.frame.label)}</b></p>
            <p class="small">${esc(r.frame.source)}</p>
            ${r.base?.found ? `<p class="small">Из учебной базы: тема № ${esc(String(r.base.topicN))}${r.base.topicTitle ? ` «${esc(r.base.topicTitle)}»` : ''}. Уровень ученика: <b>${esc(r.base.profile.label)}</b> (${esc(r.base.profile.why)}).</p>` : ''}
            <div class="list">${r.steps.map((s) => `<div class="row"><div class="row-main"><div class="row-title">${esc(s.title)}</div><div class="row-sub">${s.minutes} мин${s.materials?.length ? ` · ${esc(s.materials.map((m) => m.title).join('; '))}` : ''}</div></div></div>`).join('')}</div>
            ${r.sources.length ? `<div class="ai-label">Первоисточники (дословно)</div>${list(r.sources, (x) => `<li class="small">${esc(x.citation)}</li>`)}` : ''}
            <div class="ai-label">Ограничения</div>${list(r.limitations, (l) => `<li class="small">${esc(l)}</li>`)}
            <div class="modal-actions"><button class="btn primary" id="d-open">Открыть сценарий</button></div>`;
          out.querySelector('#d-open').onclick = async () => { close(); const plan = await api(`/api/plans/${r.planId}`); onDone?.(plan); };
        } catch (e) { out.innerHTML = `<div class="empty">${esc(e.message)}</div>`; }
      };
    });
  }

  /* Задания для ученика: подбор из учебной базы под его уровень, без повторов, с ключом.
     Ничего не уходит ученику: «Сохранить» создаёт ЧЕРНОВИК задания, публикуете вы сами. */
  async function openTasksDialog(studentId) {
    const student = await api(`/api/students/${studentId}`);
    const topicList = [
      ...(await api(`/api/students/${studentId}/exam-prep/topics`).catch(() => [])).map((t) => ({ name: t.title })),
      ...(await api(`/api/topics?grade=${student.grade || ''}`).catch(() => [])),
    ].filter((t, i, a) => a.findIndex((x) => x.name === t.name) === i);
    const next = await api(`/api/students/${studentId}/next-steps`).catch(() => null);
    const sug = (next?.lessonTopics?.suggestions ?? []).filter((x) => x.inBase);
    const sugHtml = sug.length
      ? `<div class="field"><label>Что предлагает платформа по данным ученика</label><div class="list">${sug.map((x, i) => `
          <div class="row"><div class="row-main"><div class="row-title">${esc(x.topicTitle || `Тема № ${x.topicN}`)}</div><div class="row-sub">${esc(x.reason)}</div></div>
            <button class="btn sm" data-tsug="${i}">Взять</button></div>`).join('')}</div></div>`
      : '';
    const html = `${sugHtml}
      <datalist id="t-topics">${topicList.map((t) => `<option value="${esc(t.name)}"></option>`).join('')}</datalist>
      <div class="field"><label>Тема</label><input class="input" id="t-topic" list="t-topics" placeholder="Например, безударные гласные в корне"></div>
      <div class="field"><label>Сколько заданий</label><input class="input" id="t-n" type="number" min="3" max="20" value="8"></div>
      <p class="small">Берутся готовые задания из учебной базы с коротким ответом (слово, буква, «да»/«нет»): их можно проверить автоматически. Уровень — по освоению ученика, уже выданное не повторяется.</p>
      <div id="t-out" class="ai-box"></div>
      <div class="modal-actions"><button class="btn" id="t-cancel">Закрыть</button><button class="btn primary" id="t-go">Подобрать задания</button></div>`;
    modal('Задания для ученика', html, (dialog, close) => {
      dialog.querySelector('#t-cancel').onclick = close;
      dialog.querySelectorAll('[data-tsug]').forEach((b) => {
        b.onclick = () => { const x = sug[Number(b.dataset.tsug)]; dialog.querySelector('#t-topic').value = x.topicTitle || x.skill; toast('Тема подставлена'); };
      });
      const run = async () => {
        const out = dialog.querySelector('#t-out');
        const topic = dialog.querySelector('#t-topic').value.trim();
        if (!topic) { out.innerHTML = '<div class="empty">Укажите тему.</div>'; return; }
        out.innerHTML = '<div class="small">Подбираю…</div>';
        try {
          const q = new URLSearchParams({ studentId, topicName: topic, n: dialog.querySelector('#t-n').value });
          const r = await api(`/api/base/variant?${q}`);
          let last = '';
          const body = r.items.map((x) => { const h = x.instr !== last ? `<div class="ai-label">${esc(x.instr)}</div>` : ''; last = x.instr; return `${h}<p style="margin:2px 0"><b>${x.num}.</b> ${esc(x.item)}</p>`; }).join('');
          out.innerHTML = `
            <p>${pill('черновик, ученику не виден', 'muted')} ${r.count} заданий по теме «${esc(r.topic.title)}». Уровень ученика: <b>${esc(r.profile.label)}</b> (${esc(r.profile.why)}).</p>
            ${body}
            ${list(r.caveats, (c) => `<li class="small">${esc(c)}</li>`)}
            <details><summary class="small">Показать ключ</summary>${r.key.map((k) => `<p style="margin:2px 0"><b>${k.num}.</b> ${esc(k.answer)}</p>`).join('')}</details>
            <div class="modal-actions"><button class="btn" id="t-again">Другой набор</button><button class="btn primary" id="t-save">Сохранить как черновик задания</button></div>`;
          out.querySelector('#t-again').onclick = run;
          out.querySelector('#t-save').onclick = async () => {
            try { await api('/api/assignments', { method: 'POST', body: r.assignment }); toast('Черновик создан: откройте «Задания», проверьте ключ и опубликуйте'); close(); }
            catch (e) { toast(e.message || 'Не удалось сохранить'); }
          };
        } catch (e) { out.innerHTML = `<div class="empty">${esc(e.message)}</div>`; }
      };
      dialog.querySelector('#t-go').onclick = run;
    });
  }

  async function renderAiBox(studentId, box, onPlan) {
    const st = await api('/api/ai/status').catch(() => ({ mode: 'rules' }));
    box.innerHTML = `
      <p class="small" style="margin:0 0 8px">Режим: ${st.localModel ? 'правила + локальная модель на этом компьютере' : 'правила (без нейросети)'}. ИИ предлагает — вы решаете.</p>
      <div class="toolbar" style="margin:0 0 8px">
        <button class="btn sm" id="ai-an">Что видно по данным</button>
        <button class="btn sm" id="ai-before">Подсказки к занятию</button>
        <button class="btn sm primary" id="ai-draft">Составить черновик занятия</button>
        <button class="btn sm" id="ai-tasks">Подобрать задания</button>
        <button class="btn sm" id="ai-prep">Домашка и подготовка</button>
      </div>
      <div id="ai-out" class="ai-box"></div>`;
    const out = box.querySelector('#ai-out');
    box.querySelector('#ai-an').onclick = () => showAnalysis(studentId, out);
    box.querySelector('#ai-before').onclick = () => showCopilot(studentId, 'before', out);
    box.querySelector('#ai-draft').onclick = () => openDraftDialog(studentId, onPlan).catch((e) => toast(e.message));
    box.querySelector('#ai-tasks').onclick = () => openTasksDialog(studentId).catch((e) => toast(e.message));
    box.querySelector('#ai-prep').onclick = () => openPrepDialog(studentId).catch((e) => toast(e.message));
  }

  async function openPrepDialog(studentId) {
    const student = await api(`/api/students/${studentId}`);
    const planT = await api(`/api/students/${studentId}/exam-prep/topics`).catch(() => []);
    const draw = (list) => (list.length ? `<div class="list">${list.map((p) => `
      <div class="row"><div class="row-main"><div class="row-title">${esc(p.title)} · ${esc(p.dueDate.split('-').reverse().join('.'))}${p.past ? ' (прошла)' : ''}</div>
        <div class="row-sub">${p.topics.map((t) => `${esc(t.title)}: ${esc(t.state)}`).join('; ')}</div></div>
        <button class="btn sm" data-pdel="${esc(p.id)}">Убрать</button></div>`).join('')}</div>` : '<div class="empty">Подготовок пока нет.</div>');
    const html = `<div id="p-list"></div>
      <div class="field"><label>Что за работа</label><input class="input" id="p-title" list="p-kinds" placeholder="Домашняя работа, контрольная, диктант…"><datalist id="p-kinds"><option value="Домашняя работа"></option><option value="Контрольная работа"></option><option value="Самостоятельная работа"></option><option value="Диктант"></option></datalist></div>
      <div class="field"><label>Дата работы</label><input class="input" id="p-date" type="date"></div>
      <div class="field"><label>Темы работы (отметьте)</label>${planT.length ? `<div class="list" style="max-height:220px;overflow:auto">${planT.map((t) => `<label class="row" style="cursor:pointer"><input type="checkbox" data-pt="${t.n}"> <span class="row-main">${esc(t.title)}</span></label>`).join('')}</div>` : '<div class="empty">Для класса ученика нет тем в базе.</div>'}</div>
      <p class="small">Платформа каждый день сама раскладывает ещё не усвоенное на оставшиеся дни, слабое идёт первым. Ученик увидит это в разделе «Домашняя работа» и позанимается с цифровым учителем.</p>
      <div id="p-out" class="ai-box"></div>
      <div class="modal-actions"><button class="btn" id="p-cancel">Закрыть</button><button class="btn primary" id="p-go">Назначить подготовку</button></div>`;
    modal('Домашка и подготовка к работе', html, (dialog, close) => {
      dialog.querySelector('#p-cancel').onclick = close;
      const out = dialog.querySelector('#p-out');
      const paint = async () => {
        const list = await api(`/api/students/${studentId}/exam-prep`).catch(() => []);
        dialog.querySelector('#p-list').innerHTML = draw(list);
        dialog.querySelectorAll('[data-pdel]').forEach((b) => { b.onclick = async () => { await api(`/api/students/${studentId}/exam-prep/${b.dataset.pdel}`, { method: 'DELETE' }); paint(); }; });
      };
      paint();
      dialog.querySelector('#p-go').onclick = async () => {
        try {
          const r = await api(`/api/students/${studentId}/exam-prep`, { method: 'POST', body: { title: dialog.querySelector('#p-title').value, dueDate: dialog.querySelector('#p-date').value, topicNs: [...dialog.querySelectorAll('[data-pt]:checked')].map((x) => Number(x.dataset.pt)) } });
          out.innerHTML = r.missing?.length ? `<div class="small">Не нашла в базе: ${esc(r.missing.join('; '))}. Остальное назначено.</div>` : '<div class="small">Назначено.</div>';
          dialog.querySelectorAll('[data-pt]').forEach((x) => { x.checked = false; });
          paint();
        } catch (e) { out.innerHTML = `<div class="small">${esc(e.message)}</div>`; }
      };
    });
  }

  return { renderAiBox, openDraftDialog, openTasksDialog, openPrepDialog, showCopilot, copilotHtml };
}
