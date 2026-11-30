// Обратный таймер урока: время до конца запланированного занятия. Небольшая плашка, звука и всплывающих окон нет.
export function lessonTimer(host, { startsAt, durationMin }) {
  const start = new Date(startsAt).getTime();
  const end = start + (durationMin || 60) * 60000;
  const el = document.createElement('span');
  el.className = 'lt'; el.setAttribute('role', 'timer'); el.setAttribute('aria-live', 'off');
  host.appendChild(el);
  const f = (ms) => { const s = Math.floor(Math.abs(ms) / 1000); const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); const ss = s % 60; const p = (n) => String(n).padStart(2, '0'); return h ? `${h}:${p(m)}:${p(ss)}` : `${p(m)}:${p(ss)}`; };
  const paint = () => {
    if (!document.body.contains(el)) { clearInterval(t); return; }
    const now = Date.now();
    el.classList.remove('warn', 'over');
    if (now < start) el.innerHTML = `<small>до начала</small> ${f(start - now)}`;
    else if (now <= end) { el.innerHTML = `<small>осталось</small> ${f(end - now)}`; if (end - now < 5 * 60000) el.classList.add('warn'); }
    else { el.innerHTML = `<small>сверх плана</small> +${f(now - end)}`; el.classList.add('over'); }
  };
  const t = setInterval(paint, 1000); paint();
  return el;
}
