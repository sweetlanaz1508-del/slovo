// «Учитель: фразы и вопросы». Владелец сама решает, что и как говорит учитель. Раздел внутри «Администрирования».
import { createVoice } from '/voice.js';

export function createTeacherScriptsView(ctx) {
  const { api, esc, view, toast } = ctx;
  const KEYS = [['right', 'Когда ответ верный'], ['wrong', 'Когда ответ неверный'], ['ask', 'Вопросы, чтобы думал сам'], ['tired', 'Когда ребёнок устал'], ['end', 'В конце урока']];
  let tab = 'q'; let who = ''; let engine = null; let engineFor = '';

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
        <div class="toolbar"><button class="btn" data-say type="button">▶ Послушать вопросы</button><button class="btn primary" data-save>Сохранить</button><button class="btn" data-sug>Предложить варианты</button>${f.edited || f.custom ? `<button class="btn" data-reset>${f.custom ? 'Удалить' : 'Вернуть исходный'}</button>` : ''}</div>
        <div class="ad-note" data-out></div></section>`).join('');
    const per = d.personas.map((p) => `<section class="card ad-c ad-wide" data-p="${esc(p.id)}">
        <h2>${esc(p.name)} ${p.edited ? '<small>(изменено)</small>' : ''}</h2>
        <label class="ad-note">Приветствие</label><textarea class="input" rows="2" data-hello>${esc(p.hello)}</textarea>
        ${KEYS.map(([k, t]) => `<label class="ad-note">${t} (каждая фраза с новой строки)</label><textarea class="input" rows="3" data-l="${k}">${esc((p.lines[k] || []).join('\n'))}</textarea>`).join('')}
        <div class="toolbar"><button class="btn" data-psay type="button">▶ Послушать</button><button class="btn primary" data-psave>Сохранить</button>${p.edited ? '<button class="btn" data-preset>Вернуть исходные</button>' : ''}</div>
        <div class="ad-note" data-out></div></section>`).join('');
    view.innerHTML = `<div class="page-head"><div><h1 class="page-title">Учитель: фразы и вопросы</h1><p class="page-sub">Что учитель говорит ребёнку. Ответов он не называет: каждый текст проверяется перед сохранением.</p></div>
        <div class="toolbar" style="margin:0"><button class="btn ${tab === 'q' ? 'primary' : ''}" id="ts-q">Вопросы по темам</button><button class="btn ${tab === 'p' ? 'primary' : ''}" id="ts-p">Фразы учителей</button><button class="btn ${tab === 'u' ? 'primary' : ''}" id="ts-u">Непонятое</button><button class="btn" id="ts-back">← Администрирование</button></div></div>
      <div class="toolbar"><label class="ad-note" for="ts-who">Кто озвучивает:</label><select class="input" id="ts-who" style="max-width:260px">${d.personas.map((p) => `<option value="${esc(p.id)}" ${p.id === (who || d.personas[0].id) ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select><span class="ad-note">Голос зависит от вашего браузера и устройства.</span></div>
      ${d.llm ? '' : '<p class="ad-note">Нейросеть пока не подключена: «Предложить варианты» только перефразирует начало. Когда подключим, станет предлагать новые вопросы.</p>'}
      ${tab === 'u' ? '<div id="ts-unk"></div>' : tab === 'q' ? `${fam}      <section class="card ad-c ad-wide"><h2>Добавить свою группу вопросов</h2>
        <input class="input" id="nf-name" placeholder="Название, например: Чередование гласных"><input class="input" id="nf-match" placeholder="Слова для подбора заданий через |, например: чередован|зар|зор">
        <textarea class="input" rows="2" id="nf-q0" placeholder="Первый вопрос"></textarea><textarea class="input" rows="2" id="nf-q1" placeholder="Второй вопрос"></textarea><textarea class="input" rows="2" id="nf-rs" placeholder="Скажи своими словами…"></textarea>
        <div class="toolbar"><button class="btn primary" id="nf-add">Добавить</button></div><div class="ad-note" id="nf-out"></div></section>` : per}`;
    view.querySelector('#ts-back').onclick = () => ctx.navigate('admin');
    view.querySelector('#ts-q').onclick = () => { tab = 'q'; render(); };
    view.querySelector('#ts-p').onclick = () => { tab = 'p'; render(); };
    view.querySelector('#ts-u').onclick = () => { tab = 'u'; render(); };
    if (tab === 'u') { renderUnknown(view.querySelector('#ts-unk')); return; }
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
    const speak = (text) => {
      const id = view.querySelector('#ts-who').value; who = id;
      if (!engine || engineFor !== id) { engine = createVoice((d.personas.find((p) => p.id === id) || {}).voice || {}); engineFor = id; }
      if (!engine.supported) { toast('Этот браузер не умеет читать вслух'); return; }
      engine.speak(text);
    };
    view.querySelector('#ts-who').onchange = () => { who = view.querySelector('#ts-who').value; if (engine) engine.stop(); };
    view.querySelectorAll('[data-say]').forEach((b) => { b.onclick = () => { const c = b.closest('section'); speak(['q0', 'q1', 'restate'].map((k) => val(c, k)).join(' ')); }; });
    view.querySelectorAll('[data-psay]').forEach((b) => { b.onclick = () => { const c = b.closest('section'); speak([c.querySelector('[data-hello]').value, ...[...c.querySelectorAll('[data-l]')].flatMap((t) => t.value.split('\n').slice(0, 2))].filter(Boolean).join(' ')); }; });
    const add = view.querySelector('#nf-add');
    if (add) add.onclick = wrap(async (card, out) => {
      const v = (id) => view.querySelector(id).value;
      await api('/api/admin/teacher-scripts/families', { method: 'POST', body: { name: v('#nf-name'), match: v('#nf-match'), q0: v('#nf-q0'), q1: v('#nf-q1'), restate: v('#nf-rs') } });
      toast('Добавлено'); render();
    });
  }
  async function renderUnknown(box) {
    let d; try { d = await api('/api/admin/teacher-unknown'); } catch (e) { box.innerHTML = `<p class="ad-note">Не удалось загрузить: ${esc(e.message || '')}</p>`; return; }
    const un = d.items.map((x, i) => `<section class="card ad-c ad-wide" data-i="${i}" data-ph="${esc(x.phrase)}"><h2>«${esc(x.phrase)}» <small>×${x.count}, ${esc(x.last)}</small></h2>
      <textarea class="input" rows="2" data-r placeholder="Что ответит учитель? Без ответа на задание, 1–2 предложения"></textarea>
      <div class="toolbar"><button class="btn primary" data-teach>Научить</button><button class="btn" data-skip>Убрать</button></div><div class="ad-note" data-o></div></section>`).join('');
    const tg = d.taught.map((x) => `<section class="card ad-c ad-wide" data-ph="${esc(x.phrase)}"><h2>«${esc(x.phrase)}»</h2><p>${esc(x.reply)}</p><div class="toolbar"><button class="btn" data-forget>Забыть</button></div></section>`).join('');
    box.innerHTML = `<p class="ad-note">Фразы детей, на которые учитель не нашёл реакцию. Имён и контактов здесь нет: они вырезаются, остаются первые 60 знаков. Научи учителя ответу, и он будет отвечать так на эту фразу и похожие (с опечатками).</p>${un || '<p class="ad-note">Пока ничего непонятого нет.</p>'}${tg ? '<h2>Уже выучено</h2>' + tg : ''}`;
    const act = (sel, fn) => box.querySelectorAll(sel).forEach((b) => { b.onclick = async () => { const c = b.closest('section'); const o = c.querySelector('[data-o]'); try { await fn(c); renderUnknown(box); } catch (e) { if (o) { o.textContent = e.message || 'Не получилось'; o.style.color = '#b3261e'; } } }; });
    act('[data-teach]', (c) => api('/api/admin/teacher-unknown/teach', { method: 'POST', body: { phrase: c.dataset.ph, reply: c.querySelector('[data-r]').value } }));
    act('[data-skip]', (c) => api('/api/admin/teacher-unknown/dismiss', { method: 'POST', body: { phrase: c.dataset.ph } }));
    act('[data-forget]', (c) => api('/api/admin/teacher-unknown/forget', { method: 'POST', body: { phrase: c.dataset.ph } }));
  }
  return { render };
}
