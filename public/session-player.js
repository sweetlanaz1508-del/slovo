// Урок, который идёт по ответам ученика: правило всегда перед глазами, практика (устно, письменно, диктант), без подсказок и таймера.
export function createSessionPlayer(ctx) {
  const { api, esc, toast } = ctx;
  let root; let S;

  const sentences = (t) => String(t || '').split(/(?<=[.!?])\s+/).filter(Boolean);
  const chips = (t) => String(t || '').split(/\s*;\s*|\s*,\s+/).map((x) => x.trim()).filter(Boolean).slice(0, 14);
  const blank = (t) => esc(t).replace(/_+/g, '<u>&nbsp;&nbsp;&nbsp;</u>');
  const base = () => (ctx.sessionBase ? ctx.sessionBase : `/api/students/${S.sid}/session`);
  const post = (path, body) => api(`${base()}/${path}`, { method: 'POST', body });

  function ruleHtml(b) {
    const mem = (b.memos || []).filter((m) => m.kind === 'table').slice(0, 1).map((m) => `<details class="sp-memo"><summary>${esc(m.title)}</summary><div class="sp-scroll"><table><thead><tr>${(m.head || []).map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${(m.rows || []).map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`).join('');
    if (!b.rules.length) return '<p class="sp-muted">Правила по этой теме в базе пока нет.</p>' + mem;
    return b.rules.slice(0, 4).map((r) => `<section class="sp-rule"><h3>${esc(r.title)}</h3><ul>${sentences(r.text).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>${chips(r.example).length ? `<div class="sp-chips">${chips(r.example).map((x) => `<span>${esc(x)}</span>`).join('')}</div>` : ''}${r.trick ? `<p class="sp-trick"><b>Как запомнить.</b> ${esc(r.trick)}</p>` : ''}</section>`).join('') + mem;
  }

  const ruleVisible = () => (S.showRule != null ? S.showRule : (S.mode !== 'check' && (S.cur.mastery < S.rules.hideRuleAt)));

  function shell() {
    root.innerHTML = `<header class="sp-top"><b>${esc(S.student)}${S.grade ? ` · ${esc(S.grade)} класс` : ''}</b><span class="sp-muted" id="sp-where"></span><span class="sp-sp"></span><button class="btn sm" id="sp-rule-t"></button><button class="btn sm" data-x>Закончить урок</button></header>
      <div class="sp-main"><aside class="sp-left" id="sp-left"></aside><main class="sp-right" id="sp-right"></main></div>`;
    root.querySelector('[data-x]').onclick = finish;
    root.querySelector('#sp-rule-t').onclick = () => { S.showRule = !ruleVisible(); paint(); };
  }

  function paintLeft() {
    const left = root.querySelector('#sp-left'); const t = root.querySelector('#sp-rule-t');
    const vis = ruleVisible();
    t.textContent = vis ? 'Скрыть правило' : 'Показать правило';
    t.hidden = !S.cur;
    left.hidden = !vis || !S.cur;
    root.querySelector('.sp-main').classList.toggle('sp-one', left.hidden);
    if (!left.hidden) left.innerHTML = `<h2>${esc(S.cur.title)}</h2>${ruleHtml(S.cur)}`;
  }

  function counter() {
    const a = S.stat.answered; const c = S.stat.correct;
    if (S.mode === 'check') return `Проверочная работа · задание ${Math.min(S.checkDone + 1, S.checkTotal)} из ${S.checkTotal}`;
    const pct = a ? Math.round((c / a) * 100) : 0;
    return `Тема «${esc(S.cur.title)}»: верно ${c} из ${a}${a ? ` (${pct}%)` : ''}. Цель: ${S.rules.donePct}% и не меньше ${S.rules.doneMin} ответов`;
  }

  function paintRight() {
    const r = root.querySelector('#sp-right'); const it = S.item;
    root.querySelector('#sp-where').textContent = '';
    if (!it) { r.innerHTML = '<p class="sp-muted">Загружаю задания…</p>'; return; }
    if (ctx.onItem) ctx.onItem({ topic: S.cur && S.cur.title, text: it.text, instr: it.instr });
    const auto = it.mode !== 'self';
    r.innerHTML = `<p class="sp-count">${counter()}</p>
      <article class="sp-card"><div class="sp-fmt">${esc(it.fmtLabel)}${it.wasWrong ? ' · вы ошибались здесь раньше' : ''}${S.mode === 'check' ? ` · ${esc(S.cur.title)}` : ''}</div>
        <p class="sp-instr">${esc(it.instr)}</p><p class="sp-text">${blank(it.text)}</p>${it.teacher ? `<details class="sp-teacher" open><summary>Для преподавателя</summary><p>${esc(it.teacher)}</p></details>` : ''}
        ${auto ? '<div class="sp-row"><input class="input sp-in" id="sp-ans" autocomplete="off" aria-label="Ответ" /><button class="btn primary" id="sp-chk">Проверить</button></div>'
    : '<p class="sp-muted">' + (ctx.childMode ? 'Выполни задание устно или в тетради. Потом честно отметь, получилось ли.' : 'Ученик выполняет задание (устно или в тетради). Затем отметьте результат.') + '</p><div class="sp-row"><button class="btn primary" data-v="right">Верно</button><button class="btn" data-v="partly">Частично</button><button class="btn" data-v="wrong">Неверно</button></div>'}
        <div class="sp-res" id="sp-res" aria-live="polite"></div></article>`;
    const send = async (verdict) => {
      const answer = auto ? r.querySelector('#sp-ans').value : '';
      if (auto && !answer.trim()) return;
      try {
        const res = await post('check', { n: S.cur.n, ex: it.ex, i: it.i, answer, verdict });
        S.stat.answered += 1; if (res.correct) S.stat.correct += 1;
        if (res.mastery != null) { S.cur.mastery = res.mastery; }
        S.shown.add(`${it.ex}:${it.i}`);
        if (S.mode === 'check') { S.checkDone += 1; S.results.set(S.cur.n, S.stat); }
        r.querySelectorAll('button, input').forEach((x) => { x.disabled = true; });
        const box = r.querySelector('#sp-res');
        box.className = `sp-res ${res.correct ? 'ok' : 'bad'}`;
        box.innerHTML = `<b>${res.correct ? 'Верно' : 'Неверно'}.</b> ${(res.correct && auto) || !res.key ? '' : `Правильный ответ: <span class="sp-key">${esc(res.key)}</span>`}<div><button class="btn primary" id="sp-next">Дальше</button></div>`;
        box.querySelector('#sp-next').onclick = advance; box.querySelector('#sp-next').focus();
        const t = root.querySelector('#sp-rule-t'); void t;
      } catch (e) { toast(e.message || 'Не удалось проверить'); }
    };
    if (auto) {
      r.querySelector('#sp-chk').onclick = () => send();
      const inp = r.querySelector('#sp-ans'); inp.focus();
      inp.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); send(); } };
    } else r.querySelectorAll('[data-v]').forEach((b) => { b.onclick = () => send(b.dataset.v); });
  }

  function paint() { paintLeft(); paintRight(); }

  async function loadItems() {
    const q = new URLSearchParams({ limit: S.mode === 'check' ? '2' : '10', skip: [...S.shown].join(',') });
    const d = await api(`${base()}/topics/${S.cur.n}/items?${q}`);
    S.items = d.items;
  }

  async function openBlock(b) {
    S.cur = b; S.stat = { answered: 0, correct: 0 }; S.shown = new Set(); S.showRule = null; S.items = []; S.item = null;
    shell(); paint();
    await loadItems();
    if (!S.items.length) { toast('По этой теме пока нет заданий'); return nextBlock(); }
    S.item = S.items.shift(); paint();
  }

  async function advance() {
    const a = S.stat.answered; const acc = a ? S.stat.correct / a : 0;
    if (S.mode === 'check') {
      if (S.stat.answered >= 2 || !S.items.length) return nextBlock();
    } else if (a >= S.rules.doneMin && acc * 100 >= S.rules.donePct) {
      S.done.push(S.cur.n);
      S.root_msg = `Тема «${S.cur.title}» пройдена: ${Math.round(acc * 100)}% верных. Перехожу дальше.`;
      toast(S.root_msg); return nextBlock();
    }
    if (!S.items.length) { await loadItems(); if (!S.items.length) { S.shown.clear(); await loadItems(); } }
    if (!S.items.length) { toast('Задания темы закончились'); S.done.push(S.cur.n); return nextBlock(); }
    S.item = S.items.shift(); paint();
  }

  async function nextBlock() {
    S.finished.push({ n: S.cur.n, title: S.cur.title, ...S.stat });
    if (S.mode === 'check' || S.mode === 'topics') S.done.includes(S.cur.n) || S.mode === 'check' || S.done.push(S.cur.n);
    if (S.queue.length) { const b = S.queue.shift(); return openBlock(b); }
    if (S.mode === 'check') return finish();
    const d = await post('next', { done: [...new Set([...S.done, ...S.finished.map((x) => x.n)])], queue: [] }).catch(() => ({ block: null }));
    if (d.block) { toast(d.why); return openBlock(d.block); }
    return finish();
  }

  function finish() {
    if (S.cur && S.stat.answered && !S.finished.some((x) => x.n === S.cur.n && x.answered === S.stat.answered)) S.finished.push({ n: S.cur.n, title: S.cur.title, ...S.stat });
    const rows = S.finished.filter((x) => x.answered);
    root.innerHTML = `<header class="sp-top"><b>Итог урока</b><span class="sp-sp"></span><button class="btn sm" data-c>Закрыть</button></header>
      <div class="sp-sum"><h2>Итог урока</h2>${rows.length ? `<table><thead><tr><th>Тема</th><th>Верно</th><th>Результат</th></tr></thead><tbody>${rows.map((x) => { const p = Math.round((x.correct / x.answered) * 100); return `<tr><td>${esc(x.title)}</td><td>${x.correct} из ${x.answered}</td><td><div class="sp-bar"><i class="${p >= 90 ? 'ok' : p >= 60 ? 'mid' : 'low'}" style="width:${Math.max(3, p)}%"></i></div> ${p}%</td></tr>`; }).join('')}</tbody></table>
        <p class="sp-muted">Все ответы записаны в профиль ученика. В следующий раз урок начнётся с разбора ошибок.</p>` : '<p class="sp-muted">Ответов в этом уроке не было.</p>'}
        ${S.mode === 'check' && rows.length ? '<div class="sp-row"><button class="btn primary" id="sp-go">Продолжить урок по слабым темам</button></div>' : ''}</div>`;
    root.querySelector('[data-c]').onclick = close;
    const go = root.querySelector('#sp-go');
    if (go) go.onclick = async () => { S.mode = 'topics'; S.finished = S.finished.slice(); S.done = []; S.rules = S.rules; try { const d = await post('next', { done: [], queue: [] }); if (d.block) openBlock(d.block); else toast('Слабых тем нет'); } catch (e) { toast(e.message); } };
  }

  function close() { if (root) root.remove(); root = null; document.body.classList.remove('lp-open'); }

  function suggestScreen(d) {
    root.innerHTML = `<header class="sp-top"><b>${esc(d.student)} · ${esc(d.grade)} класс</b><span class="sp-sp"></span><button class="btn sm" data-c>Закрыть</button></header>
      <div class="sp-sum"><h2>С чего начнём?</h2><div class="sp-opts">${d.options.map((o, k) => `<button class="sp-opt" data-k="${k}"><b>${esc(o.label)}</b><span>${esc(o.why)}</span></button>`).join('')}</div></div>`;
    root.querySelector('[data-c]').onclick = close;
    root.querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => run(d, d.options[Number(b.dataset.k)].blocks); });
  }

  function run(d, blocks) {
    S = { sid: S.sid, student: d.student, grade: d.grade, mode: d.mode === 'suggest' ? 'topics' : d.mode, rules: d.rules, queue: blocks.slice(), done: [], finished: [], results: new Map(), checkDone: 0, checkTotal: d.mode === 'check' ? blocks.length * 2 : 0, shown: new Set(), stat: { answered: 0, correct: 0 } };
    if (!S.queue.length) { toast('Темы не найдены в базе'); return close(); }
    openBlock(S.queue.shift());
  }

  async function start(studentId, topicsText = '') {
    S = { sid: studentId };
    root = document.createElement('div'); root.className = 'sp'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Урок');
    root.innerHTML = '<p class="sp-muted" style="padding:24px">Собираю урок…</p>';
    document.body.appendChild(root); document.body.classList.add('lp-open');
    try {
      const d = await post('start', { topics: topicsText });
      if (d.missing && d.missing.length) toast(`В базе нет тем: ${d.missing.join('; ')}. Добавьте их в «Учебной базе».`);
      if (d.examNote) toast(d.examNote);
      if (d.mode === 'suggest') return suggestScreen(d);
      run(d, d.blocks);
    } catch (e) { toast(e.message || 'Не удалось собрать урок'); close(); }
  }
  return { start };
}
