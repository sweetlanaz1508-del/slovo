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

  const PAL = [['#ffd6c9', '#ff7a59'], ['#d9e6ff', '#4d7cff'], ['#d8f2e3', '#2f9e6b'], ['#ffeec2', '#e0a31c'], ['#ead9ff', '#8b5cf6'], ['#ffd9ea', '#e0457b']];
  const hash = (t) => { let h = 7; for (const c of String(t)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  // Иллюстрация рисуется по названию: цветные пятна, крупная буква и значок этапа. У каждой карточки свой рисунок.
  function art(seed, kind, h = 150) {
    const n = hash(seed); const [bg, fg] = PAL[n % PAL.length]; const [bg2, fg2] = PAL[(n >>> 3) % PAL.length];
    const letter = (String(seed).match(/[А-Яа-яЁёA-Za-z]/) || ['С'])[0].toUpperCase();
    const r = (k, m) => ((n >>> k) % m);
    return `<svg class="lp-art" viewBox="0 0 400 ${h}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Иллюстрация" style="height:${h}px">
      <rect width="400" height="${h}" fill="${bg}"/>
      <circle cx="${60 + r(2, 80)}" cy="${h * 0.8}" r="${70 + r(5, 40)}" fill="${bg2}" opacity=".8"/>
      <circle cx="${300 + r(4, 70)}" cy="${20 + r(7, 40)}" r="${50 + r(9, 30)}" fill="${fg}" opacity=".22"/>
      <path d="M0 ${h - 30} Q100 ${h - 70 - r(3, 30)} 200 ${h - 30} T400 ${h - 40}V${h}H0z" fill="${fg2}" opacity=".25"/>
      <rect x="${230 + r(6, 40)}" y="${24 + r(8, 20)}" width="64" height="64" rx="18" fill="${fg}" opacity=".9" transform="rotate(${r(1, 25) - 12} 262 56)"/>
      <text x="${262 + r(6, 40) - 0}" y="${78 + r(8, 20)}" text-anchor="middle" font-size="46" font-weight="800" fill="#fff" font-family="Inter,sans-serif" transform="rotate(${r(1, 25) - 12} 262 56)">${esc(letter)}</text>
      <g transform="translate(34 ${h / 2 - 34}) scale(2.8)" fill="none" stroke="${fg}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICON[kind] || ICON.custom}</g>
      <circle cx="${150 + r(10, 60)}" cy="${30 + r(12, 30)}" r="5" fill="${fg}"/><circle cx="${190 + r(11, 50)}" cy="${h - 40}" r="8" fill="#fff" opacity=".8"/><path d="M${120 + r(13, 40)} 24l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" fill="#fff" opacity=".9"/></svg>`;
  }
  const TONE = { warmup: '#fde7cf', review: '#e3ecf9', explain: '#dff0e4', practice: '#f9e0e0', transfer: '#ebe3f7', reflection: '#f6efc9', custom: '#ece8e1' };
  const INK = { warmup: '#9a5410', review: '#2c5a99', explain: '#2d7046', practice: '#a53c3c', transfer: '#5f43a3', reflection: '#837016', custom: '#555' };
  const big = (t) => esc(t).replace(/_+/g, '<u>&nbsp;&nbsp;&nbsp;</u>');
  const cardHead = (seed, kind, label, h, word) => `<div class="lp-ill" style="background:${TONE[kind] || TONE.custom};color:${INK[kind] || INK.custom}"><span class="lp-lab">${esc(label)}</span><svg class="lp-corner" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[kind] || ICON.custom}</svg>${word ? `<div class="lp-word">${big(word)}</div>` : ''}</div>`;

  function cardHtml(s, i) {
    const kind = s.stepKind || 'custom';
    if (s.type === 'chart') {
      const bars = s.bars;
      return `<article class="lp-card lp-wide">${cardHead('График', 'review', 'Где ученик сейчас', 0, '')}<div class="lp-pad"><h2>Точность по темам</h2>${bars.length
        ? `<div class="lp-chart" role="img" aria-label="Точность по темам">${bars.map((b) => `<div class="lp-bar"><span class="lp-bn">${esc(b.skill)}</span><div class="lp-bt"><i style="width:${Math.max(3, b.accuracy)}%" class="${b.accuracy >= 80 ? 'ok' : b.accuracy >= 50 ? 'mid' : 'low'}"></i></div><span class="lp-bv">${b.accuracy}% <small>(${b.attempts})</small></span></div>`).join('')}</div><p class="lp-note">Зелёный — освоено (от 80%), жёлтый — закрепляем, красный — нужна помощь. В скобках число попыток.</p>`
        : '<p class="lp-lead">Данных пока нет. После первых упражнений здесь появится график точности.</p>'}</div></article>`;
    }
    if (s.type === 'rule') {
      const ex = chips(s.example);
      return `<article class="lp-card">${cardHead(s.title, kind, 'Правило', 0, ex[0])}<div class="lp-pad"><h2>${esc(s.title)}</h2><ul class="lp-rule">${sentences(s.text).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        ${ex.length ? `<div class="lp-chips">${ex.map((x) => `<span class="lp-chip">${esc(x)}</span>`).join('')}</div>` : ''}${s.trick ? `<div class="lp-trick"><b>Как запомнить</b><p>${esc(s.trick)}</p></div>` : ''}</div></article>`;
    }
    if (s.type === 'memo') return `<article class="lp-card lp-wide">${cardHead(s.memo.title, kind, 'Памятка', 0, '')}<div class="lp-pad">${memoHtml(s.memo)}</div></article>`;
    if (s.type === 'exercise') return `<article class="lp-card lp-ex-card" data-s="${i}">${cardHead(s.title, kind, 'Упражнение', 0, (s.items[0] || {}).text)}<div class="lp-pad"><h2>${esc(s.title)}</h2><p class="lp-lead">${esc(s.instr)}</p>
      <div class="lp-items">${s.items.map((it, j) => `<div class="lp-item" data-j="${j}"><span class="lp-n">${j + 1}</span><span class="lp-t">${esc(it.text)}</span>
        ${it.mode === 'self' ? `<span class="lp-self"><button class="btn sm" data-show="${j}">Показать ответ</button><span class="lp-key" hidden>${esc(it.key)}</span></span>`
          : `<input class="input lp-in" data-j="${j}" aria-label="Ответ ${j + 1}" autocomplete="off" /><button class="btn sm primary" data-chk="${j}">Проверить</button><span class="lp-res" aria-live="polite"></span>`}</div>`).join('')}</div>
      <p class="lp-score" data-score></p></div></article>`;
    if (s.type === 'prompt') return `<article class="lp-card">${cardHead(s.stepTitle, kind, 'Задание', 0, '')}<div class="lp-pad"><p class="lp-lead">${esc(s.text)}</p>${s.branch.ifStrong ? `<p class="lp-note"><b>Если ученик сильный:</b> ${esc(s.branch.ifStrong)}</p>` : ''}${s.branch.ifWeak ? `<p class="lp-note"><b>Если слабый:</b> ${esc(s.branch.ifWeak)}</p>` : ''}</div></article>`;
    return '';
  }

  function pageHtml() {
    const sl = data.slides; const title = sl.find((x) => x.type === 'title');
    let out = '';
    if (title) out += `<section class="lp-hero"><div class="lp-hero-t"><svg class="lp-corner" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" aria-hidden="true">${ICON.explain}</svg><p class="lp-kicker">Занятие${title.grade ? ` · ${esc(title.grade)} класс` : ''} · ${esc(title.student)}</p><h1>${esc(title.objective)}</h1><p class="lp-lead">${title.route.length} этапов · около ${esc(title.minutes)} минут</p>
      <ol class="lp-route">${title.route.map((r) => `<li>${icon(r.kind)}<b>${esc(r.title)}</b><span>${esc(r.minutes)} мин</span></li>`).join('')}</ol></div></section>`;
    let cur = null; let buf = '';
    const flush = () => { if (buf) out += `<div class="lp-grid">${buf}</div></section>`; buf = ''; };
    sl.forEach((s, i) => {
      if (s.type === 'title') return;
      if (s.type === 'finish') { flush(); cur = null; out += `<section class="lp-end"><h2>Урок пройден</h2><p class="lp-lead" data-total></p><p class="lp-note">Отметьте этапы в сценарии: «Выполнено», «Частично» или «Пропустить».</p><button class="btn primary" data-close>Закрыть урок</button></section>`; return; }
      if (s.type === 'chart') { out += `<section class="lp-sec"><div class="lp-grid">${cardHtml(s, i)}</div></section>`; return; }
      if (s.stepTitle !== cur) { flush(); cur = s.stepTitle; out += `<section class="lp-sec"><header class="lp-sh">${icon(s.stepKind)}<h2>${esc(STEP[s.stepKind] || 'Этап')}: ${esc(s.stepTitle)}</h2><span>${esc(s.minutes)} мин</span></header>`; }
      buf += cardHtml(s, i);
    });
    flush();
    return out;
  }

  function wire() {
    const total = () => { const el = root.querySelector('[data-total]'); if (el) el.textContent = `Проверено ответов: ${score.size} · верно: ${[...score.values()].filter(Boolean).length}`; };
    root.querySelectorAll('[data-show]').forEach((b) => { b.onclick = () => { b.hidden = true; b.nextElementSibling.hidden = false; }; });
    root.querySelectorAll('[data-close]').forEach((b) => { b.onclick = close; });
    root.querySelectorAll('.lp-ex-card').forEach((card) => {
      const i = Number(card.dataset.s); const s = data.slides[i];
      const upScore = () => { const el = card.querySelector('[data-score]'); const ok = card.querySelectorAll('.lp-item.ok').length; const n = card.querySelectorAll('.lp-in').length; el.textContent = n ? `Верно: ${ok} из ${n}` : ''; total(); };
      const check = async (j) => {
        const row = card.querySelector(`.lp-item[data-j="${j}"]`); const it = s.items[j]; const val = row.querySelector('.lp-in').value;
        if (!val.trim()) return;
        let ok = false;
        try { ok = (await api('/api/lesson/check', { method: 'POST', body: { key: it.key, answer: val } })).ok; } catch (e) { toast(e.message); return; }
        row.classList.toggle('ok', ok); row.classList.toggle('bad', !ok);
        row.querySelector('.lp-res').textContent = ok ? 'Верно' : `Нет. Ответ: ${it.key}`;
        score.set(`${i}:${j}`, ok); upScore();
      };
      card.querySelectorAll('[data-chk]').forEach((b) => { b.onclick = () => check(Number(b.dataset.chk)); });
      card.querySelectorAll('.lp-in').forEach((inp) => { inp.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); check(Number(inp.dataset.j)); } }; });
      upScore();
    });
    const st = root.querySelector('.lp-stage'); const bar = root.querySelector('.lp-prog i');
    st.onscroll = () => { bar.style.width = `${Math.round((st.scrollTop / Math.max(1, st.scrollHeight - st.clientHeight)) * 100)}%`; };
  }

  const onKey = (e) => { if (e.key === 'Escape') close(); };
  function close() { document.removeEventListener('keydown', onKey); if (root) root.remove(); root = null; document.body.classList.remove('lp-open'); }

  async function open(planId) {
    try { data = await api(`/api/plans/${planId}/lesson`); } catch (e) { toast(e.message || 'Не удалось собрать урок'); return; }
    score.clear();
    root = document.createElement('div'); root.className = 'lp'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Урок');
    root.innerHTML = `<header class="lp-top"><div class="lp-prog" aria-hidden="true"><i></i></div><button class="btn sm" data-close aria-label="Закрыть урок">Закрыть</button></header><main class="lp-stage">${pageHtml()}</main>`;
    document.body.appendChild(root); document.body.classList.add('lp-open');
    document.addEventListener('keydown', onKey);
    wire();
  }
  return { open };
}
