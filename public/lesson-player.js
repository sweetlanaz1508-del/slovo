// Готовый урок: слайды сценария с настоящими правилами, памятками, графиком и упражнениями, которые можно проверять прямо на уроке.
export function createLessonPlayer(ctx) {
  const { api, esc, toast } = ctx;
  const ICON = {
    warmup: '<path d="M12 3v3M5.6 5.6l2.1 2.1M3 12h3M18.4 5.6l-2.1 2.1M21 12h-3M8 17a4 4 0 118 0v2H8z"/>',
    review: '<path d="M4 4v6h6M20 20v-6h-6M20 10a8 8 0 00-14-3M4 14a8 8 0 0014 3"/>',
    explain: '<path d="M4 5h7a3 3 0 013 3v11a2 2 0 00-2-2H4zM20 5h-7a3 3 0 00-3 3"/>',
    practice: '<path d="M4 20l4-1 11-11-3-3L5 16zM14 6l3 3"/>',
    transfer: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    reflection: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
    custom: '<circle cx="12" cy="12" r="8"/><path d="M9 12l2 2 4-4"/>',
  };
  const icon = (k) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k] || ICON.custom}</svg>`;
  const STEP = { review: 'Повторение', warmup: 'Разминка', explain: 'Разбор', practice: 'Практика', transfer: 'Перенос', reflection: 'Итог', custom: 'Этап' };
  const sentences = (t) => String(t || '').split(/(?<=[.!?])\s+/).filter(Boolean);
  const chips = (t) => String(t || '').split(/\s*[;]\s*|\s*,\s+(?=[^()]*(?:\(|$))/).map((x) => x.trim()).filter(Boolean).slice(0, 16);

  let root; let data; let idx = 0; const score = new Map();

  function memoHtml(m) {
    if (m.kind === 'table') return `<h2>${esc(m.title)}</h2>${m.intro ? `<p class="lp-lead">${esc(m.intro)}</p>` : ''}<div class="lp-scroll"><table class="lp-table"><thead><tr>${(m.head || []).map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${(m.rows || []).map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${m.tip ? `<p class="lp-tip">${esc(m.tip)}</p>` : ''}`;
    return `<h2>${esc(m.title)}</h2>${m.intro ? `<p class="lp-lead">${esc(m.intro)}</p>` : ''}<ol class="lp-steps">${(m.steps || []).map((x) => `<li>${esc(x.t || x.text || x.title || '')}${x.d ? `<span class="lp-ex">${esc(x.d)}</span>` : ''}${x.ex ? `<span class="lp-ex">${esc(x.ex)}</span>` : ''}</li>`).join('')}</ol>`;
  }

  function slideHtml(s, i) {
    const tag = s.stepKind ? `<div class="lp-tag">${icon(s.stepKind)}<span>${esc(STEP[s.stepKind] || 'Этап')} · ${esc(s.stepTitle)} · ${esc(s.minutes)} мин</span></div>` : '';
    if (s.type === 'title') return `<div class="lp-hero"><p class="lp-kicker">Занятие${s.grade ? ` · ${esc(s.grade)} класс` : ''} · ${esc(s.student)}</p><h1>${esc(s.objective)}</h1>
      <p class="lp-lead">${s.route.length} этапов · около ${esc(s.minutes)} минут</p>
      <ol class="lp-route">${s.route.map((r) => `<li style="--w:${Math.max(8, r.minutes)}">${icon(r.kind)}<b>${esc(r.title)}</b><span>${esc(r.minutes)} мин</span></li>`).join('')}</ol></div>`;
    if (s.type === 'chart') {
      const bars = s.bars;
      return `<div class="lp-body"><div class="lp-tag">${icon('review')}<span>Где ученик сейчас</span></div><h2>Точность по темам</h2>${bars.length
        ? `<div class="lp-chart" role="img" aria-label="Точность по темам">${bars.map((b) => `<div class="lp-bar"><span class="lp-bn">${esc(b.skill)}</span><div class="lp-bt"><i style="width:${Math.max(3, b.accuracy)}%" class="${b.accuracy >= 80 ? 'ok' : b.accuracy >= 50 ? 'mid' : 'low'}"></i></div><span class="lp-bv">${b.accuracy}% <small>(${b.attempts})</small></span></div>`).join('')}</div><p class="lp-note">Зелёный — освоено (от 80%), жёлтый — закрепляем, красный — нужна помощь. В скобках число попыток.</p>`
        : '<p class="lp-lead">Данных пока нет. После первых упражнений здесь появится график точности.</p>'}</div>`;
    }
    if (s.type === 'rule') {
      const ex = chips(s.example);
      return `<div class="lp-body">${tag}<h2>${esc(s.title)}</h2><div class="lp-cols"><ul class="lp-rule">${sentences(s.text).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        <div>${ex.length ? `<h3>Примеры</h3><div class="lp-chips">${ex.map((x) => `<span class="lp-chip">${esc(x)}</span>`).join('')}</div>` : ''}${s.trick ? `<div class="lp-trick"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 00-3 11v2h6v-2a6 6 0 00-3-11z"/></svg><div><b>Как запомнить</b><p>${esc(s.trick)}</p></div></div>` : ''}</div></div></div>`;
    }
    if (s.type === 'memo') return `<div class="lp-body">${tag}${memoHtml(s.memo)}</div>`;
    if (s.type === 'exercise') return `<div class="lp-body">${tag}<h2>${esc(s.title)}</h2><p class="lp-lead">${esc(s.instr)}</p>
      <div class="lp-items">${s.items.map((it, j) => `<div class="lp-item" data-j="${j}"><span class="lp-n">${j + 1}</span><span class="lp-t">${esc(it.text)}</span>
        ${it.mode === 'self' ? `<span class="lp-self"><button class="btn sm" data-show="${j}">Показать ответ</button><span class="lp-key" hidden>${esc(it.key)}</span></span>`
          : `<input class="input lp-in" data-j="${j}" aria-label="Ответ ${j + 1}" autocomplete="off" /><button class="btn sm primary" data-chk="${j}">Проверить</button><span class="lp-res" aria-live="polite"></span>`}</div>`).join('')}</div>
      <p class="lp-score" data-score></p></div>`;
    if (s.type === 'prompt') return `<div class="lp-body">${tag}<h2>${esc(s.stepTitle)}</h2><p class="lp-lead lp-big">${esc(s.text)}</p>${s.branch.ifStrong ? `<p class="lp-note">Если сильный: ${esc(s.branch.ifStrong)}</p>` : ''}${s.branch.ifWeak ? `<p class="lp-note">Если слабый: ${esc(s.branch.ifWeak)}</p>` : ''}</div>`;
    const done = [...score.values()].filter(Boolean).length;
    return `<div class="lp-hero"><h1>Урок пройден</h1><p class="lp-lead">Проверено ответов: ${score.size} · верно: ${done}</p><p class="lp-note">Закройте урок и отметьте этапы в сценарии: «Выполнено», «Частично» или «Пропустить».</p><button class="btn primary" data-close>Закрыть урок</button></div>`;
  }

  function paint() {
    const s = data.slides[idx];
    root.querySelector('.lp-stage').innerHTML = slideHtml(s, idx);
    root.querySelector('.lp-prog').innerHTML = data.slides.map((_, k) => `<i class="${k < idx ? 'done' : k === idx ? 'now' : ''}"></i>`).join('');
    root.querySelector('[data-prev]').disabled = idx === 0;
    root.querySelector('[data-next]').disabled = idx === data.slides.length - 1;
    root.querySelector('.lp-pos').textContent = `${idx + 1} из ${data.slides.length}`;
    const upScore = () => { const el = root.querySelector('[data-score]'); if (el) { const ok = [...root.querySelectorAll('.lp-item.ok')].length; const n = root.querySelectorAll('.lp-in').length; el.textContent = n ? `Верно: ${ok} из ${n}` : ''; } };
    root.querySelectorAll('[data-show]').forEach((b) => { b.onclick = () => { b.hidden = true; b.nextElementSibling.hidden = false; }; });
    root.querySelectorAll('[data-close]').forEach((b) => { b.onclick = close; });
    const check = async (j) => {
      const row = root.querySelector(`.lp-item[data-j="${j}"]`); const it = s.items[j]; const val = row.querySelector('.lp-in').value;
      if (!val.trim()) return;
      let ok = false;
      try { ok = (await api('/api/lesson/check', { method: 'POST', body: { key: it.key, answer: val } })).ok; } catch (e) { toast(e.message); return; }
      row.classList.toggle('ok', ok); row.classList.toggle('bad', !ok);
      row.querySelector('.lp-res').textContent = ok ? 'Верно' : `Нет. Ответ: ${it.key}`;
      score.set(`${idx}:${j}`, ok); upScore();
    };
    root.querySelectorAll('[data-chk]').forEach((b) => { b.onclick = () => check(Number(b.dataset.chk)); });
    root.querySelectorAll('.lp-in').forEach((inp) => { inp.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); check(Number(inp.dataset.j)); } e.stopPropagation(); }; });
    upScore();
  }

  const go = (d) => { const n = idx + d; if (n < 0 || n >= data.slides.length) return; idx = n; paint(); };
  const onKey = (e) => { if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); else if (e.key === 'Escape') close(); };
  function close() { document.removeEventListener('keydown', onKey); if (root) root.remove(); root = null; document.body.classList.remove('lp-open'); }

  async function open(planId) {
    try { data = await api(`/api/plans/${planId}/lesson`); } catch (e) { toast(e.message || 'Не удалось собрать урок'); return; }
    idx = 0; score.clear();
    root = document.createElement('div'); root.className = 'lp'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Урок');
    root.innerHTML = `<header class="lp-top"><div class="lp-prog" aria-hidden="true"></div><span class="lp-pos"></span><button class="btn sm" data-close aria-label="Закрыть урок">Закрыть</button></header>
      <main class="lp-stage"></main><footer class="lp-nav"><button class="btn" data-prev>← Назад</button><button class="btn primary" data-next>Дальше →</button></footer>`;
    document.body.appendChild(root); document.body.classList.add('lp-open');
    root.querySelector('[data-prev]').onclick = () => go(-1); root.querySelector('[data-next]').onclick = () => go(1);
    root.querySelector('.lp-top [data-close]').onclick = close;
    document.addEventListener('keydown', onKey);
    paint();
  }
  return { open };
}
