// Класс SLOVO: урок ведёт персонаж. Движок заданий тот же, что у репетитора (сессия), меняется подача.
import { createFox } from '/actor-fox.js';
import { createOrb } from '/actor-orb.js';
import { createVoice, listenOnce } from '/voice.js';
const PRAISE = ['Верно!', 'Отлично!', 'Так держать!', 'Точно!', 'Внимательно!', 'Хорошо!'];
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
  root.innerHTML = `<header class="cr-top"><span class="cr-mark"><i></i>SLOVO</span><div class="cr-who"><b id="cr-who"></b><span id="cr-topic"></span></div><div class="cr-prog"><div class="cr-pips" id="cr-pips" aria-label="Прогресс темы"></div><small id="cr-plabel"></small></div><button class="cr-btn" id="cr-voice" type="button" aria-pressed="false">Озвучка: выкл</button><button class="cr-btn" id="cr-call" type="button" hidden>Позвать репетитора</button><button class="cr-btn" id="cr-end" type="button">Закончить урок</button></header>
  <div class="cr-scene"><aside class="cr-teacher"><div class="cr-say"><div class="cr-bubble" id="cr-bubble" aria-live="polite"></div><button class="cr-link" id="cr-repeat" type="button">Повторить</button></div><div class="cr-stage"><div id="cr-charwrap"></div></div><div class="cr-wave" id="cr-wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="cr-name">учитель · ${esc(charName)}</div><div class="cr-chat" id="cr-chat" aria-live="polite"></div><form class="cr-chatf" id="cr-askf" autocomplete="off"><input id="cr-ask" maxlength="400" autocomplete="off" aria-label="Сообщение учителю" placeholder="Напиши учителю"><button class="cr-btn" id="cr-mic" type="button" aria-label="Сказать голосом" hidden>🎤</button><button class="cr-btn main" type="submit">Отправить</button></form></aside>
  <main class="cr-board" id="cr-board"><section class="cr-pin" id="cr-rule" hidden></section><div class="cr-work" id="cr-work"></div></main></div>`;
  const $ = (s) => root.querySelector(s);
  // «Актёр» — единый разъём персонажа. Сейчас это простой SVG. Когда появится анимация
  // (Rive, см. docs/CHARACTER_BRIEF.md), модуль положит свой фабрику в window.SLOVO_ACTORS[вид]
  // с методами talk(on), cheer(), oops(), wave() — остальной код урока не меняется.
  const wrap = $('#cr-charwrap');
  const external = (window.SLOVO_ACTORS && window.SLOVO_ACTORS[character]) || ((w) => (store.get('slovo_avatar') === 'fox' ? createFox(w, { palette: persona.palette }) : createOrb(w, { palette: persona.palette })));
  const actor = external(wrap);

  // речь персонажа: печатается в облачке, рот двигается, по желанию озвучивается
  const setTalk = (on) => { actor.talk(on); const w = $('#cr-wave'); if (w) w.classList.toggle('on', !!on); };
  // лента разговора: реплики учителя и ученика остаются на экране
  // разговор с учителем слева: все реплики учителя и ученика остаются в ленте
  const chatEl = () => $('#cr-chat');
  const toEnd = () => { const c = chatEl(); if (c) c.scrollTop = c.scrollHeight; };
  function logMsg(who, text, note = '') {
    const f = chatEl(); if (!f) return;
    f.insertAdjacentHTML('beforeend', `<div class="cr-msg ${who}"><div class="cr-mb">${note ? `<small>${esc(note)}</small>` : ''}${esc(text)}</div></div>`);
    toEnd();
  }
  const cmsg = (text) => logMsg('c', text);
  function say(text, note = '', opts = {}) {
    if (opts.log !== false) logMsg('t', text, note);
    if (typing) clearInterval(typing);
    engine.stop(); setTalk(false);
    const b = $('#cr-bubble');
    const full = String(opts.speak || text); lastSaid = full;
    const render = (s) => { b.innerHTML = `${note ? `<small>${esc(note)}</small>` : ''}${esc(s)}`; };
    const speaking = voice && engine.supported;
    if (speaking) engine.speak(full, { onStart: () => setTalk(true), onEnd: () => setTalk(false) }).then((ok) => { if (!ok) setTalk(false); });
    if (reduce) { render(full); return; }
    let i = 0; if (!speaking) setTalk(true);
    typing = setInterval(() => { i += 2; render(full.slice(0, i)); if (i >= full.length) { clearInterval(typing); typing = null; if (!speaking) setTalk(false); } }, 22);
  }
  const cheer = () => actor.cheer();

  const post = (path, body) => api(`/api/student/session/${path}`, { method: 'POST', body });

  function ruleHtml(b) {
    if (!b.rules || !b.rules.length) return '<p class="cr-instr">Правила по этой теме в базе пока нет.</p>';
    const srcLine = (r) => (r.src ? `<p class="cr-src">${r.quote ? `Цитата · ${esc(String(r.src).slice(0, 110))}` : 'Формулировка SLOVO'}</p>` : '');
    return b.rules.slice(0, 3).map((r) => `<section class="cr-rule" data-rule><h3>${esc(r.title)}</h3><ul>${sentences(r.text).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>${chips(r.example).length ? `<div class="cr-chips">${chips(r.example).map((x) => `<span>${esc(x)}</span>`).join('')}</div>` : ''}${r.trick ? `<p class="cr-trick"><b>Запомни:</b> ${esc(r.trick)}</p>` : ''}${srcLine(r)}</section>`).join('');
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
  // правило висит на доске всё время, пока изучаем тему
  function showRule(b) {
    const box = $('#cr-rule');
    if (!b || !b.rules || !b.rules.length) { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;
    box.innerHTML = `<div class="cr-pin-h"><b>Правило</b><span>${esc(b.title)}</span></div><div class="cr-pin-b">${ruleHtml(b)}</div>`;
  }
  const hideRule = () => { const box = $('#cr-rule'); if (box) { box.hidden = true; box.innerHTML = ''; } };
  const ruleVisible = () => S.mode !== 'check' && S.cur.mastery < S.rules.hideRuleAt;

  function pips() {
    const need = S.mode === 'check' ? 2 : S.rules.doneMin;
    const box = $('#cr-pips'); box.innerHTML = '';
    for (let k = 0; k < Math.max(need, S.results.length); k += 1) { const i = document.createElement('i'); if (k < S.results.length) i.className = S.results[k] ? 'on' : 'no'; box.appendChild(i); }
    $('#cr-topic').textContent = S.cur ? S.cur.title : '';
    $('#cr-plabel').textContent = S.mode === 'check' ? 'Проверочная работа' : `Ответов: ${S.results.length} из ${need}`;
  }

  function setBoard(html) { $('#cr-work').innerHTML = html; }
  const mainBtn = (id, label) => `<div><button class="cr-btn main" id="${id}" type="button">${label}</button></div>`;

  // ждём реплику ребёнка в разговоре слева или нажатие быстрого ответа
  function askChat(labels) {
    const chat = chatEl();
    chat.insertAdjacentHTML('beforeend', `<div class="cr-chips" id="cr-chips2">${labels.map((t) => `<button class="cr-btn" type="button" data-q="${esc(t)}">${esc(t)}</button>`).join('')}</div>`); toEnd();
    return new Promise((ok) => {
      const done = (t) => { chatWaiter = null; const c = $('#cr-chips2'); if (c) c.remove(); ok(t); };
      chatWaiter = (t) => done(t);
      chat.querySelectorAll('[data-q]').forEach((b) => { b.onclick = () => { cmsg(b.dataset.q); done(b.dataset.q); }; });
      $('#cr-ask').focus();
    });
  }

  // ---- сценарий урока ----
  async function openBlock(b) {
    S.cur = b; S.stat = { answered: 0, correct: 0 }; S.results = []; S.shown = new Set(); S.items = []; S.item = null;
    S.errors = []; S.carry = []; S.streak = 0; S.sinceErr = 0; S.like = null;
    pips();
    if (S.mode !== 'check') { await loadItems(); if (!S.items.length) return nextBlock(); } // темы без заданий, которые проверяет учитель, пропускаем
    if (S.mode === 'check') {
      hideRule();
      if (!S.checkIntro) { S.checkIntro = true; say('Сначала короткая проверочная работа. По ней я пойму, с чего лучше начать. Ошибаться можно: так я лучше пойму, что тебе повторить.'); setBoard(`<h2>Проверочная работа</h2><p class="cr-instr">Отвечай, как получится. Подсказок не будет.</p>${mainBtn('cr-go', 'Начнём')}`); await new Promise((ok) => { $('#cr-go').onclick = ok; }); }
      return firstTask();
    }
    showRule(b);
    const fresh = ruleVisible() && (b.rules || []).length > 0;
    S.guidedLeft = fresh ? 2 : 0; S.guidedUsed = false; S.soloSaid = false; S.guide = null;
    if (fresh) {
      const r0 = b.rules[0]; const read = sentences(r0.text).slice(0, 3).join(' ');
      const intro = `Сегодня у нас тема «${b.title}». Правило перед тобой на доске, оно будет здесь весь урок.`;
      const ask = 'Посмотри на примеры под правилом. Что ты в них замечаешь?';
      say(intro, 'Новая тема', { speak: `${intro} Читаем вместе: ${read} ${ask}` });
      logMsg('t', ask, '');
      setBoard('<p class="cr-instr">Читаем правило вместе. Задания появятся, когда договоримся.</p>');
      const ans = await askChat(['Понятно, дальше', 'Не вижу']);
      say(ans === 'Не вижу' ? 'Ничего страшного, так бывает. Правило на доске и есть подсказка к примерам. Первое задание сделаем вместе, я помогу.' : ans === 'Понятно, дальше' ? 'Хорошо, идём к заданиям. Первые два делаем вместе.' : 'Спасибо, что поделился(лась) мыслью. Проверим её на практике: первые задания делаем вместе.');
    } else {
      say(`Сегодня у нас тема «${b.title}». Она у тебя уже неплохо получается. Правило на доске, смотри на него, если нужно. Сразу к заданиям!`, 'Новая тема');
    }
    return firstTask();
  }

  async function loadItems() {
    const q = new URLSearchParams({ limit: S.mode === 'check' ? '2' : '10', skip: [...S.shown].join(',') });
    if (S.like != null) q.set('like', String(S.like)); // после ошибки берём похожие задания из того же упражнения
    const d = await api(`/api/student/session/topics/${S.cur.n}/items?${q}`);
    S.items = d.items.filter((x) => x.mode !== 'self'); // ученик сам себя не оценивает
  }
  async function firstTask() {
    if (!S.items.length) await loadItems();
    if (!S.items.length) return nextBlock();
    S.item = S.items.shift(); return paintTask();
  }

  function paintTask() {
    pips();
    const it = S.item; const auto = it.mode !== 'self';
    curTask = { topic: S.cur.title, text: it.text, instr: it.instr, rule: (S.cur.rules || []).slice(0, 2).map((r) => `${r.title}: ${r.text}`).join('\n') };
    const miss3 = S.mode !== 'check' && S.results.length >= 3 && S.results.slice(-3).every((r) => !r) && S.backAt !== S.results.length;
    if (miss3) S.backAt = S.results.length;
    S.guide = null;
    let lead = miss3 ? 'Давай не будем спешить и сначала посмотрим на правило на доске. ' : '';
    let tail = '';
    if (S.mode !== 'check' && auto && it.redo && it.guide && it.guide.length) {
      S.guide = { steps: it.guide, k: 0 };
      lead = `Работа над ошибками. Вернёмся к заданию, где мы споткнулись. Правило перед тобой. ${lead}`; tail = ` Начнём с вопроса. ${it.guide[0]}`;
    } else if (S.mode !== 'check' && auto && S.guidedLeft > 0 && it.guide && it.guide.length) {
      S.guidedLeft -= 1; S.guidedUsed = true; S.guide = { steps: it.guide, k: 0 };
      lead = `${S.guidedLeft === 1 ? 'Делаем вместе. ' : 'Ещё одно вместе. '}${lead}`; tail = ` Начнём с вопроса. ${it.guide[0]}`;
    } else if (S.mode !== 'check' && S.guidedUsed && !S.soloSaid) {
      S.soloSaid = true; lead = `Теперь попробуй сам(а). Я рядом: если застрянешь, напиши мне. ${lead}`;
    }
    say(lead + it.instr + tail, S.mode === 'check' ? 'Проверочная работа' : S.cur.title);
    const t0 = Date.now(); clearTimeout(S.idle); clearTimeout(S.idle2);
    // учитель сам заговаривает, если ученик молчит: сначала мягко (25 с), затем предлагает начать с малого (70 с)
    if (S.mode !== 'check') {
      const quiet = () => { const i = $('#cr-in'); return i && !i.value; };
      S.idle = setTimeout(() => {
        if (quiet()) say('Я рядом. Читаешь, думаешь? Это нормально. Посмотри на слово и скажи мне, что в нём вызывает сомнение.', 'Я рядом');
        S.idle2 = setTimeout(() => { if (quiet()) say('Давай начнём с малого. Прочитай задание вслух и напиши мне, о чём оно. Дальше я помогу.', 'Давай вместе'); }, 45000);
      }, 25000);
    }
    const num = String(S.results.length + 1).padStart(2, '0');
    setBoard(`<div class="cr-meta"><span class="cr-chip live"><i></i>задание ${num}</span><span class="cr-chip">${esc(S.mode === 'check' ? 'проверочная' : S.cur.title)}</span></div><p class="cr-instr">${esc(it.fmtLabel || '')}${it.wasWrong ? ' · здесь мы раньше ошибались' : ''}</p><p class="cr-task">${blank(it.text)}</p>
      ${auto ? '<div class="cr-ans"><span class="cr-inw"><b class="cr-prompt" aria-hidden="true">›</b><input id="cr-in" autocomplete="off" aria-label="Твой ответ"></span><button class="cr-btn main" id="cr-chk" type="button">Проверить <kbd>Enter</kbd></button></div>'
    : '<p class="cr-instr">Выполни задание устно или в тетради. Потом честно отметь, получилось ли.</p><div class="cr-verdict"><button class="cr-btn main" data-v="right" type="button">Верно</button><button class="cr-btn" data-v="partial" type="button">Частично</button><button class="cr-btn" data-v="wrong" type="button">Неверно</button></div>'}
      <div id="cr-res" aria-live="polite"></div><div id="cr-rulebox"></div>`);
    let tries = 0; let helped = false;
    const send = async (verdict) => {
      clearTimeout(S.idle); clearTimeout(S.idle2);
      const answer = auto ? $('#cr-in').value : '';
      if (auto && !answer.trim()) return;
      if (auto) cmsg(answer.trim());
      try {
        const res = await post('check', { n: S.cur.n, ex: S.item.ex, i: S.item.i, answer, verdict, guided: auto && S.mode !== 'check', attempt: tries + 1 });
        if (res.retry) { // первая ошибка: учитель задаёт вопрос, ответ не показывает
          tries += 1; S.errKind = res.kind; helped = true; if (tries === 1) { S.stat.answered += 1; S.results.push(false); S.item.wasWrong = true; }
          say((tries === 1 && Date.now() - t0 < 4000 ? 'Ты ответил(а) очень быстро. Давай притормозим и подумаем. ' : '') + res.question, tries === 1 ? 'Подумай' : 'Ещё подумай'); $('#cr-res').innerHTML = `<div class="cr-res bad"><b>Пока не то.</b> ${tries === 1 ? 'Подумай над вопросом и попробуй ещё раз.' : 'Последняя попытка. Потом я покажу, как проверить.'}</div>`;
          $('#cr-chk').textContent = 'Ещё раз'; const inp = $('#cr-in'); inp.focus(); inp.select(); return;
        }
        if (S.pend && S.pend.n === S.cur.n) { fetch('/api/student/learn/outcome', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ context: S.pend.context, style: S.pend.style, success: !!res.correct }) }).catch(() => {}); S.pend = null; }
        if (!res.retried) { S.stat.answered += 1; if (res.correct) S.stat.correct += 1; S.results.push(!!res.correct); suggestTutor(); }
        if (res.mastery != null) S.cur.mastery = res.mastery;
        S.shown.add(`${S.item.ex}:${S.item.i}`); pips();
        if (S.mode !== 'check') { // работа над ошибками: ошибка возвращается позже, пока не будет сделано верно с первого раза
          const clean = !S.item.wasWrong && !!res.correct;
          S.streak = clean ? (S.streak || 0) + 1 : 0;
          if (S.item.redo) {
            if (!clean) { const n = (S.item.redoCount || 0) + 1; if (n < 3) S.errors.push({ ...S.item, wasWrong: false, redoCount: n }); else S.carry.push(S.item.text); }
          } else if (S.item.wasWrong) { S.errors.push({ ...S.item, wasWrong: false, redo: true, redoCount: 0 }); S.like = S.item.ex; S.sinceErr = 0; }
        }
        $('#cr-board').querySelectorAll('button:not(#cr-showrule), input').forEach((x) => { x.disabled = true; });
        const chk = $('#cr-chk'); if (chk) { chk.textContent = 'Проверить'; chk.hidden = true; }
        const showKey = !(res.correct && auto) && res.key;
        const was = (S.item.wasWrong || res.retried) && res.correct;
        say(res.correct ? (was ? 'Вот! Здесь мы спотыкались, а теперь получилось. Это и есть прогресс.' : lineOf('right', PRAISE)) : (S.mode === 'check' ? 'Спасибо, это мне поможет.' : lineOf('wrong', MISS)), res.correct ? '' : 'Разбор');
        if (res.correct) cheer();
        $('#cr-res').innerHTML = `<div class="cr-res ${res.correct ? 'ok' : 'bad'}"><b>${res.correct ? 'Верно' : 'Неверно'}.</b>${showKey && S.mode !== 'check' ? ` Правильно: <span class="cr-key">${esc(res.key)}</span>` : ''}</div>${mainBtn('cr-next', 'Дальше')}`;
        const explainBox = (prompt) => {
          $('#cr-res').insertAdjacentHTML('beforeend', `<p class="cr-restate">${esc(prompt)}</p><div class="cr-exp"><textarea id="cr-exp" rows="2" placeholder="Скажи своими словами"></textarea><button class="cr-btn" id="cr-exp-go" type="button">Ответить</button></div><p class="cr-restate" id="cr-exp-fb" aria-live="polite"></p>`);
          $('#cr-exp-go').onclick = async () => {
            const text = $('#cr-exp').value.trim(); if (!text) return;
            try { const e = await api('/api/student/learn/explain', { method: 'POST', body: { text, topic: S.cur.title, rules: (S.cur.rules || []).slice(0, 3).map((r) => ({ title: r.title, text: r.text })) } }); $('#cr-exp-fb').textContent = e.reply; say(e.reply, 'Разбор'); }
            catch (err) { $('#cr-exp-fb').textContent = 'Спасибо, что объяснил(а). Идём дальше.'; }
          };
        };
        if (res.restate) explainBox(res.restate);
        else if (res.correct && !was && S.mode !== 'check' && !helped && S.stat.correct % 3 === 0) explainBox('Почему здесь именно так? Объясни своими словами, как ты это понял.'); // самообъяснение: каждый третий верный ответ с первой попытки
        if (helped && res.correct && S.mode !== 'check') { // метапознание: ребёнок называет, что помогло
          $('#cr-res').insertAdjacentHTML('beforeend', '<div class="cr-reflect"><p>Что тебе помогло?</p><div class="cr-verdict"><button class="cr-btn" data-r="q" type="button">Твой вопрос</button><button class="cr-btn" data-r="rule" type="button">Вспомнил правило</button><button class="cr-btn" data-r="check" type="button">Проверил слово</button><button class="cr-btn" data-r="guess" type="button">Угадал</button></div></div>');
          const RR = { q: 'Хорошо, что вопрос навёл. Запомни это: когда сомневаешься, задай такой вопрос себе сам.', rule: 'Отлично. Когда помнишь правило, ошибок меньше. Скажи его своими словами, если сможешь.', check: 'Проверка слова — главный приём грамотных людей. Так держать.', guess: 'Спасибо за честность. В следующий раз давай проверим: на какое правило ты опираешься?' };
          $('#cr-res').querySelectorAll('[data-r]').forEach((bt) => { bt.onclick = () => { say(RR[bt.dataset.r], 'Хорошо, что подумал(а)'); $('#cr-res .cr-reflect').remove(); }; });
        }
        if (S.mode !== 'check') { $('#cr-res').insertAdjacentHTML('afterbegin', '<button class="cr-rulebtn" id="cr-showrule" type="button">Разобрать правило</button>'); $('#cr-showrule').onclick = async () => { const box = $('#cr-rulebox'); if (box.innerHTML) { box.innerHTML = ''; return; } let st = 'rule'; try { const l = await fetch('/api/student/learn/style?kind=' + encodeURIComponent(S.errKind || ''), { credentials: 'same-origin' }).then((r) => r.json()); if (l.style && !res.correct) { st = l.style; S.pend = { context: l.context, style: l.style, n: S.cur.n }; } } catch (e) { /* без самообучения показываем обычное правило */ } box.innerHTML = styledRule(S.cur, st); }; }
        $('#cr-next').onclick = advance; $('#cr-next').focus();
      } catch (e) { say(e.message || 'Не получилось проверить. Попробуй ещё раз.'); }
    };
    if (auto) { $('#cr-chk').onclick = () => send(); const inp = $('#cr-in'); inp.focus(); inp.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); send(); } }; }
    else $('#cr-board').querySelectorAll('[data-v]').forEach((b) => { b.onclick = () => send(b.dataset.v); });
  }

  const AUTO_STREAK = 5; // тема закрывается, когда ошибки отработаны и пять заданий подряд сделаны верно с первой попытки
  async function advance() {
    const a = S.stat.answered; const acc = a ? S.stat.correct / a : 0;
    if (S.mode === 'check') { if (a >= 2 || !S.items.length) return nextBlock(); }
    else {
      const clear = !S.errors.length && S.streak >= AUTO_STREAK;
      if (a >= S.rules.doneMin && acc * 100 >= S.rules.donePct && clear) {
        S.done.push(S.cur.n);
        say(`Тема «${S.cur.title}» пройдена. Пять заданий подряд ты сделал(а) верно с первой попытки, а ошибки мы разобрали. Это уже почти автоматизм!`, 'Тема закрыта'); cheer();
        setBoard(`<h2>Тема пройдена</h2><p class="cr-instr">«${esc(S.cur.title)}»: ${S.stat.correct} верных из ${a}.</p>${mainBtn('cr-go', 'Идём дальше')}`);
        await new Promise((ok) => { $('#cr-go').onclick = ok; });
        return nextBlock();
      }
      // ошибка возвращается через два задания (или сразу, если новых заданий не осталось)
      if (S.errors.length && (S.sinceErr >= 2 || !S.items.length)) { S.item = S.errors.shift(); S.sinceErr = 0; return paintTask(); }
      S.sinceErr = (S.sinceErr || 0) + 1;
    }
    if (!S.items.length) { await loadItems(); if (!S.items.length) { S.shown.clear(); await loadItems(); } }
    if (!S.items.length) {
      if (S.errors.length) { S.item = S.errors.shift(); S.sinceErr = 0; return paintTask(); }
      S.done.push(S.cur.n); return nextBlock();
    }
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
    const weak = rows.filter((x) => x.correct / x.answered < 0.7).map((x) => `«${x.title}»`); const strong = rows.filter((x) => x.answered >= 2 && x.correct / x.answered >= 0.8).map((x) => `«${x.title}»`);
    say(rows.length ? `На сегодня всё. Заданий выполнено: ${all}, верно: ${ok}.${strong.length ? ` Лучше всего получилось: ${strong.slice(0, 2).join(', ')}.` : ''}${weak.length ? ` В следующий раз повторим: ${weak.slice(0, 2).join(', ')}.` : ' Я всё запомнил, в следующий раз начнём с того, что требует повторения.'}` : 'Пока ответов не было. Приходи, когда будет время. Я буду ждать.', 'Конец урока');
    setBoard(`<h2>Итог урока</h2><div class="cr-sum">${rows.length ? `<table><thead><tr><th>Тема</th><th>Верно</th></tr></thead><tbody>${rows.map((x) => `<tr><td>${esc(x.title)}</td><td>${x.correct} из ${x.answered}</td></tr>`).join('')}</tbody></table>` : ''}</div><div><a class="cr-btn main" style="display:inline-grid;place-items:center;text-decoration:none" href="/student">В кабинет</a></div>`);
    cheer();
  }

  // ---- управление ----
  // Учитель сам замечает, что тема не идёт, и только тогда предлагает позвать репетитора
  const suggestTutor = () => {
    const wrong = S.stat.answered - S.stat.correct;
    if (wrong < 5 || S.stat.answered < 8 || S.tutorOffered === S.cur.n) return;
    S.tutorOffered = S.cur.n; $('#cr-call').hidden = false;
    say(`Похоже, тема «${S.cur.title}» даётся непросто, и это нормально. Её полезно один-два раза разобрать вместе с репетитором. Если хочешь, нажми «Позвать репетитора» вверху. А пока мы продолжим вместе.`);
  };
  $('#cr-call').onclick = async () => {
    const btn = $('#cr-call'); btn.disabled = true;
    try {
      const topic = (S && S.cur && S.cur.title) || '';
      await api('/api/student/call-tutor', { method: 'POST', body: { topic } });
      say('Я сообщил(а) репетитору, что тебе нужна помощь. Он увидит это и подключится. А пока давай попробуем ещё один шаг вместе.');
    } catch { say('Не получилось отправить сообщение репетитору. Попробуй ещё раз чуть позже.'); btn.disabled = false; }
  };
  $('#cr-end').onclick = finish;
  const paintVoice = () => { const v = $('#cr-voice'); v.setAttribute('aria-pressed', voice); v.textContent = engine.supported ? `Голос: ${voice ? 'вкл' : 'выкл'}` : 'Голоса нет'; v.disabled = !engine.supported; };
  $('#cr-voice').onclick = () => { voice = !voice; store.set('slovo_voice', voice ? 'on' : 'off'); if (!voice) { engine.stop(); actor.talk(false); } else if (lastSaid) say(lastSaid, '', { log: false }); paintVoice(); };
  paintVoice();
  if (mic) { const mb = $('#cr-mic'); mb.hidden = false; mb.onclick = async () => { mb.classList.add('rec'); try { const t = await mic(); $('#cr-ask').value = t; $('#cr-ask').focus(); } catch { say('Не расслышал. Попробуй ещё раз или напиши.', '', { log: false }); } mb.classList.remove('rec'); }; }
  $('#cr-repeat').onclick = () => { if (lastSaid) { const was = voice; voice = engine.supported; say(lastSaid, '', { log: false }); voice = was; } };
  // ожидание ответа в разговоре (знакомство в начале урока); обычно форма отправляет вопрос учителю
  let chatWaiter = null;
  $('#cr-askf').onsubmit = async (e) => {
    e.preventDefault();
    const text = $('#cr-ask').value.trim(); if (!text) return;
    $('#cr-ask').value = ''; cmsg(text);
    if (chatWaiter) { const w = chatWaiter; chatWaiter = null; w(text); return; }
    // «делаем вместе»: ответ на наводящий вопрос ведёт к следующему вопросу, а настоящие вопросы уходят учителю
    if (S && S.guide && !/\?\s*$/.test(text) && !/^(почему|зачем|как |что |а |можно|не понимаю|не знаю|помоги|подскаж)/i.test(text)) {
      S.guide.k += 1; const st = S.guide.steps[S.guide.k];
      if (st) say(`Принято. Следующий вопрос: ${st}`, 'Делаем вместе');
      else { S.guide = null; say('Теперь у тебя есть всё, чтобы ответить. Впиши ответ на доске.', 'Делаем вместе'); }
      return;
    }
    say('Секунду, думаю…', '', { log: false });
    try { const r = await api('/api/student/tutor/message', { method: 'POST', body: { text, task: curTask } }); say(r.reply, 'Отвечает учитель'); }
    catch (err) { say(err.message || 'Не получилось ответить. Попробуй ещё раз.'); }
  };

  // живое знакомство: учитель здоровается, спрашивает про настроение и отвечает; урок за это время собирается
  async function greet() {
    setBoard('<h2>Готовлю урок</h2><p class="cr-instr">Смотрю, что ты уже умеешь и что стоит повторить.</p>');
    say(`${persona.hello || `Здравствуй! Я ${charName}, твой цифровой учитель.`} Как ты сегодня? Как настроение?`);
    const chat = chatEl();
    chat.insertAdjacentHTML('beforeend', `<div class="cr-chips" id="cr-chips">${['Хорошо', 'Нормально', 'Так себе', 'Устал(а)'].map((t) => `<button class="cr-btn" type="button" data-mood="${esc(t)}">${esc(t)}</button>`).join('')}</div>`); toEnd();
    const mood = await new Promise((ok) => {
      chatWaiter = ok;
      chat.querySelectorAll('[data-mood]').forEach((b) => { b.onclick = () => { chatWaiter = null; cmsg(b.dataset.mood); ok(b.dataset.mood); }; });
      $('#cr-ask').focus();
    });
    const chips = $('#cr-chips'); if (chips) chips.remove();
    const low = /плох|устал|груст|не очень|так себе|ужас|болит|не выспал|скучн/i.test(mood);
    say(low ? 'Понимаю. Тогда идём маленькими шагами, без спешки. Если что-то будет непонятно, напиши мне в строке внизу.' : 'Это хорошо! Тогда начинаем. Если что-то будет непонятно, просто напиши мне в строке внизу.');
  }

  async function start() {
    try { return await run(); } catch (e) { say(e.message || 'Что-то пошло не так. Обнови страницу.'); }
  }
  async function run() {
    const prepId = new URLSearchParams(location.search).get('prep');
    const pending = post('start', prepId ? { prep: prepId } : {}); pending.catch(() => {});
    await greet();
    const d = await pending;
    $('#cr-who').textContent = `${d.student} · ${d.grade} класс`;
    let blocks = d.blocks; let mode = d.mode;
    if (d.mode === 'suggest') {
      say('С чего начнём? Выбирай, а я подстроюсь.');
      const k = await new Promise((ok) => {
        setBoard(`<h2>С чего начнём?</h2>${d.options.map((o, i) => `<button class="cr-opt" data-k="${i}"><b>${esc(o.label)}</b><span>${esc(o.why)}</span></button>`).join('')}`);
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
