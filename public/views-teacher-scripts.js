// «Учитель: фразы и вопросы». Владелец сама решает, что и как говорит учитель. Раздел внутри «Администрирования».
export function createTeacherScriptsView(ctx) {
  const { api, esc, view, toast } = ctx;
  const KEYS = [['right', 'Когда ответ верный'], ['wrong', 'Когда ответ неверный'], ['ask', 'Вопросы, чтобы думал сам'], ['tired', 'Когда ребёнок устал'], ['end', 'В конце урока']];
  let tab = 'q';

  async function render() {
    view.innerHTML = '<div class="page-head"><div><h1 class="page-title">Учитель: фразы и вопросы</h1><p class="page-sub">Загружаю…</p></div></div>';
    let d;
    try { d = await api('/api/admin/teacher-scripts'); } catch (e) { view.innerHTML = `<div class="page-head"><div><h1 class="page-title">Учитель: фразы и вопросы</h1><p class="page-sub">Не удалось загрузить: ${esc(e.message || '')}</p></div></div>`; return; }
    const fam = d.families.map((f) => `<section class="card ad-c ad-wide" data-f="${esc(f.id)}">
        <h2>${esc(f.name)} ${f.custom ? '<small>(моя)</small>' : f.edited ? '<small>(изменено)</small>' : ''}</h2>
        <label class="ad-note">Первый вопрос после ошибки</label><textarea class="input" rows="2" data-k="q0">${esc(f.q0)}</textarea>
        <label class="ad-note">Второй вопрос (если снова ошибся)</label><textarea class="input" rows="2" data-k="q1">${esc(f.q1)}</textarea>
        <label class="ad-note">После ответа: «скажи своими словами»</label><textarea class="input" rows="2" data-k="restate">${esc(f.restate)}</textarea>
        <label class="ad-note">К каким заданиям подходит (слова через |, по названию, инструкции и теме)</label><input class="input" data-k="match" value="${esc(f.match)}" ${f.custom ? '' : 'disabled'}>
        <div class="toolbar"><button class="btn primary" data-save>Сохранить</button><button class="btn" data-sug>Предложить варианты</button>${f.edited || f.custom ? `<button class="btn" data-reset>${f.custom ? 'Удалить' : 'Вернуть исходный'}</button>` : ''}</div>
        <div class="ad-note" data-out></div></section>`).join('');
    const per = d.personas.map((p) => `<section class="card ad-c ad-wide" data-p="${esc(p.id)}">
        <h2>${esc(p.name)} ${p.edited ? '<small>(изменено)</small>' : ''}</h2>
        <label class="ad-note">Приветствие</label><textarea class="input" rows="2" data-hello>${esc(p.hello)}</textarea>
        ${KEYS.map(([k, t]) => `<label class="ad-note">${t} (каждая фраза с новой строки)</label><textarea class="input" rows="3" data-l="${k}">${esc((p.lines[k] || []).join('\n'))}</textarea>`).join('')}
        <div class="toolbar"><button class="btn primary" data-psave>Сохранить</button>${p.edited ? '<button class="btn" data-preset>Вернуть исходные</button>' : ''}</div>
        <div class="ad-note" data-out></div></section>`).join('');
    view.innerHTML = `<div class="page-head"><div><h1 class="page-title">Учитель: фразы и вопросы</h1><p class="page-sub">Что учитель говорит ребёнку. Ответов он не называет: каждый текст проверяется перед сохранением.</p></div>
        <div class="toolbar" style="margin:0"><button class="btn ${tab === 'q' ? 'primary' : ''}" id="ts-q">Вопросы по темам</button><button class="btn ${tab === 'p' ? 'primary' : ''}" id="ts-p">Фразы учителей</button><button class="btn" id="ts-back">← Администрирование</button></div></div>
      ${d.llm ? '' : '<p class="ad-note">Нейросеть пока не подключена: «Предложить варианты» только перефразирует начало. Когда подключим, станет предлагать новые вопросы.</p>'}
      ${tab === 'q' ? `${fam}      <section class="card ad-c ad-wide"><h2>Добавить свою группу вопросов</h2>
        <input class="input" id="nf-name" placeholder="Название, например: Чередование гласных"><input class="input" id="nf-match" placeholder="Слова для подбора заданий через |, например: чередован|зар|зор">
        <textarea class="input" rows="2" id="nf-q0" placeholder="Первый вопрос"></textarea><textarea class="input" rows="2" id="nf-q1" placeholder="Второй вопрос"></textarea><textarea class="input" rows="2" id="nf-rs" placeholder="Скажи своими словами…"></textarea>
        <div class="toolbar"><button class="btn primary" id="nf-add">Добавить</button></div><div class="ad-note" id="nf-out"></div></section>` : per}`;
    view.querySelector('#ts-back').onclick = () => ctx.navigate('admin');
    view.querySelector('#ts-q').onclick = () => { tab = 'q'; render(); };
    view.querySelector('#ts-p').onclick = () => { tab = 'p'; render(); };
    const say = (el, t, bad) => { el.textContent = t; el.style.color = bad ? '#b3261e' : ''; };
    const wrap = (fn) => async (ev) => { const b = ev.currentTarget; const card = b.closest('section'); const out = card.querySelector('[data-out]') || view.querySelector('#nf-out'); try { await fn(card, out); } catch (e) { say(out, e.message || 'Не получилось', true); } };
    const val = (card, k) => card.querySelector(`[data-k="${k}"]`).value;
    view.querySelectorAll('[data-save]').forEach((b) => { b.onclick = wrap(async (card) => { await api(`/api/admin/teacher-scripts/families/${card.dataset.f}`, { method: 'PUT', body: { q0: val(card, 'q0'), q1: val(card, 'q1'), restate: val(card, 'restate'), match: val(card, 'match') } }); toast('Сохранено'); render(); }); });
    view.querySelectorAll('[data-reset]').forEach((b) => { b.onclick = wrap(async (card) => { await api(`/api/admin/teacher-scripts/families/${card.dataset.f}`, { method: 'DELETE' }); toast('Готово'); render(); }); });
    view.querySelectorAll('[data-sug]').forEach((b) => { b.onclick = wrap(async (card, out) => {
      say(out, 'Думаю…');
      const r = await api('/api/admin/teacher-scripts/suggest', { method: 'POST', body: { text: val(card, 'q0'), topic: card.querySelector('h2').textContent } });
      out.innerHTML = `<b>Варианты (${esc(r.source)}). Нажми, чтобы подставить:</b><br>` + (r.variants.length ? r.variants.map((v) => `<button class="btn" style="margin:4px 4px 0 0;text-align:left" data-v>${esc(v)}</button>`).join('') : 'Подходящих вариантов нет.');
      out.querySelectorAll('[data-v]').forEach((vb) => { vb.onclick = () => { card.querySelector('[data-k="q0"]').value = vb.textContent; }; });
    }); });
    view.querySelectorAll('[data-psave]').forEach((b) => { b.onclick = wrap(async (card) => {
      const lines = {}; card.querySelectorAll('[data-l]').forEach((t) => { lines[t.dataset.l] = t.value.split('\n').map((x) => x.trim()).filter(Boolean); });
      await api(`/api/admin/teacher-scripts/personas/${card.dataset.p}`, { method: 'PUT', body: { hello: card.querySelector('[data-hello]').value, lines } }); toast('Сохранено'); render();
    }); });
    view.querySelectorAll('[data-preset]').forEach((b) => { b.onclick = wrap(async (card) => { await api(`/api/admin/teacher-scripts/personas/${card.dataset.p}`, { method: 'DELETE' }); toast('Готово'); render(); }); });
    const add = view.querySelector('#nf-add');
    if (add) add.onclick = wrap(async (card, out) => {
      const v = (id) => view.querySelector(id).value;
      await api('/api/admin/teacher-scripts/families', { method: 'POST', body: { name: v('#nf-name'), match: v('#nf-match'), q0: v('#nf-q0'), q1: v('#nf-q1'), restate: v('#nf-rs') } });
      toast('Добавлено'); render();
    });
  }
  return { render };
}
