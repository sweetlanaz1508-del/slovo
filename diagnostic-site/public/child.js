const token = location.pathname.split('/').pop();
const app = document.getElementById('app');
let S = null, idx = 0, cur = {}, t0 = Date.now();
const FIRST2 = 'RU45-D-01'; // с этого задания начинается вторая часть
const partOf = it => (it.module === 'admission' ? 3 : it.area <= 'C' ? 1 : 2);
const FIRST3 = () => (S.items.find(i => i.module === 'admission') || {}).id;
const nParts = () => (S.goal === 'admission' ? 3 : 2);
const baseN = () => S.items.filter(i => i.tier === 'base').length;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const post = (u, b) => fetch('/api/c/' + token + u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }).then(r => r.json());

async function load() {
  const r = await fetch('/api/c/' + token);
  if (!r.ok) { app.innerHTML = '<div class="card"><h1>Ссылка не найдена</h1><p>Проверьте, что вы скопировали ссылку целиком, или напишите педагогу.</p></div>'; return; }
  S = await r.json();
  if (['submitted', 'reviewed', 'report_ready'].includes(S.status)) return done();
  if (!S.consent) return consent();
  const fu = S.items.findIndex(i => !S.answers[i.id]);
  if (fu === -1) return finish();
  idx = fu;
  if (idx === 0 && !Object.keys(S.answers).length) return intro();
  if (S.items[idx].tier === 'extended' && !S.items.some(i => i.tier === 'extended' && S.answers[i.id])) return extOffer();
  if (S.items[idx].id === FIRST2 && idx > 0) return partIntro(2);
  if (S.items[idx].id === FIRST3() && idx > 0) return partIntro(3);
  show();
}
function consent() {
  app.innerHTML = `<h1>Для взрослого</h1>
  <div class="card"><p><b>Что это.</b> Короткая диагностика русского языка для ребёнка, который заканчивает 4 класс. Это не контрольная и не экзамен: мы смотрим, какие умения ребёнок показывает сейчас и что стоит закрепить перед 5 классом.</p>
  <p><b>Чего это не делает.</b> Это не стандартизированный тест. Он не сравнивает ребёнка с нормой, не предсказывает отметки и ничего не говорит о способностях, внимании или характере.</p>
  <p><b>Какие данные мы собираем.</b> Только ответы на задания и время, которое ушло на каждое. Если ребёнок решит ответить голосом или написать от руки на экране, сохранится запись голоса или рисунок. Это необязательно; их видит только педагог. Имя, фамилию, школу и контакты ребёнка вводить не нужно, не пишите их и в ответах. Ответы видит только педагог, который проверяет работу.</p></div>
  <div class="card"><h3>Как помогать</h3>
  <p>Можно: прочитать инструкцию вслух, предложить сделать перерыв, поддержать словами «попробуй, как думаешь».</p>
  <p>Нельзя: подсказывать ответ, правило или проверочное слово, говорить «подумай ещё, там ошибка». Если подсказка всё же была, отметьте это в поле ниже. Это честно и не страшно.</p>
  <p>Если ребёнок говорит, что тему ещё не проходили, на экране есть кнопка «Мы это ещё не проходили». Такое задание не считается ошибкой.</p></div>
  <div class="card"><label class="chk"><input type="checkbox" id="ag"><span>Я родитель или законный представитель ребёнка. Я прочитал(а) описание выше и согласен(на) на обработку ответов ребёнка для составления отчёта.</span></label>
  <label for="cn" class="sm mu">Условия прохождения, если хотите (устал, был перерыв, помогала бабушка и т. п.). Без имён.</label>
  <textarea id="cn" maxlength="600" style="min-height:80px"></textarea>
  <div id="e"></div><p></p><button class="btn pri" id="go">Продолжить</button></div>`;
  document.getElementById('go').onclick = async () => {
    if (!document.getElementById('ag').checked) { document.getElementById('e').innerHTML = '<div class="err">Отметьте согласие, чтобы продолжить.</div>'; return; }
    await post('/consent', { agree: true, conditions: document.getElementById('cn').value });
    S.consent = true; intro();
  };
}
function intro() {
  app.innerHTML = `<h1>Сегодня мы — исследователи</h1>
  <div class="card"><p>Это не контрольная и не оценка. Мы смотрим, как ты читаешь, пишешь и думаешь о словах. Здесь можно ошибаться, переспрашивать и делать перерыв.</p>
  <p>Заданий немного, они разные: где-то нужно выбрать ответ, где-то вставить букву, где-то написать несколько слов.</p>
  <p>Если ты ещё не проходил такую тему, нажми «Мы это ещё не проходили». Это нормально.</p>
  <p><b>Работа в ${nParts() === 3 ? 'трёх' : 'двух'} частях.</b> Каждая занимает около ${nParts() === 3 ? '20–25' : '25'} минут. Лучше делать их в разные дни или с большим перерывом. После них будет необязательная письменная часть.</p><p class="mu sm">Остановиться можно в любой момент и вернуться по той же ссылке, ответы сохраняются сами.</p></div>
  <button class="btn pri" id="st">Начать</button>`;
  document.getElementById('st').onclick = () => { idx = 0; show(); };
}
function show() {
  const it = S.items[idx], total = S.items.length, area = S.areas.find(a => a.area === it.area);
  cur = { v: S.answers[it.id]?.v ?? null, collect: null };
  t0 = Date.now();
  let h = `<div class="prog"><b style="width:${Math.round((it.tier === 'extended' ? (idx - baseN()) / (total - baseN()) : idx / baseN()) * 100)}%"></b></div>
  <div class="meta"><span>${it.tier === 'extended' ? 'Письменная часть, по желанию' : 'Часть ' + partOf(it) + ' из ' + nParts() + ' · ' + (it.module === 'admission' ? 'для поступления' : esc(area.name))}</span><span>${it.tier === 'extended' ? idx + 1 - baseN() + ' из ' + (total - baseN()) : idx + 1 + ' из ' + baseN()}</span></div>`;
  if (it.area === 'A') h += `<div class="text">${esc(S.text)}</div>`;
  h += `<p class="mu">${esc(it.ui === 'commas' ? 'Поставь запятые в предложении.' : it.instruction)}</p>`;
  h += body(it);
  h += `<div id="e"></div><div class="row" style="margin-top:20px">
   ${idx > 0 ? '<button class="btn" id="bk">Назад</button>' : ''}<span class="sp"></span>
   <button class="btn pri" id="nx">${idx === total - 1 ? 'Закончить' : 'Дальше'}</button></div>
   <div class="row" style="margin-top:6px"><button class="skip" id="sk">Мы это ещё не проходили</button><span class="sp"></span><button class="skip" id="ps">Сделать перерыв</button></div>`;
  app.innerHTML = h; bind(it);
  window.scrollTo(0, 0);
}
function body(it) {
  const prev = cur.v;
  if (it.ui && W[it.ui]) return W[it.ui].html(it, prev);
  switch (it.kind) {
    case 'choice': return (it.stem ? `<div class="stem">${esc(it.stem)}</div>` : '') + `<div class="opts" role="radiogroup">${it.options.map(o => `<label class="opt ${prev === o.id ? 'sel' : ''}"><input type="radio" name="o" value="${o.id}" ${prev === o.id ? 'checked' : ''}><b>${o.id}</b><span>${esc(o.text)}</span></label>`).join('')}</div>`;
    case 'multi': return `<p class="hint">Можно выбрать несколько ответов.</p><div class="opts">${it.options.map(o => `<label class="opt ${(prev || []).includes(o.id) ? 'sel' : ''}"><input type="checkbox" name="o" value="${o.id}" ${(prev || []).includes(o.id) ? 'checked' : ''}><b>${o.id}</b><span>${esc(o.text)}</span></label>`).join('')}</div>`;
    case 'fill': return `<div class="parts">${it.parts.map((p, i) => `<div class="part"><span>${esc(p)}</span>${it.choices ? `<select data-i="${i}" aria-label="Ответ для ${esc(p)}"><option value="">выбери…</option>${it.choices.map(c => `<option ${prev?.[i] === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>` : `<input type="text" class="ltr" data-i="${i}" maxlength="${it.maxlen}" value="${esc(prev?.[i] || '')}" autocomplete="off" autocapitalize="none" aria-label="Буква для ${esc(p)}">`}</div>`).join('')}</div>`;
    case 'fields': return `<div class="stem">${esc(it.stem)}</div><div class="parts">${it.parts.map(p => `<div class="part"><span>${esc(p)}</span><input type="text" data-f="${esc(p)}" value="${esc(prev?.[p] || '')}" autocomplete="off"></div>`).join('')}</div>`;
    case 'line': return `<div class="stem">${esc(it.stem)}</div><textarea data-t style="min-height:90px" autocomplete="off">${esc(prev || '')}</textarea>`;
    case 'order': {
      const seq = Array.isArray(prev) ? prev : [];
      return `<p class="hint">Нажимай на предложения в нужном порядке. Нажми ещё раз, чтобы убрать.</p><div class="ord">${it.statements.map(s => { const n = s.match(/^(\d)\./)[1], pos = seq.indexOf(n); return `<label class="opt ${pos >= 0 ? 'sel' : ''}" data-n="${n}" tabindex="0"><b>${pos >= 0 ? pos + 1 : ''}</b><span>${esc(s.replace(/^\d\.\s*/, ''))}</span></label>`; }).join('')}</div>`;
    }
    default: return (it.stem ? `<div class="stem">${esc(it.stem)}</div>` : '') + `<textarea data-t placeholder="Пиши здесь. Можно коротко.">${esc(prev || '')}</textarea><p class="hint">Можно написать в тетради и ответить взрослому вслух, тогда он запишет твои слова сюда.</p>`;
  }
}
function bind(it) {
  const q = s => app.querySelector(s), qa = s => [...app.querySelectorAll(s)];
  if (it.ui && W[it.ui]) W[it.ui].bind(it, cur, app);
  else {
  if (it.kind === 'choice') qa('input[name=o]').forEach(i => i.onchange = () => { cur.v = i.value; qa('.opt').forEach(o => o.classList.toggle('sel', o.contains(i) && i.checked)); });
  if (it.kind === 'multi') qa('input[name=o]').forEach(i => i.onchange = () => { cur.v = qa('input[name=o]:checked').map(x => x.value); i.closest('.opt').classList.toggle('sel', i.checked); });
  if (it.kind === 'fill') qa('[data-i]').forEach(i => i.oninput = () => { cur.v = qa('[data-i]').map(x => x.value.trim()); });
  if (it.kind === 'fields') qa('[data-f]').forEach(i => i.oninput = () => { cur.v = Object.fromEntries(qa('[data-f]').map(x => [x.dataset.f, x.value.trim()])); });
  if (it.kind === 'line' || it.kind === 'textarea') q('[data-t]').oninput = e => { cur.v = e.target.value; };
  if (it.kind === 'order') {
    cur.v = Array.isArray(cur.v) ? cur.v : [];
    const tap = el => { const n = el.dataset.n, p = cur.v.indexOf(n); if (p >= 0) cur.v.splice(p, 1); else cur.v.push(n); qa('.ord .opt').forEach(o => { const k = cur.v.indexOf(o.dataset.n); o.classList.toggle('sel', k >= 0); o.querySelector('b').textContent = k >= 0 ? k + 1 : ''; }); };
    qa('.ord .opt').forEach(o => { o.onclick = e => { e.preventDefault(); tap(o); }; o.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(o); } }; });
  }
  }
  q('#nx').onclick = () => save(it, false);
  q('#sk').onclick = () => save(it, true);
  q('#ps').onclick = async () => { await persist(it, false, true); pause(); };
  const b = q('#bk'); if (b) b.onclick = async () => { await persist(it, false, true); idx--; show(); };
}
function empty(v, it) {
  if (v == null) return true;
  if (Array.isArray(v)) return v.length === 0 || (it.kind === 'order' && v.length < it.statements.length) || (it.kind === 'fill' && v.every(x => !x));
  if (typeof v === 'object') return Object.values(v).every(x => !x);
  return !String(v).trim();
}
async function persist(it, skip, silent) {
  if (!skip && cur.collect) cur.collect();
  const timeSec = Math.round((Date.now() - t0) / 1000); t0 = Date.now();
  if (!skip && empty(cur.v, it)) { if (silent) return; }
  if (!skip && empty(cur.v, it)) return;
  const r = await post('/answer', { itemId: it.id, v: cur.v, skip, timeSec });
  if (r.ok) S.answers[it.id] = skip ? { skip: true } : { v: cur.v };
}
async function save(it, skip) {
  if (!skip && cur.collect) cur.collect();
  if (!skip && empty(cur.v, it)) { document.getElementById('e').innerHTML = '<div class="err">Сначала ответь на задание. Если тему ещё не проходили, нажми «Мы это ещё не проходили».</div>'; return; }
  await persist(it, skip, false);
  if (idx < S.items.length - 1) {
    const next = S.items[idx + 1];
    idx++;
    if (next.id === FIRST2) return breakScreen(1, 2);
    if (next.id === FIRST3()) return breakScreen(2, 3);
    if (it.tier === 'base' && next.tier === 'extended') return extOffer();
    show();
  } else finish();
}
function extOffer() {
  const n = S.items.filter(i => i.tier === 'extended').length;
  app.innerHTML = `<h1>Основная часть готова</h1><div class="card"><p>Ты сделал все основные задания. Молодец!</p>
  <p><b>Письменная часть по желанию.</b> Ещё ${n} заданий: объяснить, написать, исправить текст. Ответ можно напечатать, сказать голосом или написать от руки на экране. Это необязательно.</p>
  <p class="mu sm">Эти задания проверяет педагог лично, это отдельная услуга. Если письменную часть пропустить, отчёт всё равно будет готов.</p></div>
  <div class="row"><button class="btn pri" id="ey">Сделать письменную часть</button><button class="btn" id="en">Отправить без неё</button></div>`;
  document.getElementById('ey').onclick = show;
  document.getElementById('en').onclick = () => { idx = S.items.length; finish(); };
};
function breakScreen(done, next) {
  app.innerHTML = `<h1>Часть ${done} готова</h1><div class="card"><p>Ты закончил часть ${done}. Молодец! Всё сохранено.</p><p>Следующую часть лучше сделать позже: сегодня вечером или в другой день. Откроешь ту же ссылку, и мы продолжим.</p>
  <p class="mu sm">Если силы ещё есть и взрослый согласен, можно продолжить сразу, но сначала сделайте перерыв хотя бы на 15 минут.</p></div>
  <div class="row"><button class="btn pri" id="l">Закончить на сегодня</button><button class="btn" id="c">Продолжить сразу</button></div>`;
  document.getElementById('c').onclick = () => partIntro(next); document.getElementById('l').onclick = pause;
}
function partIntro(n) {
  const t = n === 2 ? 'Здесь будут задания про части речи, предложения и твой собственный текст. Это тоже не контрольная.'
    : 'Эта часть про правила, которые нужны при поступлении в новую школу: окончания, «не» с глаголами, словарные слова и другие. Это тоже не контрольная.';
  app.innerHTML = `<h1>Часть ${n}</h1><div class="card"><p>${t}</p><p>Если тема ещё не проходилась, нажимай «Мы это ещё не проходили».</p></div><button class="btn pri" id="s2">Начать</button>`;
  document.getElementById('s2').onclick = show;
}
function pause() {
  app.innerHTML = `<h1>Перерыв</h1><div class="card"><p>Всё, что ты сделал, сохранено. Когда будешь готов, открой ту же ссылку, и мы продолжим с того же места.</p></div>`;
}
function finish() {
  app.innerHTML = `<h1>Последнее: подумай</h1><div class="card"><p>Что показалось самым лёгким? Где пришлось подумать дольше всего? Что хотелось бы потренировать ещё раз? Можно сказать вслух взрослому.</p>
  <p class="mu">Эта работа помогает увидеть, как ты читаешь, понимаешь текст и работаешь со словами. Это не проверка ума, характера или твоей ценности.</p></div>
  <button class="btn pri" id="sb">Отправить работу</button><div id="e"></div>`;
  document.getElementById('sb').onclick = async () => { const r = await post('/submit', {}); if (r.ok) { S.status = 'report_ready'; done(); } else document.getElementById('e').innerHTML = '<div class="err">' + esc(r.error || 'Не получилось отправить, попробуйте ещё раз') + '</div>'; };
}
function done() {
  app.innerHTML = `<h1>Работа отправлена</h1><div class="card"><p>Спасибо! Отчёт для взрослого готов. Родитель найдёт его по ссылке, которую прислал педагог. Закрыть страницу можно.</p></div>`;
}
load();
