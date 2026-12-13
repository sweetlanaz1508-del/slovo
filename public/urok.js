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
let curTask = null;
const player = createSessionPlayer({ api, esc, toast, sessionBase: '/api/student/session', childMode: true, onItem: (t) => { curTask = t; } });
(async () => {
  try {
    const s = await api('/api/student/session');
    if (!s.authorized) { $('#u-hi').innerHTML = 'Сначала войдите на <a href="/student">странице ученика</a>.'; return; }
    $('#u-hi').textContent = `${s.profile.fullName}, ${s.profile.grade} класс. Урок собирается по твоим ошибкам. Правило всегда перед глазами, пока тема не освоена.`;
    $('#u-go').hidden = false;
    $('#u-go').onclick = () => player.start(s.profile.id, '');
    initChat();
  } catch (e) { $('#u-hi').textContent = e.message; }
})();

function add(role, text) { const d = document.createElement('div'); d.className = role === 'child' ? 'c' : 't'; d.textContent = text; $('#ch-log').appendChild(d); $('#ch-log').scrollTop = 1e9; }
async function initChat() {
  try {
    const h = await api('/api/student/tutor/history');
    $('#ch-name').textContent = h.name;
    if (!h.messages.length) add('teacher', h.hello); else h.messages.forEach((m) => add(m.role, m.text));
  } catch (e) { return; }
  $('#ch-btn').hidden = false;
  $('#ch-btn').onclick = () => { $('#ch').hidden = !$('#ch').hidden; if (!$('#ch').hidden) $('#ch-in').focus(); };
  $('#ch-f').onsubmit = async (e) => {
    e.preventDefault();
    const text = $('#ch-in').value.trim(); if (!text) return;
    $('#ch-in').value = ''; add('child', text);
    try { const r = await api('/api/student/tutor/message', { method: 'POST', body: { text, task: curTask } }); add('teacher', r.reply); }
    catch (err) { add('teacher', err.message || 'Не получилось ответить. Попробуй ещё раз.'); }
  };
}
