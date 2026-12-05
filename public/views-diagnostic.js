/* Раздел «Диагностика»: живой урок-исследование.
   Слева — слайды и баллы, в центре — что отвечает ученик и ключи, справа сверху — ссылка, таймер, «вести ученика». */

const STATUS = { 'С': 'самостоятельно', 'У': 'после уточнения', 'П': 'после подсказки', 'Н': 'не получилось', 'И': 'не изучалось' };
const LEVEL = { stable: ['устойчиво', 'ok'], unstable: ['нестабильно', 'warn'], forming: ['формируется', 'warn'], none: ['не выявлено', 'danger'], check: ['нужна проверка', ''] };

export function createDiagnosticView(ctx) {
  const { api, esc, view, toast, pill, emptyState } = ctx;
  let live = null; // { id, g, cur, poll, tick }

  const stop = () => { if (live) { clearInterval(live.poll); clearInterval(live.tick); live = null; } };
  const fullUrl = (path) => `${(window.SLOVO_BASE || location.origin)}${path}`;
  const fmtSec = (n) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;

  /* ---------- Список ---------- */

  async function renderDiagnostic() {
    stop();
    const [students, templates, sessions] = await Promise.all([api('/api/students'), api('/api/diag/templates'), api('/api/diag/sessions')]);
    view.innerHTML = `
      <div class="page-head"><div><h2>Диагностика</h2><p class="small">Первый урок с учеником: интерактивные задания, ключи и оценка видны только вам. Результат строит карту навыков и маршрут.</p></div></div>
      <div class="card">
        <h3>Новая диагностика</h3>
        <div class="toolbar" style="margin:0">
          <select id="dg-st" aria-label="Ученик">${students.length ? students.map((s) => `<option value="${s.id}">${esc(s.fullName)} · ${s.grade} кл.</option>`).join('') : '<option value="">Сначала добавьте ученика</option>'}</select>
          <select id="dg-tpl" aria-label="Диагностика">${templates.map((t) => `<option value="${t.id}">${esc(t.title)} · ${t.grade} кл. · ${t.durationMin} мин · ${t.max} баллов</option>`).join('')}</select>
          <button class="btn primary" id="dg-go" ${students.length ? '' : 'disabled'}>Начать</button>
        </div>
      </div>
      <div class="card mt"><h3>Проведённые и начатые</h3>
        ${sessions.length ? `<div style="overflow-x:auto"><table class="table"><thead><tr><th>Ученик</th><th>Диагностика</th><th>Статус</th><th>Результат</th><th></th></tr></thead><tbody>${sessions.map((s) => `
          <tr><td>${esc(s.studentName)}</td><td>${esc(s.title)}</td>
          <td>${s.status === 'finished' ? pill('завершена', 'ok') : pill('идёт', 'warn')}</td>
          <td>${s.max ? `${s.earned} из ${s.max}` : '—'}</td>
          <td style="text-align:right"><button class="btn sm" data-open="${s.id}">Открыть</button> <button class="btn sm danger" data-del="${s.id}">Удалить</button></td></tr>`).join('')}</tbody></table></div>` : emptyState('Диагностик пока нет. Выберите ученика и нажмите «Начать».')}
      </div>`;
    const studentSelect = view.querySelector('#dg-st');
    const templateSelect = view.querySelector('#dg-tpl');
    const startButton = view.querySelector('#dg-go');
    function syncTemplates() {
      const selectedStudent = students.find((student) => student.id === studentSelect.value);
      const matching = selectedStudent
        ? templates.filter((template) => Number(template.grade) === Number(selectedStudent.grade))
        : [];
      templateSelect.innerHTML = matching.length
        ? matching.map((template) => `<option value="${template.id}">${esc(template.title)} · ${template.grade} кл. · ${template.durationMin} мин · ${template.max} баллов</option>`).join('')
        : `<option value="">Для ${selectedStudent ? `${selectedStudent.grade} класса` : 'выбранного класса'} комплект пока не подготовлен</option>`;
      templateSelect.disabled = !matching.length;
      startButton.disabled = !matching.length;
    }
    studentSelect.addEventListener('change', syncTemplates);
    if (ctx.state.diagStudent) {
      studentSelect.value = ctx.state.diagStudent;
      ctx.state.diagStudent = null;
    }
    syncTemplates();
    startButton.onclick = async () => {
      try { const s = await api(`/api/students/${view.querySelector('#dg-st').value}/diag`, { method: 'POST', body: { template: view.querySelector('#dg-tpl').value } }); openSession(s.id); }
      catch (e) { toast(e.message); }
    };
    view.querySelectorAll('[data-open]').forEach((b) => { b.onclick = () => openSession(b.dataset.open); });
    view.querySelectorAll('[data-del]').forEach((b) => {
      b.onclick = async () => {
        if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Точно удалить?'; setTimeout(() => { b.dataset.sure = ''; b.textContent = 'Удалить'; }, 3000); return; }
        try { await api(`/api/diag/sessions/${b.dataset.del}`, { method: 'DELETE' }); toast('Диагностика удалена'); renderDiagnostic(); } catch (e) { toast(e.message); }
      };
    });
  }

  /* ---------- Живая диагностика ---------- */

  async function openSession(id) {
    stop();
    const [g, errorTypes] = await Promise.all([api(`/api/diag/sessions/${id}`), api('/api/diag/error-types')]);
    live = { id, g, cur: Math.min(g.state.teacherSlide ?? 0, g.template.slides.length - 1), errorTypes, sig: '' };
    if (g.session.status === 'finished') { renderReport(); return; }
    shell();
    live.poll = setInterval(refresh, 2000);
    live.tick = setInterval(updateTimer, 1000);
  }

  async function refresh() {
    if (!live || ctx.state.route !== 'diagnostic') { stop(); return; }
    try {
      const g = await api(`/api/diag/sessions/${live.id}`);
      const sig = JSON.stringify([g.state.answers, g.state.slide, g.scores]);
      const typing = document.activeElement && /TEXTAREA|INPUT/.test(document.activeElement.tagName) && view.contains(document.activeElement);
      live.g = g;
      if (sig !== live.sig) { live.sig = sig; if (!typing) { renderSide(); renderMain(); } else renderSide(); }
      updateTimer(); renderTop();
    } catch { /* повторим на следующем такте */ }
  }

  const finished = () => live.g.session.status === 'finished';

  async function patch(body) {
    try { live.g = await api(`/api/diag/sessions/${live.id}`, { method: 'PATCH', body }); live.sig = ''; return true; }
    catch (e) { toast(e.message); return false; }
  }

  function shell() {
    const g = live.g;
    view.innerHTML = `
      <div class="page-head">
        <div><button class="btn sm ghost" id="dg-back">← К списку</button>
          <h2 style="margin-top:8px">${esc(g.template.title)} · ${esc(g.student.name)}</h2></div>
        <div id="dg-top"></div>
      </div>
      <div class="dg-grid"><aside class="card dg-side" id="dg-side"></aside><section id="dg-main"></section></div>`;
    view.querySelector('#dg-back').onclick = () => { stop(); renderDiagnostic(); };
    renderTop(); renderSide(); renderMain();
  }

  function renderTop() {
    const g = live.g; const t = g.state.timer ?? {};
    const el = view.querySelector('#dg-top'); if (!el) return;
    const link = fullUrl(g.session.path);
    el.innerHTML = finished() ? `${pill('завершена', 'ok')} <a class="btn sm" href="/api/diag/sessions/${live.id}/protocol.csv">Протокол (CSV)</a>` : `
      <div class="toolbar" style="margin:0;gap:8px">
        <span class="dg-timer" id="dg-timer">${fmtSec(elapsed())}</span>
        <button class="btn sm" data-tm="${t.running ? 'pause' : 'start'}">${t.running ? 'Пауза' : 'Старт'}</button>
        <label class="small dg-follow"><input type="checkbox" id="dg-follow" ${g.state.follow ? 'checked' : ''}/> Вести ученика за собой</label>
        <button class="btn sm" id="dg-copy">Скопировать ссылку для ученика</button>
        <button class="btn sm" id="dg-video">Видеозвонок</button>
        <a class="btn sm" href="/api/diag/sessions/${live.id}/protocol.csv">Протокол</a>
        <button class="btn sm primary" id="dg-finish">Завершить</button>
      </div>
      <p class="small" style="margin:6px 0 0;text-align:right">Ученик сейчас на слайде <b>${(g.state.slide ?? 0) + 1}</b> · ссылка работает с того же компьютера или из вашей сети</p>`;
    el.querySelectorAll('[data-tm]').forEach((b) => { b.onclick = () => patch({ timer: { action: b.dataset.tm } }).then(renderTop); });
    el.querySelector('#dg-follow')?.addEventListener('change', (e) => patch({ follow: e.target.checked, teacherSlide: live.cur }));
    el.querySelector('#dg-copy')?.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(link); toast('Ссылка скопирована'); } catch { prompt('Скопируйте ссылку', link); }
    });
    el.querySelector('#dg-video')?.addEventListener('click', videoCall);
    el.querySelector('#dg-finish')?.addEventListener('click', finish);
  }
  async function videoCall() {
    const sid = live.g.session.studentId;
    try {
      let cl = await api(`/api/students/${sid}/call-link`);
      if (!cl?.meetingUrl) {
        const url = prompt('Вставьте ссылку на встречу в Телемосте (создаётся на telemost.yandex.ru за пару секунд). Она сохранится для этого ученика.');
        if (!url) return;
        cl = await api(`/api/students/${sid}/call-link`, { method: 'PUT', body: { meetingUrl: url } });
      }
      if (cl?.meetingUrl) {
        window.open(cl.meetingUrl, '_blank', 'noopener');
        try { await navigator.clipboard.writeText(cl.meetingUrl); toast('Звонок открыт. Ссылка на встречу скопирована — отправьте её ученику'); } catch { toast('Звонок открыт'); }
      }
    } catch (e) { toast(e.message); }
  }
  const elapsed = () => { const t = live.g.state.timer ?? {}; return (t.elapsed ?? 0) + (t.running && t.since ? Math.round((Date.now() - t.since) / 1000) : 0); };
  const updateTimer = () => { const el = view.querySelector('#dg-timer'); if (el && live) el.textContent = fmtSec(elapsed()); };

  function renderSide() {
    const g = live.g; const el = view.querySelector('#dg-side'); if (!el) return;
    let block = '';
    const rows = g.template.slides.map((s, i) => {
      const r = g.scores[s.id];
      const head = s.block !== block ? `<div class="dg-block">${esc(s.block)}</div>` : '';
      block = s.block;
      const answered = r ? Object.values(r.auto).some((a) => a.answered) : false;
      return `${head}<button class="dg-s ${i === live.cur ? 'on' : ''}" data-i="${i}">
        <span class="n">${s.n}</span><span class="t">${esc(s.title)}</span>
        <span class="sc">${r ? `${r.score}/${r.max}` : ''}${r?.status ? ` · ${r.status}` : ''}</span>${(g.state.slide ?? 0) === i ? '<i class="dot" title="Ученик здесь"></i>' : answered ? '<i class="dot ok"></i>' : ''}</button>`;
    }).join('');
    const sum = g.summary;
    el.innerHTML = `${rows}<div class="dg-sum"><b>${sum.earned} из ${sum.max}</b><div class="small">Дополнительно: ${sum.extraEarned} из ${sum.extraMax}${sum.skippedMax ? ` · не изучалось: ${sum.skippedMax}` : ''}</div></div>`;
    el.querySelectorAll('[data-i]').forEach((b) => { b.onclick = () => select(Number(b.dataset.i)); });
  }

  function select(i) {
    live.cur = i;
    if (!finished()) patch({ teacherSlide: i });
    renderSide(); renderMain();
  }

  /* --- Ответы ученика + ключ --- */
  const optText = (p, v) => p.options?.find((o) => o.id === v)?.text ?? v;
  const mark = (ok) => (ok ? '<span class="dg-ok">✓</span>' : '<span class="dg-bad">✗</span>');

  function partView(s, p, g) {
    const a = g.state.answers[`${s.id}.${p.id}`];
    const sc = g.scores[s.id]?.auto[p.id];
    const key = p.key;
    let body = '';
    if (a == null || a === '') body = '<span class="muted">ответа ещё нет</span>';
    else if (p.type === 'single') body = `${mark(a === key)} ${esc(optText(p, a))}${a === key ? '' : ` <span class="small">· верно: ${esc(optText(p, key))}</span>`}`;
    else if (p.type === 'multi') body = p.options.map((o) => { const on = a.includes(o.id); const right = key.includes(o.id); return `<div>${on ? mark(right) : right ? '<span class="dg-miss">○</span>' : '<span class="dg-dim">·</span>'} ${esc(o.text)}</div>`; }).join('');
    else if (p.type === 'sort') body = p.items.map((i) => { const got = a[i.id]; const want = key[i.id]; const nm = (id) => p.baskets.find((b) => b.id === id)?.text ?? '—'; return `<div>${got ? mark(got === want) : '<span class="dg-dim">·</span>'} ${esc(i.text)} → ${esc(nm(got))}${got && got !== want ? ` <span class="small">· верно: ${esc(nm(want))}</span>` : ''}</div>`; }).join('');
    else if (p.type === 'select') body = p.rows.map((r) => { const got = a[r.id]; const ot = (id) => r.options.find((o) => o.id === id)?.text ?? '—'; return `<div>${got ? mark(got === r.key) : '<span class="dg-dim">·</span>'} ${esc(r.label)} → ${esc(got ? ot(got) : '—')}${got && got !== r.key ? ` <span class="small">· верно: ${esc(ot(r.key))}</span>` : ''}</div>`; }).join('');
    else if (p.type === 'order') { const txt = Object.fromEntries(p.items.map((i) => [i.id, i.text])); body = `<ol style="margin:0;padding-left:20px">${a.map((v, i) => `<li>${mark(v === key[i])} ${esc(txt[v])}</li>`).join('')}</ol>`; }
    else if (p.type === 'roles') { const w = Object.fromEntries(p.words.map((x) => [x.id, x.text])); const nm = { subject: 'подлежащее', predicate: 'сказуемое' }; body = Object.entries(a).map(([k, v]) => `<div>${mark(key[k] === v)} ${esc(w[k])} — ${nm[v]}</div>`).join('') || '—'; }
    else if (p.type === 'text') { const nz = (v) => String(v ?? '').toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9\s-]/g, '').replace(/\s+/g, ' ').trim(); body = p.rows.map((r) => { const got = a[r.id]; const ok = got && [].concat(r.key).some((k) => nz(k) === nz(got)); return `<div>${got ? mark(ok) : '<span class="dg-dim">·</span>'} ${esc(r.label)} → ${esc(got || '—')}${got && !ok ? ` <span class="small">· верно: ${esc([].concat(r.key)[0])}</span>` : ''}</div>`; }).join(''); }
    else if (p.type === 'commas') { const put = new Set(a); const line = (arr) => p.words.map((w, i) => esc(w) + (arr.has(i) ? ',' : '')).join(' ') + '.'; const ok = JSON.stringify([...put].sort((x, y) => x - y)) === JSON.stringify([...p.key].sort((x, y) => x - y)); body = `<div>${mark(ok)} ${line(put)}</div>${ok ? '' : `<div class="small">Верно: ${line(new Set(p.key))}</div>`}`; }
    else if (p.type === 'counts') body = p.rows.map((r) => `<div>${a[r.id] == null ? '<span class="dg-dim">·</span>' : mark(Number(a[r.id]) === r.key)} ${esc(r.label)}: ${a[r.id] ?? '—'} <span class="small">· верно: ${r.key}</span></div>`).join('');
    return `<div class="dg-part"><div class="dg-ph"><b>${esc(p.prompt)}</b><span class="dg-pts">${sc?.score ?? 0} / ${p.max}</span></div>${body}</div>`;
  }

  function renderMain() {
    const g = live.g; const s = g.template.slides[live.cur]; const el = view.querySelector('#dg-main'); if (!el) return;
    const r = g.scores[s.id]; const ev = g.state.eval?.[s.id] ?? {};
    const lock = finished() ? 'disabled' : '';
    let h = `<div class="card"><div class="small">${esc(s.block)}${s.extra ? ' · по выбору' : ''}</div><h3 style="font-size:20px;margin:4px 0 8px">${s.n}. ${esc(s.title)}</h3>`;
    if (s.task) h += `<p style="margin:0 0 10px">${esc(s.task)}</p>`;
    if (s.skill) h += `<p class="small" style="margin:0 0 6px">Навык: ${esc(s.skill)}</p>`;
    if (s.teacherNote) h += `<div class="dg-note"><b>Для вас:</b> ${esc(s.teacherNote)}</div>`;
    if (s.rubric) h += `<div class="dg-note">${esc(s.rubric)}</div>`;
    if (s.retellingNote) h += `<div class="dg-note dg-warn"><b>Внимание:</b> ${esc(s.retellingNote)}</div>`;
    if (s.dictation) h += `<details open><summary><b>Текст диктанта — читайте ученику, ему не показывается</b></summary><p style="font-size:17px">${esc(s.dictation)}</p></details>`;
    if (s.scanSlot) h += `<div class="toolbar" style="margin:8px 0"><label class="btn sm">${g.state.scans?.[s.id] ? 'Заменить скан страницы' : 'Загрузить скан страницы'}<input type="file" id="dg-scan" accept="image/*" hidden ${finished() ? 'disabled' : ''}></label>${g.state.scans?.[s.id] ? '<button class="btn sm danger" id="dg-scan-del">Убрать скан</button>' : ''}</div><div id="dg-scanprev"></div>`;
    if (s.kind === 'read') h += `<details><summary>Текст рассказа</summary>${s.story.map((t) => `<p>${esc(t)}</p>`).join('')}</details>`;
    if (s.kind === 'retell' || s.kind === 'writing') h += `<div id="dg-photo" class="dg-photo"></div><p class="small">${g.state.answers[`${s.id}.notebook`] ? 'Ученик отметил: написал(а) в тетради.' : 'Отметки «написал в тетради» пока нет.'}</p>`;
    h += '</div>';
    for (const p of s.parts ?? []) h += `<div class="card mt">${partView(s, p, g)}</div>`;
    if (s.oral?.length) {
      h += `<div class="card mt"><h3>Устные ответы и критерии</h3>${s.oral.map((o) => {
        const cur = ev.oral?.[o.id];
        return `<div class="dg-oral"><div><b>${esc(o.q)}</b>${o.expected ? `<div class="small">Ожидается: ${esc(o.expected)}</div>` : ''}</div><div class="dg-sc">${Array.from({ length: o.max + 1 }, (_, v) => `<button class="btn sm ${cur === v ? 'primary' : ''}" data-oral="${o.id}" data-v="${v}" ${lock}>${v}</button>`).join('')}</div></div>`;
      }).join('')}</div>`;
    }
    if (r) {
      h += `<div class="card mt"><h3>Оценка слайда: ${r.score} из ${r.max}${r.overridden ? ' (вручную)' : ''}</h3>
        <div class="small" style="margin-bottom:6px">Самостоятельность</div>
        <div class="toolbar" style="margin:0 0 12px">${Object.entries(STATUS).map(([k, v]) => `<button class="btn sm ${ev.status === k ? 'primary' : ''}" data-st="${k}" title="${v}" ${lock}>${k} · ${v}</button>`).join('')}</div>
        <div class="small" style="margin-bottom:6px">Тип ошибки (если была)</div>
        <div class="toolbar" style="margin:0 0 12px">${live.errorTypes.map((t) => `<button class="btn sm ${ev.errors?.includes(t) ? 'primary' : ''}" data-er="${esc(t)}" ${lock}>${esc(t)}</button>`).join('')}</div>
        <div class="toolbar" style="margin:0;align-items:flex-start">
          <textarea id="dg-note" rows="2" placeholder="Что наблюдали: как рассуждал, где сомневался" style="flex:1;min-width:220px" ${lock}>${esc(ev.note ?? '')}</textarea>
          <label class="small">Балл вручную<br><input id="dg-ov" type="number" min="0" max="${r.max}" value="${ev.override ?? ''}" style="width:90px" ${lock}></label>
        </div></div>`;
    }
    if (s.kind === 'read' || live.cur === 0) h += `<div class="card mt"><h3>Заметки о чтении и общие</h3><textarea id="dg-gen" rows="3" style="width:100%" placeholder="Темп, замены, самоисправления; общее впечатление" ${lock}>${esc(g.state.notes?.general ?? '')}</textarea></div>`;
    h += `<div class="toolbar mt"><button class="btn" id="dg-prev" ${live.cur === 0 ? 'disabled' : ''}>← Назад</button><button class="btn primary" id="dg-next" ${live.cur === g.template.slides.length - 1 ? 'disabled' : ''}>Дальше →</button></div>`;
    el.innerHTML = h;

    el.querySelector('#dg-prev').onclick = () => select(live.cur - 1);
    el.querySelector('#dg-next').onclick = () => select(live.cur + 1);
    el.querySelectorAll('[data-oral]').forEach((b) => { b.onclick = async () => { if (await patch({ eval: { [s.id]: { oral: { [b.dataset.oral]: Number(b.dataset.v) } } } })) { renderSide(); renderMain(); } }; });
    el.querySelectorAll('[data-st]').forEach((b) => { b.onclick = async () => { if (await patch({ eval: { [s.id]: { status: ev.status === b.dataset.st ? null : b.dataset.st } } })) { renderSide(); renderMain(); } }; });
    el.querySelectorAll('[data-er]').forEach((b) => {
      b.onclick = async () => {
        const set = new Set(ev.errors ?? []); set.has(b.dataset.er) ? set.delete(b.dataset.er) : set.add(b.dataset.er);
        if (await patch({ eval: { [s.id]: { errors: [...set] } } })) renderMain();
      };
    });
    el.querySelector('#dg-note')?.addEventListener('change', (e) => patch({ eval: { [s.id]: { note: e.target.value } } }));
    el.querySelector('#dg-ov')?.addEventListener('change', async (e) => { if (await patch({ eval: { [s.id]: { override: e.target.value === '' ? null : Number(e.target.value) } } })) { renderSide(); renderMain(); } });
    el.querySelector('#dg-gen')?.addEventListener('change', (e) => patch({ notes: { general: e.target.value } }));
    const sc = el.querySelector('#dg-scan');
    if (sc) sc.onchange = async () => {
      const f = sc.files?.[0]; if (!f) return;
      try {
        const bmp = await createImageBitmap(f); const k = Math.min(1, 1400 / Math.max(bmp.width, bmp.height));
        const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
        c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
        let q = 0.8; let out = c.toDataURL('image/jpeg', q); while (out.length > 1_700_000 && q > 0.3) { q -= 0.1; out = c.toDataURL('image/jpeg', q); }
        if (await patch({ scan: { slideId: s.id, data: out } })) { toast('Скан загружен: ученик увидит его вместо пересказа'); renderMain(); }
      } catch (e) { toast('Не удалось прочитать изображение'); }
    };
    el.querySelector('#dg-scan-del')?.addEventListener('click', async () => { if (await patch({ scan: { slideId: s.id, data: null } })) renderMain(); });
    const sp = el.querySelector('#dg-scanprev');
    if (sp && g.state.scans?.[s.id]) api(`/api/diag/sessions/${live.id}/scan/${s.id}`).then((d) => { sp.innerHTML = `<img src="${d.data}" alt="Скан" style="max-width:100%;border-radius:12px" />`; }).catch(() => {});
    const ph = el.querySelector('#dg-photo');
    if (ph && g.state.answers[`${s.id}.photo`]) api(`/api/diag/sessions/${live.id}/photo/${s.id}`).then((d) => { ph.innerHTML = `<img src="${d.data}" alt="Фото изложения" style="max-width:100%;border-radius:12px" />`; }).catch(() => {});
  }

  /* ---------- Завершение и отчёт ---------- */

  async function finish() {
    try {
      const g = await api(`/api/diag/sessions/${live.id}/finish`, { method: 'POST', body: {} });
      live.g = g; toast('Диагностика сохранена. Проверьте результаты перед созданием маршрута.'); renderReport();
    } catch (e) { toast(e.message); }
  }

  function renderReport() {
    const g = live.g; const sum = g.summary;
    stop();
    view.innerHTML = `
      <div class="page-head"><div><button class="btn sm ghost" id="dg-back">← К списку</button><h2 style="margin-top:8px">Результат: ${esc(g.student.name)}</h2><p class="small">${esc(g.template.title)}. Ученик не видит этот отчёт. Это наблюдения, а не оценка личности: проверьте их и дополните.</p></div>
        <div><a class="btn sm" href="/api/diag/sessions/${g.session.id}/protocol.csv">Протокол (CSV)</a></div></div>
      <div class="card"><h3>Итог: ${sum.earned} из ${sum.max}</h3><p class="small">Дополнительный блок: ${sum.extraEarned} из ${sum.extraMax}. Темы со статусом «И» в итог не входят.</p></div>
      ${sum.byArea?.length ? `<div class="card mt"><h3>По направлениям</h3>${sum.byArea.map((a) => `<div class="dg-skill"><div><b>${esc(a.area)}</b><div class="small">${a.score} из ${a.max}</div></div><div class="dg-bar"><i style="width:${a.max ? Math.round((a.score / a.max) * 100) : 0}%"></i></div><span class="small">${a.max ? Math.round((a.score / a.max) * 100) : 0}%</span></div>`).join('')}</div>` : ''}
      <div class="card mt"><h3>Карта навыков</h3><p class="small">Один диагностический блок — предварительный сигнал. Статус освоения рассчитывается только при наличии не менее двух выполненных блоков по одному навыку.</p>${sum.bySkill.filter((x) => x.skill && x.max).sort((a, b) => a.percent - b.percent).map((x) => {
        const [lv, kind] = LEVEL[x.level];
        return `<div class="dg-skill"><div><b>${esc(x.skill)}</b><div class="small">${x.score} из ${x.max} · диагностических блоков: ${x.touchedSlides}/${x.evidenceCount}${x.statuses.length ? ` · статусы: ${x.statuses.join(' ')}` : ''}</div></div><div class="dg-bar"><i style="width:${x.percent}%"></i></div>${pill(lv, kind)}</div>`;
      }).join('')}</div>
      <div class="card mt"><h3>Что дальше</h3>${g.session.routeId
        ? '<p>Предварительный маршрут создан после вашего подтверждения. Проверьте каждый шаг в карточке ученика до начала работы.</p>'
        : '<p>Маршрут не создаётся автоматически. Сначала проверьте карту навыков и наблюдения; затем отдельно подтвердите создание предварительных шагов.</p><button class="btn sm primary" id="dg-build-route">Проверить результаты и создать предварительный маршрут</button>'}
        <p class="small">Один диагностический блок — только сигнал для дополнительной проверки. Повторную диагностику разумно запланировать после обучения и новых свидетельств, а не по фиксированному календарю.</p></div>`;
    view.querySelector('#dg-back').onclick = renderDiagnostic;
    view.querySelector('#dg-build-route')?.addEventListener('click', async (event) => {
      const button = event.currentTarget;
      button.disabled = true;
      try {
        const updated = await api(`/api/diag/sessions/${g.session.id}/route`, { method: 'POST', body: {} });
        live.g = updated;
        toast(updated.session.routeId ? 'Предварительный маршрут создан. Проверьте его в карточке ученика.' : 'Нет заполненных сигналов, по которым можно предложить маршрут.');
        renderReport();
      } catch (error) {
        button.disabled = false;
        toast(error.message);
      }
    });
  }

  return { renderDiagnostic, stop };
}
