// Класс SLOVO: урок ведёт персонаж. Движок заданий тот же, что у репетитора (сессия), меняется подача.
import { createFox } from '/actor-fox.js';
import { createVoice, listenOnce } from '/voice.js';
const SVG = {
  owl: `<svg viewBox="0 0 200 230" role="img" aria-label="Сова-учитель"><ellipse cx="100" cy="135" rx="62" ry="78" fill="#8b6b4a"/><ellipse cx="100" cy="155" rx="42" ry="56" fill="#e8d9b8"/><path d="M60 70 L52 40 L84 58Z M140 70 L148 40 L116 58Z" fill="#6f5238"/><circle cx="100" cy="85" r="46" fill="#8b6b4a"/><circle cx="78" cy="82" r="21" fill="#fff"/><circle cx="122" cy="82" r="21" fill="#fff"/><g class="eye"><circle cx="80" cy="84" r="9" fill="#222"/><circle cx="120" cy="84" r="9" fill="#222"/></g><g fill="none" stroke="#2a2a28" stroke-width="3"><circle cx="78" cy="82" r="24"/><circle cx="122" cy="82" r="24"/><path d="M102 82h-4"/></g><path class="mouth" d="M100 96 L89 112 L111 112Z" fill="#e89a2e"/><path d="M40 130 Q22 170 48 196 Q58 160 56 132Z M160 130 Q178 170 152 196 Q142 160 144 132Z" fill="#6f5238"/><path d="M82 205 h12 M106 205 h12" stroke="#e89a2e" stroke-width="6" stroke-linecap="round"/></svg>`,
  fox: `<svg viewBox="0 0 200 230" role="img" aria-label="Лис-учитель"><path d="M150 190 Q205 170 190 120 Q175 150 140 160Z" fill="#e8742a"/><path d="M186 124 Q196 146 178 160 Q190 144 186 124Z" fill="#fff"/><ellipse cx="100" cy="165" rx="48" ry="58" fill="#e8742a"/><ellipse cx="100" cy="178" rx="28" ry="40" fill="#fbead5"/><path d="M52 78 L42 26 L92 58Z M148 78 L158 26 L108 58Z" fill="#d6601c"/><path d="M56 70 L52 42 L80 60Z M144 70 L148 42 L120 60Z" fill="#2a1a12"/><path d="M48 92 Q100 40 152 92 Q160 130 100 148 Q40 130 48 92Z" fill="#e8742a"/><path d="M52 100 Q70 140 100 148 Q130 140 148 100 Q124 118 100 116 Q76 118 52 100Z" fill="#fff"/><g class="eye"><circle cx="78" cy="94" r="7" fill="#222"/><circle cx="122" cy="94" r="7" fill="#222"/></g><g fill="none" stroke="#2a2a28" stroke-width="3"><circle cx="78" cy="94" r="14"/><circle cx="122" cy="94" r="14"/><path d="M92 94h16"/></g><ellipse cx="100" cy="116" rx="8" ry="6" fill="#2a1a12"/><path class="mouth" d="M92 126 Q100 138 108 126 Q100 130 92 126Z" fill="#7a2a1a"/></svg>`,
  cat: `<svg viewBox="0 0 200 230" role="img" aria-label="Кот-учитель"><path d="M148 196 Q196 190 188 140 Q176 168 146 170Z" fill="#7d8794"/><ellipse cx="100" cy="165" rx="48" ry="58" fill="#8e99a8"/><ellipse cx="100" cy="178" rx="28" ry="40" fill="#e9edf2"/><path d="M52 86 L50 28 L96 60Z M148 86 L150 28 L104 60Z" fill="#7d8794"/><path d="M58 76 L58 46 L82 62Z M142 76 L142 46 L118 62Z" fill="#f2b6c0"/><ellipse cx="100" cy="98" rx="52" ry="46" fill="#8e99a8"/><g class="eye"><ellipse cx="78" cy="96" rx="8" ry="10" fill="#222"/><ellipse cx="122" cy="96" rx="8" ry="10" fill="#222"/><circle cx="81" cy="92" r="3" fill="#fff"/><circle cx="125" cy="92" r="3" fill="#fff"/></g><g fill="none" stroke="#2a2a28" stroke-width="3"><circle cx="78" cy="96" r="16"/><circle cx="122" cy="96" r="16"/><path d="M94 96h12"/></g><path d="M96 114 L104 114 L100 120Z" fill="#e68a9a"/><path class="mouth" d="M92 124 Q100 134 108 124 Q100 128 92 124Z" fill="#7a2a3a"/><g stroke="#e9edf2" stroke-width="2"><path d="M30 110h28M30 120l26 6M170 110h-28M170 120l-26 6"/></g></svg>`,
};
const NAMES = { owl: 'Сова', fox: 'Лис', cat: 'Кот' };
const PRAISE = ['Верно!', 'Отлично!', 'Так держать!', 'Точно!', 'Ты внимателен!', 'Молодец!'];
const MISS = ['Почти. Смотри, как правильно.', 'Ничего страшного, на ошибках учатся. Вот верный ответ.', 'Давай разберём вместе. Правильно так.'];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export function startClassroom({ api, root, character = '', fallbackName = 'Учитель SLOVO', persona = {} }) {
  const L = persona.lines || {};
  const lineOf = (key, dflt) => { const a = L[key]; return a && a.length ? pick(a) : pick(dflt); };
  const kind = 'fox';
  const charName = fallbackName;
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const blank = (t) => esc(t).replace(/_+/g, '<u></u>');
  const sentences = (t) => String(t || '').split(/(?<=[.!?])\s+/).filter(Boolean);
  const chips = (t) => String(t || '').split(/\s*;\s*|\s*,\s+/).map((x) => x.trim()).filter(Boolean).slice(0, 14);
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* нет хранилища */ } } };
  const engine = createVoice(persona.voice || {});
  let voice = engine.supported && store.get('slovo_voice') !== 'off';
  let lastSaid = '';
  const mic = listenOnce();
  let S = null; let typing = null; let curTask = null;

  root.className = 'cr';
  root.innerHTML = `<header class="cr-top"><div class="cr-who"><b id="cr-who"></b><span id="cr-topic"></span></div><div class="cr-prog"><div class="cr-pips" id="cr-pips" aria-label="Прогресс темы"></div><small id="cr-plabel"></small></div><button class="cr-btn" id="cr-voice" type="button" aria-pressed="false">Озвучка: выкл</button><button class="cr-btn" id="cr-end" type="button">Закончить урок</button></header>
  <div class="cr-scene"><aside class="cr-teacher"><div class="cr-say"><div class="cr-bubble" id="cr-bubble" aria-live="polite"></div><button class="cr-link" id="cr-repeat" type="button">Повторить</button></div><div class="cr-stage"><div id="cr-charwrap"></div></div><div class="cr-name">${esc(charName)}</div>
    <div class="cr-hand"><button class="cr-btn" id="cr-raise" type="button">Поднять руку</button><form id="cr-askf" hidden><input id="cr-ask" maxlength="400" autocomplete="off" aria-label="Вопрос учителю" placeholder="Что непонятно?"><button class="cr-btn" id="cr-mic" type="button" aria-label="Сказать голосом" hidden>🎤</button><button class="cr-btn main" type="submit">Спросить</button></form></div></aside>
  <main class="cr-board" id="cr-board"></main></div>`;
  const $ = (s) => root.querySelector(s);
  // «Актёр» — единый разъём персонажа. Сейчас это простой SVG. Когда появится анимация
  // (Rive, см. docs/CHARACTER_BRIEF.md), модуль положит свой фабрику в window.SLOVO_ACTORS[вид]
  // с методами talk(on), cheer(), oops(), wave() — остальной код урока не меняется.
  const wrap = $('#cr-charwrap');
  const external = (window.SLOVO_ACTORS && window.SLOVO_ACTORS[character]) || ((w) => createFox(w, { palette: persona.palette }));
  let actor;
  if (external) actor = external(wrap);
  else {
    wrap.innerHTML = SVG[kind].replace('<svg ', '<svg class="cr-char" id="cr-char" ');
    const el = wrap.firstElementChild;
    actor = {
      talk: (on) => el.classList.toggle('talk', on),
      cheer: () => { el.classList.remove('cheer'); void el.getBoundingClientRect(); el.classList.add('cheer'); },
      oops: () => {}, wave: () => {},
    };
  }

  // речь персонажа: печатается в облачке, рот двигается, по желанию озвучивается
  function say(text, note = '') {
    if (typing) clearInterval(typing);
    engine.stop(); actor.talk(false);
    const b = $('#cr-bubble');
    const full = String(text); lastSaid = full;
    const render = (s) => { b.innerHTML = `${note ? `<small>${esc(note)}</small>` : ''}${esc(s)}`; };
    const speaking = voice && engine.supported;
    if (speaking) engine.speak(full, { onStart: () => actor.talk(true), onEnd: () => actor.talk(false) }).then((ok) => { if (!ok) actor.talk(false); });
    if (reduce) { render(full); return; }
    let i = 0; if (!speaking) actor.talk(true);
    typing = setInterval(() => { i += 2; render(full.slice(0, i)); if (i >= full.length) { clearInterval(typing); typing = null; if (!speaking) actor.talk(false); } }, 22);
  }
  const cheer = () => actor.cheer();

  const post = (path, body) => api(`/api/student/session/${path}`, { method: 'POST', body });

  function ruleHtml(b) {
    if (!b.rules || !b.rules.length) return '<p class="cr-instr">Правила по этой теме в базе пока нет.</p>';
    return b.rules.slice(0, 3).map((r) => `<section class="cr-rule"><h3>${esc(r.title)}</h3><ul>${sentences(r.text).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>${chips(r.example).length ? `<div class="cr-chips">${chips(r.example).map((x) => `<span>${esc(x)}</span>`).join('')}</div>` : ''}${r.trick ? `<p class="cr-trick"><b>Запомни:</b> ${esc(r.trick)}</p>` : ''}</section>`).join('');
  }
  // Четыре формы показа одного и того же проверенного правила; какую показать, решает самообучение.
  function styledRule(b, style) {
    const rs = (b.rules || []).slice(0, 3);
    if (!rs.length || style === 'rule') return ruleHtml(b);
    const body = (r) => {
      if (style === 'steps') return `<ol>${sentences(r.text).map((x) => `<li>${esc(x)}</li>`).join('')}</ol>`;
      const ex = chips(r.example);
      if (style === 'example') return `${ex.length ? `<div class="cr-chips">${ex.map((x) => `<span>${esc(x)}</span>`).join('')}</div>` : ''}<p>${esc(sentences(r.text)[0] || '')}</p>`;
      return `${ex.length ? `<div class="cr-chips">${ex.map((x) => `<span>${esc(x)}</span>`).join('')}</div>` : ''}<p><b>Сравни:</b> чем эти примеры похожи и чем различаются? Что решает выбор?</p>`;
    };
    return rs.map((r) => `<section class="cr-rule"><h3>${esc(r.title)}</h3>${body(r)}${r.trick ? `<p class="cr-trick"><b>Запомни:</b> ${esc(r.trick)}</p>` : ''}</section>`).join('');
  }
  const ruleVisible = () => S.mode !== 'check' && S.cur.mastery < S.rules.hideRuleAt;

  function pips() {
    const need = S.mode === 'check' ? 2 : S.rules.doneMin;
    const box = $('#cr-pips'); box.innerHTML = '';
    for (let k = 0; k < Math.max(need, S.results.length); k += 1) { const i = document.createElement('i'); if (k < S.results.length) i.className = S.results[k] ? 'on' : 'no'; box.appendChild(i); }
    $('#cr-topic').textContent = S.cur ? S.cur.title : '';
    $('#cr-plabel').textContent = S.mode === 'check' ? 'Проверочная работа' : `Ответов: ${S.results.length} из ${need}`;
  }

  function setBoard(html) { $('#cr-board').innerHTML = html; }
  const mainBtn = (id, label) => `<div><button class="cr-btn main" id="${id}" type="button">${label}</button></div>`;

  // ---- сценарий урока ----
  async function openBlock(b) {
    S.cur = b; S.stat = { answered: 0, correct: 0 }; S.results = []; S.shown = new Set(); S.items = []; S.item = null;
    pips();
    if (S.mode === 'check') {
      if (!S.checkIntro) { S.checkIntro = true; say('Сначала короткая проверочная работа. По ней я пойму, с чего лучше начать. Ошибаться можно: так я лучше пойму, что тебе повторить.'); setBoard(`<h2>Проверочная работа</h2><p class="cr-instr">Отвечай, как получится. Подсказок не будет.</p>${mainBtn('cr-go', 'Начнём')}`); await new Promise((ok) => { $('#cr-go').onclick = ok; }); }
      return firstTask();
    }
    if (ruleVisible()) {
      say(`Тема сегодня: «${b.title}». Давай сначала посмотрим на правило. Читай не торопясь.`, 'Новая тема');
      setBoard(`<h2>${esc(b.title)}</h2>${ruleHtml(b)}${mainBtn('cr-go', 'Понятно, к заданиям')}`);
      await new Promise((ok) => { $('#cr-go').onclick = ok; });
    } else {
      say(`Тема «${b.title}» у тебя уже неплохо получается. Сразу к заданиям!`);
    }
    return firstTask();
  }

  async function loadItems() {
    const q = new URLSearchParams({ limit: S.mode === 'check' ? '2' : '10', skip: [...S.shown].join(',') });
    const d = await api(`/api/student/session/topics/${S.cur.n}/items?${q}`);
    S.items = d.items;
  }
  async function firstTask() {
    await loadItems();
    if (!S.items.length) return nextBlock();
    S.item = S.items.shift(); return paintTask();
  }

  function paintTask() {
    pips();
    const it = S.item; const auto = it.mode !== 'self';
    curTask = { topic: S.cur.title, text: it.text, instr: it.instr, rule: (S.cur.rules || []).slice(0, 2).map((r) => `${r.title}: ${r.text}`).join('\n') };
    say(it.instr, S.mode === 'check' ? 'Проверочная работа' : S.cur.title);
    setBoard(`<p class="cr-instr">${esc(it.fmtLabel || '')}${it.wasWrong ? ' · здесь мы раньше ошибались' : ''}</p><p class="cr-task">${blank(it.text)}</p>
      ${auto ? '<div class="cr-ans"><input id="cr-in" autocomplete="off" aria-label="Твой ответ"><button class="cr-btn main" id="cr-chk" type="button">Проверить</button></div>'
    : '<p class="cr-instr">Выполни задание устно или в тетради. Потом честно отметь, получилось ли.</p><div class="cr-verdict"><button class="cr-btn main" data-v="right" type="button">Верно</button><button class="cr-btn" data-v="partial" type="button">Частично</button><button class="cr-btn" data-v="wrong" type="button">Неверно</button></div>'}
      <div id="cr-res" aria-live="polite"></div><div id="cr-rulebox"></div>`);
    let tries = 0; let helped = false;
    const send = async (verdict) => {
      const answer = auto ? $('#cr-in').value : '';
      if (auto && !answer.trim()) return;
      try {
        const res = await post('check', { n: S.cur.n, ex: S.item.ex, i: S.item.i, answer, verdict, guided: auto && S.mode !== 'check', attempt: tries + 1 });
        if (res.retry) { // первая ошибка: учитель задаёт вопрос, ответ не показывает
          tries += 1; S.errKind = res.kind; helped = true; if (tries === 1) { S.stat.answered += 1; S.results.push(false); S.item.wasWrong = true; }
          say(res.question, tries === 1 ? 'Подумай' : 'Ещё подумай'); $('#cr-res').innerHTML = `<div class="cr-res bad"><b>Пока не то.</b> ${tries === 1 ? 'Подумай над вопросом и попробуй ещё раз.' : 'Последняя попытка. Потом я покажу, как проверить.'}</div>`;
          $('#cr-chk').textContent = 'Ещё раз'; const inp = $('#cr-in'); inp.focus(); inp.select(); return;
        }
        if (S.pend && S.pend.n === S.cur.n) { fetch('/api/student/learn/outcome', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ context: S.pend.context, style: S.pend.style, success: !!res.correct }) }).catch(() => {}); S.pend = null; }
        if (!res.retried) { S.stat.answered += 1; if (res.correct) S.stat.correct += 1; S.results.push(!!res.correct); }
        if (res.mastery != null) S.cur.mastery = res.mastery;
        S.shown.add(`${S.item.ex}:${S.item.i}`); pips();
        $('#cr-board').querySelectorAll('button:not(#cr-showrule), input').forEach((x) => { x.disabled = true; });
        const showKey = !(res.correct && auto) && res.key;
        const was = (S.item.wasWrong || res.retried) && res.correct;
        say(res.correct ? (was ? 'Вот! Здесь мы спотыкались, а теперь получилось. Это и есть прогресс.' : lineOf('right', PRAISE)) : (S.mode === 'check' ? 'Спасибо, это мне поможет.' : lineOf('wrong', MISS)), res.correct ? '' : 'Разбор');
        if (res.correct) cheer();
        $('#cr-res').innerHTML = `<div class="cr-res ${res.correct ? 'ok' : 'bad'}"><b>${res.correct ? 'Верно' : 'Неверно'}.</b>${showKey && S.mode !== 'check' ? ` Правильно: <span class="cr-key">${esc(res.key)}</span>` : ''}</div>${mainBtn('cr-next', 'Дальше')}`;
        if (res.restate) $('#cr-res').insertAdjacentHTML('beforeend', `<p class="cr-restate">Теперь про себя или вслух: ${esc(res.restate)}</p>`);
        if (helped && res.correct && S.mode !== 'check') { // метапознание: ребёнок называет, что помогло
          $('#cr-res').insertAdjacentHTML('beforeend', '<div class="cr-reflect"><p>Что тебе помогло?</p><div class="cr-verdict"><button class="cr-btn" data-r="q" type="button">Твой вопрос</button><button class="cr-btn" data-r="rule" type="button">Вспомнил правило</button><button class="cr-btn" data-r="check" type="button">Проверил слово</button><button class="cr-btn" data-r="guess" type="button">Угадал</button></div></div>');
          const RR = { q: 'Хорошо, что вопрос навёл. Запомни это: когда сомневаешься, задай такой вопрос себе сам.', rule: 'Отлично. Когда помнишь правило, ошибок меньше. Скажи его своими словами, если сможешь.', check: 'Проверка слова — главный приём грамотных людей. Так держать.', guess: 'Спасибо за честность. В следующий раз давай проверим: на какое правило ты опираешься?' };
          $('#cr-res').querySelectorAll('[data-r]').forEach((bt) => { bt.onclick = () => { say(RR[bt.dataset.r], 'Молодец, что подумал'); $('#cr-res .cr-reflect').remove(); }; });
        }
        if (S.mode !== 'check') { $('#cr-res').insertAdjacentHTML('afterbegin', '<button class="cr-rulebtn" id="cr-showrule" type="button">Разобрать правило</button>'); $('#cr-showrule').onclick = async () => { const box = $('#cr-rulebox'); if (box.innerHTML) { box.innerHTML = ''; return; } let st = 'rule'; try { const l = await fetch('/api/student/learn/style?kind=' + encodeURIComponent(S.errKind || ''), { credentials: 'same-origin' }).then((r) => r.json()); if (l.style && !res.correct) { st = l.style; S.pend = { context: l.context, style: l.style, n: S.cur.n }; } } catch (e) { /* без самообучения показываем обычное правило */ } box.innerHTML = styledRule(S.cur, st); }; }
        $('#cr-next').onclick = advance; $('#cr-next').focus();
      } catch (e) { say(e.message || 'Не получилось проверить. Попробуй ещё раз.'); }
    };
    if (auto) { $('#cr-chk').onclick = () => send(); const inp = $('#cr-in'); inp.focus(); inp.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); send(); } }; }
    else $('#cr-board').querySelectorAll('[data-v]').forEach((b) => { b.onclick = () => send(b.dataset.v); });
  }

  async function advance() {
    const a = S.stat.answered; const acc = a ? S.stat.correct / a : 0;
    if (S.mode === 'check') { if (a >= 2 || !S.items.length) return nextBlock(); }
    else if (a >= S.rules.doneMin && acc * 100 >= S.rules.donePct) {
      S.done.push(S.cur.n);
      say(`Тема «${S.cur.title}» пройдена: ${Math.round(acc * 100)}% верных. Ты молодец!`, 'Тема закрыта'); cheer();
      setBoard(`<h2>Тема пройдена</h2><p class="cr-instr">«${esc(S.cur.title)}»: ${S.stat.correct} верных из ${a}.</p>${mainBtn('cr-go', 'Идём дальше')}`);
      await new Promise((ok) => { $('#cr-go').onclick = ok; });
      return nextBlock();
    }
    if (!S.items.length) { await loadItems(); if (!S.items.length) { S.shown.clear(); await loadItems(); } }
    if (!S.items.length) { S.done.push(S.cur.n); return nextBlock(); }
    S.item = S.items.shift(); return paintTask();
  }

  async function nextBlock() {
    S.finished.push({ n: S.cur.n, title: S.cur.title, ...S.stat });
    if (S.queue.length) return openBlock(S.queue.shift());
    if (S.mode === 'check') return finish();
    const d = await post('next', { done: [...new Set([...S.done, ...S.finished.map((x) => x.n)])], queue: [] }).catch(() => ({ block: null }));
    if (d.block) { say(d.why || 'Переходим к следующей теме.'); return openBlock(d.block); }
    return finish();
  }

  function finish() {
    if (S.cur && S.stat.answered && !S.finished.some((x) => x.n === S.cur.n && x.answered === S.stat.answered)) S.finished.push({ n: S.cur.n, title: S.cur.title, ...S.stat });
    const rows = S.finished.filter((x) => x.answered);
    const all = rows.reduce((s, x) => s + x.answered, 0); const ok = rows.reduce((s, x) => s + x.correct, 0);
    say(rows.length ? `На сегодня всё. Ты ответил на ${all} заданий, верно ${ok}. Я всё запомнил, и в следующий раз мы начнём с того, что требует повторения.` : 'Пока ответов не было. Приходи, когда будет время. Я буду ждать.', 'Конец урока');
    setBoard(`<h2>Итог урока</h2><div class="cr-sum">${rows.length ? `<table><thead><tr><th>Тема</th><th>Верно</th></tr></thead><tbody>${rows.map((x) => `<tr><td>${esc(x.title)}</td><td>${x.correct} из ${x.answered}</td></tr>`).join('')}</tbody></table>` : ''}</div><div><a class="cr-btn main" style="display:inline-grid;place-items:center;text-decoration:none" href="/student">В кабинет</a></div>`);
    cheer();
  }

  // ---- управление ----
  $('#cr-end').onclick = finish;
  const paintVoice = () => { const v = $('#cr-voice'); v.setAttribute('aria-pressed', voice); v.textContent = engine.supported ? `Голос: ${voice ? 'вкл' : 'выкл'}` : 'Голоса нет'; v.disabled = !engine.supported; };
  $('#cr-voice').onclick = () => { voice = !voice; store.set('slovo_voice', voice ? 'on' : 'off'); if (!voice) { engine.stop(); actor.talk(false); } else if (lastSaid) say(lastSaid); paintVoice(); };
  paintVoice();
  if (mic) { const mb = $('#cr-mic'); mb.hidden = false; mb.onclick = async () => { mb.classList.add('rec'); try { const t = await mic(); $('#cr-ask').value = t; } catch { say('Не расслышал. Попробуй ещё раз или напиши.'); } mb.classList.remove('rec'); }; }
  $('#cr-repeat').onclick = () => { if (lastSaid) { const was = voice; voice = engine.supported; say(lastSaid); voice = was; } };
  $('#cr-raise').onclick = () => { const f = $('#cr-askf'); f.hidden = !f.hidden; if (!f.hidden) $('#cr-ask').focus(); };
  $('#cr-askf').onsubmit = async (e) => {
    e.preventDefault();
    const text = $('#cr-ask').value.trim(); if (!text) return;
    $('#cr-ask').value = ''; say('Секунду, думаю…');
    try { const r = await api('/api/student/tutor/message', { method: 'POST', body: { text, task: curTask } }); say(r.reply, 'Отвечает учитель'); }
    catch (err) { say(err.message || 'Не получилось ответить. Попробуй ещё раз.'); }
  };

  async function start() {
    say(persona.hello || `Здравствуй! Я ${charName}, твой цифровой учитель. Собираю урок специально для тебя…`);
    setBoard('<h2>Готовлю урок</h2><p class="cr-instr">Смотрю, что ты уже умеешь и что стоит повторить.</p>');
    const d = await post('start', {});
    $('#cr-who').textContent = `${d.student} · ${d.grade} класс`;
    let blocks = d.blocks; let mode = d.mode;
    if (d.mode === 'suggest') {
      say('С чего начнём? Выбирай, а я подстроюсь.');
      const k = await new Promise((ok) => {
        setBoard(`<h2>С чего начнём?</h2>${d.options.map((o, i) => `<button class="cr-btn" style="text-align:left;padding:14px" data-k="${i}"><b>${esc(o.label)}</b><br><span style="font-weight:400">${esc(o.why)}</span></button>`).join('')}`);
        $('#cr-board').querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => ok(Number(b.dataset.k)); });
      });
      blocks = d.options[k].blocks; mode = 'topics';
    }
    S = { mode, rules: d.rules, queue: blocks.slice(), done: [], finished: [], results: [], shown: new Set(), stat: { answered: 0, correct: 0 }, checkIntro: false };
    if (!S.queue.length) { say('В базе пока нет тем для этого класса. Скажи об этом родителю или репетитору.'); return; }
    return openBlock(S.queue.shift());
  }
  return { start };
}
