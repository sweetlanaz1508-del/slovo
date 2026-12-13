import { createSessionPlayer } from '/session-player.js';
const $ = (s) => document.querySelector(s);
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function toast(text) { const m = $('#u-msg'); if (m) m.textContent = text; const t = document.createElement('div'); t.className = 'toast'; t.textContent = text; document.body.appendChild(t); setTimeout(() => t.remove(), 4000); }
async function api(path, opt = {}) {
  const r = await fetch(path, { method: opt.method || 'GET', headers: opt.body ? { 'content-type': 'application/json' } : {}, body: opt.body ? JSON.stringify(opt.body) : undefined, credentials: 'same-origin' });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'Ошибка');
  return d;
}
const player = createSessionPlayer({ api, esc, toast, sessionBase: '/api/student/session', childMode: true });
(async () => {
  try {
    const s = await api('/api/student/session');
    if (!s.authorized) { $('#u-hi').innerHTML = 'Сначала войдите на <a href="/student">странице ученика</a>.'; return; }
    $('#u-hi').textContent = `${s.profile.fullName}, ${s.profile.grade} класс. Урок собирается по твоим ошибкам. Правило всегда перед глазами, пока тема не освоена.`;
    $('#u-go').hidden = false;
    $('#u-go').onclick = () => player.start(s.profile.id, '');
  } catch (e) { $('#u-hi').textContent = e.message; }
})();
