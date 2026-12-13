import { startClassroom } from '/classroom.js';
const $ = (s) => document.querySelector(s);
async function api(path, opt = {}) {
  const r = await fetch(path, { method: opt.method || 'GET', headers: opt.body ? { 'content-type': 'application/json' } : {}, body: opt.body ? JSON.stringify(opt.body) : undefined, credentials: 'same-origin' });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'Ошибка');
  return d;
}
(async () => {
  try {
    const s = await api('/api/student/session');
    if (!s.authorized) { $('#u-hi').innerHTML = 'Сначала войдите на <a href="/student">странице ученика</a>.'; return; }
    let h = { character: '', name: 'Учитель SLOVO' };
    try { h = await api('/api/student/tutor/history'); } catch { /* учитель по умолчанию */ }
    $('#u-hi').textContent = `${s.profile.fullName}, ${s.profile.grade} класс. Тебя ждёт ${h.name}. Урок собирается по твоим ошибкам.`;
    $('#u-go').hidden = false;
    $('#u-go').onclick = () => {
      const root = document.createElement('div'); document.body.innerHTML = ''; document.body.appendChild(root);
      startClassroom({ api, root, character: h.character, fallbackName: h.name }).start().catch((e) => { root.querySelector('#cr-bubble').textContent = e.message; });
    };
  } catch (e) { $('#u-hi').textContent = e.message; }
})();
