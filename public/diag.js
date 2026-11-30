// Страница ученика: урок-диагностика без регистрации. Ключей здесь нет — их не присылает сервер.
const token = location.pathname.split('/').filter(Boolean)[1] || '';
const api = `/api/student/diag/${encodeURIComponent(token)}`;
const $ = (s) => document.querySelector(s);
const app = $('#app');
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

let data = null;
let idx = 0;
let answers = {};
let dirty = {};
let selected = null; // выбранная карточка в «корзинках»
let timer = null;
let finished = false;

async function call(path, body) {
  const r = await fetch(api + path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : undefined);
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || r.statusText);
  return r.json();
}

function setAnswer(key, value) {
  answers[key] = value;
  dirty[key] = value;
  $('#saved').textContent = 'Сохраняю…';
  clearTimeout(timer);
  timer = setTimeout(flush, 350);
}
async function flush() {
  const send = dirty; dirty = {};
  try { const r = await call('/sync', { answers: send, slide: idx }); $('#saved').textContent = 'Сохранено'; applyTeacher(r); }
  catch { dirty = { ...send, ...dirty }; $('#saved').textContent = 'Нет связи — повторю'; }
}
function applyTeacher(r) {
  if (!r) return;
  if (r.status === 'finished' && !finished) { finished = true; render(); return; }
  if (r.follow && r.teacherSlide !== idx) { idx = r.teacherSlide; selected = null; render(); }
}

const slide = () => data.slides[idx];
const key = (p) => `${slide().id}.${p.id}`;

/* ---------- Виджеты ---------- */

function wSingle(p) {
  const cur = answers[key(p)];
  return `<div class="opts">${p.options.map((o) => `<button class="opt ${cur === o.id ? 'on' : ''}" data-act="single" data-p="${p.id}" data-v="${o.id}"><span class="k">${esc(o.id.length > 1 ? o.id[0] : o.id)}</span><span>${esc(o.text)}</span></button>`).join('')}</div>`;
}
function wMulti(p) {
  const cur = answers[key(p)] || [];
  return `<p class="hint">Можно выбрать несколько.</p><div class="opts">${p.options.map((o) => `<button class="opt ${cur.includes(o.id) ? 'on' : ''}" data-act="multi" data-p="${p.id}" data-v="${o.id}"><span class="k">${cur.includes(o.id) ? '✓' : ''}</span><span>${esc(o.text)}</span></button>`).join('')}</div>`;
}
function wSelect(p) {
  const cur = answers[key(p)] || {};
  return p.rows.map((r) => `<div class="row"><div class="lab">${esc(r.label)}</div><div class="chips">${r.options.map((o) => `<button class="chip ${cur[r.id] === o.id ? 'on' : ''}" data-act="select" data-p="${p.id}" data-r="${r.id}" data-v="${o.id}">${esc(o.text)}</button>`).join('')}</div></div>`).join('');
}
function wSort(p) {
  const cur = answers[key(p)] || {};
  const free = p.items.filter((i) => !cur[i.id]);
  const hint = free.length ? 'Нажми на слово, а потом на корзинку.' : 'Все слова разложены. Можно нажать на слово в корзинке, чтобы переложить.';
  return `<p class="hint">${hint}</p>
  <div class="chips">${free.map((i) => `<button class="chip ${selected === i.id ? 'sel' : ''}" data-act="pick" data-p="${p.id}" data-v="${i.id}">${esc(i.text)}</button>`).join('') || '<span class="muted">—</span>'}</div>
  <div class="baskets">${p.baskets.map((b) => `<div class="basket ${selected ? 'hot' : ''}" role="button" tabindex="0" data-act="drop" data-p="${p.id}" data-v="${b.id}"><h3>${esc(b.text)}</h3><div class="chips">${p.items.filter((i) => cur[i.id] === b.id).map((i) => `<button class="chip" data-act="back" data-p="${p.id}" data-v="${i.id}">${esc(i.text)}</button>`).join('')}</div></div>`).join('')}</div>`;
}
function wOrder(p) {
  const cur = answers[key(p)] || p.items.map((i) => i.id);
  const text = Object.fromEntries(p.items.map((i) => [i.id, i.text]));
  const touched = !!answers[key(p)];
  return `<p class="hint">Двигай предложения стрелками, пока не получится рассказ.${touched ? '' : ' Сейчас они перепутаны.'}</p>${cur.map((v, i) => `<div class="ord"><span class="n">${i + 1}</span><span class="t">${esc(text[v])}</span><button aria-label="Выше" data-act="up" data-p="${p.id}" data-i="${i}" ${i === 0 ? 'disabled' : ''}>↑</button><button aria-label="Ниже" data-act="down" data-p="${p.id}" data-i="${i}" ${i === cur.length - 1 ? 'disabled' : ''}>↓</button></div>`).join('')}${touched ? '' : `<button class="btn" data-act="confirm-order" data-p="${p.id}">Порядок верный</button>`}`;
}
function wRoles(p) {
  const cur = answers[key(p)] || {};
  return `<p class="hint">${esc(p.prompt)}</p><div class="words">${p.words.map((w) => `<button class="w ${cur[w.id] || ''}" data-act="role" data-p="${p.id}" data-v="${w.id}">${esc(w.text)}</button>`).join('')}</div>`;
}
function wCounts(p) {
  const cur = answers[key(p)] || {};
  return p.rows.map((r) => `<div class="row"><div class="lab">${esc(r.label)}</div><div class="step"><button aria-label="Меньше" data-act="dec" data-p="${p.id}" data-r="${r.id}">−</button><output>${cur[r.id] ?? '·'}</output><button aria-label="Больше" data-act="inc" data-p="${p.id}" data-r="${r.id}">+</button></div></div>`).join('');
}
function wText(p) {
  const cur = answers[key(p)] || {};
  return `<p class="hint">Впиши ответ. Заглавные буквы и ё не важны.</p>${p.rows.map((r) => `<div class="row"><label class="lab" for="t-${p.id}-${r.id}" style="min-width:min(260px,100%)">${esc(r.label)}</label><input class="tin" id="t-${p.id}-${r.id}" data-act="text" data-p="${p.id}" data-r="${r.id}" value="${esc(cur[r.id] ?? '')}" autocomplete="off" autocapitalize="off" spellcheck="false" /></div>`).join('')}`;
}
function wCommas(p) {
  const cur = answers[key(p)] || [];
  return `<div class="words">${p.words.map((w, i) => `<span class="wd">${esc(w)}</span>${i < p.words.length - 1 ? `<button class="gap ${cur.includes(i) ? 'on' : ''}" data-act="comma" data-p="${p.id}" data-v="${i}" aria-label="Запятая после слова ${esc(w)}">${cur.includes(i) ? ',' : ''}</button>` : '.'}`).join('')}</div>`;
}
const WIDGET = { text: wText, commas: wCommas, single: wSingle, multi: wMulti, select: wSelect, sort: wSort, order: wOrder, roles: wRoles, counts: wCounts };

/* ---------- Коллаж темы: слова и образы слайда ---------- */
const TONES = ['#e8edff', '#ffe9d6', '#e3f6ec', '#fde4ec', '#fff3c9', '#e6f1fb'];
const EMOJI = { 'Блок 1': '📖', 'Блок 2': '🔎', 'Блок 3': '🧩', 'Блок 4': '🔔', 'Дополнительно': '⭐' };
function collageWords(s) {
  if (s.collage?.length) return s.collage;
  const out = [];
  for (const p of s.parts || []) {
    for (const i of p.items || []) out.push(i.text);
    for (const r of p.rows || []) out.push(r.label);
    for (const w of p.words || []) out.push(typeof w === 'string' ? w : w.text);
    if (!p.items && !p.rows && !p.words) for (const o of p.options || []) out.push(o.text);
  }
  return out.filter((t) => typeof t === 'string' && t.length > 1 && t.length <= 16).slice(0, 7);
}
function collage(s) {
  if (s.kind === 'read' || s.kind === 'end') return '';
  const words = collageWords(s);
  if (!words.length) return '';
  const em = EMOJI[Object.keys(EMOJI).find((k) => s.block.startsWith(k))] || '✨';
  const tiles = words.map((w, i) => `<span class="tile" style="background:${TONES[i % TONES.length]};--r:${((i * 37) % 11) - 5}deg;--d:${i * 60}ms">${esc(w)}</span>`).join('');
  return `<div class="collage" aria-hidden="true"><span class="big-em">${em}</span>${tiles}</div>`;
}

/* ---------- Слайды ---------- */

function render() {
  const s = slide();
  const n = data.slides.length;
  $('#count').textContent = `${idx + 1} / ${n}`;
  $('#bar').style.width = `${((idx + 1) / n) * 100}%`;
  $('#prev').disabled = idx === 0 || finished;
  $('#next').textContent = idx === n - 1 ? 'Готово' : 'Дальше';
  $('#next').disabled = finished || idx === n - 1;
  if (finished) { app.innerHTML = `<div class="done"><div class="big">🌟</div><h1>Урок завершён!</h1><p class="muted">Молодец, ${esc(data.name)}! Можно закрывать страницу.</p></div>`; return; }
  let h = `<div class="kicker">${esc(s.block)}</div><h1>${esc(s.title)}</h1>`;
  h += collage(s);
  if (s.image && s.kind === 'intro') h += `<img class="hero" src="${esc(s.image)}" alt="" />`;
  if (s.kind === 'intro' || s.kind === 'end') h += `<div class="card task">${esc(s.text).replace(/\n/g, '<br>')}</div>`;
  if (s.task) h += `<div class="card task">${esc(s.task).replace(/\n/g, '<br>')}</div>`;
  if (s.kind === 'read') h += `${data.scans?.[s.id] ? `<div class="card"><img class="scan" src="${esc(data.scans[s.id])}" alt="Текст для чтения" /></div>` : s.story ? `<div class="card story">${s.story.map((t) => `<p>${esc(t)}</p>`).join('')}</div>` : '<div class="card">Учитель покажет текст на экране. Читай вслух, когда будешь готов.</div>'}<p class="hint">Прочитай вслух и придумай рассказу название.</p>`;
  if (s.reveal) h += `<div class="card reveal">${esc(s.reveal)}</div>`;
  if (s.kind === 'oral') {
    if (s.image) h += `<img class="hero" src="${esc(s.image)}" alt="" />`;
    h += `<div class="card">${s.oral.map((o, i) => `<div class="q"><b>${i + 1}</b><span>${esc(o.q)}</span></div>`).join('')}</div>`;
  }
  if (s.kind === 'retell' || s.kind === 'writing') h += `${s.hints?.length ? `<div class="card"><b>Постарайся:</b><ul>${s.hints.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}${wRetell(s)}`;
  if (s.parts?.length) for (const p of s.parts) h += `<div class="card">${p.type === 'roles' ? '' : `<p class="hint" style="margin-top:0">${esc(p.prompt)}</p>`}${p.type === 'roles' ? '' : ''}${WIDGET[p.type](p)}</div>`;
  if (s.kind !== 'oral' && s.kind !== 'writing' && s.oral?.length) h += `<div class="card"><b>Расскажи вслух:</b>${s.oral.map((o) => `<div class="q"><b>?</b><span>${esc(o.q)}</span></div>`).join('')}</div>`;
  app.innerHTML = h;
  window.scrollTo({ top: 0 });
}
function wRetell(s) {
  const nb = answers[`${s.id}.notebook`];
  const ph = answers[`${s.id}.photo`];
  return `<div class="card photo"><label class="check"><input type="checkbox" data-act="notebook" ${nb ? 'checked' : ''}/> Я написал(а) в тетради</label>
  <p class="hint">Сфотографируй работу, чтобы учитель её увидел.</p>
  <input type="file" accept="image/*" capture="environment" id="file" />${ph ? `<div><img src="${esc(ph)}" alt="Фото работы" /></div>` : ''}</div>`;
}

async function resize(file) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1100 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  let q = 0.8; let out = c.toDataURL('image/jpeg', q);
  while (out.length > 1_500_000 && q > 0.3) { q -= 0.1; out = c.toDataURL('image/jpeg', q); }
  return out;
}

/* ---------- События ---------- */

app.addEventListener('input', (e) => {
  const t = e.target;
  if (t.dataset?.act !== 'text') return;
  const p = slide().parts.find((x) => x.id === t.dataset.p);
  setAnswer(key(p), { ...(answers[key(p)] || {}), [t.dataset.r]: t.value });
});
app.addEventListener('change', async (e) => {
  const t = e.target;
  if (t.dataset.act === 'notebook') { setAnswer(`${slide().id}.notebook`, t.checked); }
  if (t.id === 'file' && t.files?.[0]) {
    try { setAnswer(`${slide().id}.photo`, await resize(t.files[0])); render(); } catch { $('#saved').textContent = 'Не удалось прочитать фото'; }
  }
});
app.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (!b || b.tagName === 'INPUT') return;
  const s = slide();
  const p = s.parts?.find((x) => x.id === b.dataset.p);
  const k = p ? key(p) : null;
  const v = b.dataset.v;
  switch (b.dataset.act) {
    case 'single': setAnswer(k, v); break;
    case 'multi': { const c = new Set(answers[k] || []); c.has(v) ? c.delete(v) : c.add(v); setAnswer(k, [...c]); break; }
    case 'select': setAnswer(k, { ...(answers[k] || {}), [b.dataset.r]: v }); break;
    case 'pick': selected = selected === v ? null : v; break;
    case 'drop': if (selected) { setAnswer(k, { ...(answers[k] || {}), [selected]: v }); selected = null; } break;
    case 'back': { const c = { ...(answers[k] || {}) }; delete c[v]; setAnswer(k, c); selected = v; break; }
    case 'up': case 'down': {
      const arr = [...(answers[k] || p.items.map((i) => i.id))]; const i = Number(b.dataset.i); const j = b.dataset.act === 'up' ? i - 1 : i + 1;
      [arr[i], arr[j]] = [arr[j], arr[i]]; setAnswer(k, arr); break; }
    case 'confirm-order': setAnswer(k, p.items.map((i) => i.id)); break;
    case 'role': { const c = { ...(answers[k] || {}) }; const next = { undefined: 'subject', subject: 'predicate', predicate: '' }[c[v]] ?? 'subject'; if (next) c[v] = next; else delete c[v]; setAnswer(k, c); break; }
    case 'comma': { const c = new Set(answers[k] || []); const i = Number(v); c.has(i) ? c.delete(i) : c.add(i); setAnswer(k, [...c]); break; }
    case 'inc': case 'dec': { const c = { ...(answers[k] || {}) }; const r = b.dataset.r; c[r] = Math.max(0, Math.min(30, (c[r] ?? 0) + (b.dataset.act === 'inc' ? 1 : -1))); setAnswer(k, c); break; }
    default: return;
  }
  render();
});
$('#prev').onclick = () => go(idx - 1);
$('#next').onclick = () => go(idx + 1);
function go(i) {
  if (i < 0 || i >= data.slides.length) return;
  idx = i; selected = null; render();
  call('/sync', { slide: idx }).then(applyTeacher).catch(() => {});
}

(async () => {
  try {
    data = await call('');
    answers = data.answers || {};
    $('#who').textContent = data.name ? `Привет, ${data.name}!` : 'Слово';
    finished = data.status === 'finished';
    if (data.follow) idx = data.teacherSlide;
    render();
    setInterval(() => { if (!Object.keys(dirty).length) call('/sync', {}).then(applyTeacher).catch(() => {}); }, 1500);
  } catch {
    app.innerHTML = '<div class="card"><h1>Ссылка не найдена</h1><p class="muted">Попроси учителя прислать новую ссылку.</p></div>';
    $('.nav').hidden = true;
  }
})();
