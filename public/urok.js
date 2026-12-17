import { startClassroom } from '/classroom.js';
const $ = (s) => document.querySelector(s);
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
async function api(path, opt = {}) {
  const r = await fetch(path, { method: opt.method || 'GET', headers: opt.body ? { 'content-type': 'application/json' } : {}, body: opt.body ? JSON.stringify(opt.body) : undefined, credentials: 'same-origin' });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'Ошибка');
  return d;
}
let profile = null; let h = null;

function enter() {
  const root = document.createElement('div'); document.body.innerHTML = ''; document.body.appendChild(root);
  startClassroom({ api, root, character: h.character, fallbackName: h.name, persona: { hello: h.hello, lines: h.lines, palette: h.palette, voice: h.voice } })
    .start().catch((e) => { root.querySelector('#cr-bubble').textContent = e.message; });
}

function picker() {
  $('#u-pick').hidden = false; $('#u-go').hidden = true;
  $('#u-hi').textContent = 'Выбери учителя. Все они учат одному и тому же, а разговаривают по-разному. Потом можно сменить, и твои успехи сохранятся.';
  $('#u-cards').innerHTML = h.personas.map((p) => `<button type="button" class="pc" data-id="${esc(p.id)}" style="--c:${esc(p.palette?.o || '#3D6BFF')};--cd:${esc(p.palette?.od || '#1B2F9E')}"><i></i><b>${esc(p.name)}</b><span>${esc(p.card)}</span></button>`).join('');
  $('#u-cards').querySelectorAll('.pc').forEach((b) => {
    b.onclick = async () => {
      try { h = await api('/api/student/tutor/choose', { method: 'POST', body: { character: b.dataset.id } }); ready(); }
      catch (e) { $('#u-msg').textContent = e.message; }
    };
  });
}
function ready() {
  $('#u-pick').hidden = true;
  $('#u-hi').textContent = `${profile.fullName}, ${profile.grade} класс. Тебя ждёт ${h.name}. Урок собирается по твоим ошибкам.`;
  $('#u-go').hidden = false; $('#u-go').onclick = enter;
  $('#u-change').hidden = false; $('#u-change').onclick = picker;
}
(async () => {
  try {
    const s = await api('/api/student/session');
    if (!s.authorized) { $('#u-hi').innerHTML = 'Сначала войдите на <a href="/student">странице ученика</a>.'; return; }
    profile = s.profile;
    try { h = await api('/api/student/tutor/history'); } catch { h = { name: 'Учитель SLOVO', hello: '', character: '', lines: {}, palette: null, personas: [], chosen: true }; }
    if (!h.chosen && h.personas.length) picker(); else ready();
  } catch (e) { $('#u-hi').textContent = e.message; }
})();
