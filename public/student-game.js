// Главная ученика в стиле игры: профиль с уровнем, сцена с кнопкой урока, дорога-уровни, задания дня, медали.
import { icon } from './student-icons.js';

const LS = 'slovo-rule-read-';
const today = () => new Date().toISOString().slice(0, 10);
const readToday = () => { try { return localStorage.getItem(LS + today()) === '1'; } catch { return false; } };
const markRead = () => { try { localStorage.setItem(LS + today(), '1'); } catch { /* ok */ } };

const LOCK = '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
const BOOK = '<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5C7 4.500 9.500 5 12 7c2.500-2 5-2.500 8-1.500V18c-3-1-5.500-.500-8 1.500C9.500 17.500 7 17 4 18z"/><path d="M12 7v12.500"/></svg>';
const CHECK = '<svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.500 4.500 4.500L19 7.500"/></svg>';
const STAR = '<svg viewBox="0 0 24 24" width="18" height="18"><path d="m12 3 2.700 5.600 6.100.8-4.500 4.200 1.100 6L12 16.700 6.600 19.600l1.100-6L3.200 9.400l6.100-.8z" fill="currentColor"/></svg>';

const scene = () => `<svg class="gm-art" viewBox="0 0 1200 240" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <defs><linearGradient id="gs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc8ff"/><stop offset="1" stop-color="#d6f1ff"/></linearGradient></defs>
  <rect width="1200" height="240" fill="url(#gs)"/>
  <circle cx="900" cy="70" r="34" fill="#ffd54a"/><circle cx="900" cy="70" r="52" fill="#ffd54a" opacity=".25"/>
  <g class="gm-cloud" fill="#fff"><ellipse cx="420" cy="64" rx="52" ry="17"/><ellipse cx="456" cy="52" rx="32" ry="18"/><ellipse cx="392" cy="56" rx="26" ry="13"/></g>
  <g class="gm-cloud gm-c2" fill="#fff" opacity=".9"><ellipse cx="700" cy="40" rx="40" ry="13"/><ellipse cx="726" cy="32" rx="24" ry="13"/></g>
  <g class="gm-cloud gm-c2" fill="#fff" opacity=".85"><ellipse cx="1090" cy="108" rx="44" ry="14"/><ellipse cx="1116" cy="98" rx="26" ry="13"/></g>
  <path d="M0 190c140-60 260-60 400-12 140 48 260 6 400-26 140-30 280-16 400 22V240H0z" fill="#8fdc6a"/>
  <path d="M0 216c180-34 340-22 520 4 180 24 440 8 680-18V240H0z" fill="#5fc455"/>
</svg>`;

// Лёгкие игровые эффекты: конфетти, всплывающая подсказка, счётчик
function confetti(x, y) {
  const cols = ['#ffc933', '#35c76a', '#3d8bff', '#7a5cff', '#ff7a3d', '#ff5fa2'];
  const host = document.createElement('div'); host.className = 'gm-confetti'; document.body.appendChild(host);
  for (let i = 0; i < 26; i++) {
    const e = document.createElement('i');
    const a = Math.random() * Math.PI * 2; const d = 60 + Math.random() * 110;
    e.style.cssText = `left:${x}px;top:${y}px;background:${cols[i % cols.length]};--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d - 60}px;--r:${Math.random() * 540 - 270}deg`;
    host.appendChild(e);
  }
  setTimeout(() => host.remove(), 1300);
}
function bubble(text) {
  document.querySelector('.gm-tip')?.remove();
  const t = document.createElement('div'); t.className = 'gm-tip'; t.setAttribute('role', 'status'); t.textContent = text; document.body.appendChild(t);
  setTimeout(() => t.classList.add('out'), 2400); setTimeout(() => t.remove(), 2800);
}
function countUp(el, to) {
  const from = Number(el.textContent) || 0; if (from === to) { el.textContent = to; return; }
  const t0 = performance.now();
  const f = (t) => { const k = Math.min(1, (t - t0) / 700); el.textContent = Math.round(from + (to - from) * k); if (k < 1) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
function shake(el) { el.classList.remove('gm-shake'); void el.offsetWidth; el.classList.add('gm-shake'); }

export async function paintGameHome(body, c) {
  const { api, esc, o, p, next, open, roomOpen, go, cabinet, fmtDateTime } = c;
  const first = String(p.fullName || '').split(' ')[0] || 'друг';
  body.innerHTML = `
  <div class="gm">
    <section class="gm-hud">
      <div class="gm-ava" aria-hidden="true">${esc(first.charAt(0).toUpperCase())}<i id="gm-lvl">1</i></div>
      <div class="gm-who"><b>Привет, ${esc(first)}!</b><div class="gm-xp"><span id="gm-xpbar"></span></div><small id="gm-xptxt">${p.grade} класс · Русский язык</small></div>
      <button class="gm-chip" data-go="progress" type="button" aria-label="Мои звёзды"><span class="gm-ci gm-star">${STAR}</span><b id="gm-stars">0</b></button>
    </section>

    <section class="gm-scene">${scene()}
      <div class="gm-scene-in">
        ${next ? `<small>${roomOpen ? 'Урок идёт' : 'Следующий урок'}</small>
          <h2>${esc(next.topic || 'Тема скажет преподаватель')}</h2>
          <p>${esc(fmtDateTime(next.startsAt))}</p>
          <button class="gm-btn" id="gm-play" type="button" ${roomOpen ? '' : 'data-wait="1"'}>${roomOpen ? 'Войти в урок' : `Через <span id="next-until">${esc(cabinet.untilShort(next.startsAt))}</span>`}</button>`
        : `<small>Пока тихо</small><h2>Занятий пока нет</h2><p>Когда преподаватель назначит урок, он появится здесь.</p>`}
      </div>
    </section>

    <div class="gm-cols">
      <section class="gm-card gm-path">
        <h3>Дорога знаний</h3>
        <div id="gm-road" class="gm-road"><small class="gm-mute">Загружаем…</small></div>
      </section>

      <div class="gm-side">
        <section class="gm-card gm-quests">
          <h3>Задания дня <span id="gm-qcount" class="gm-pill">0/0</span></h3>
          <div class="gm-qbar"><span id="gm-qfill"></span></div>
          <ul id="gm-qlist" class="gm-qlist"></ul>
        </section>
        <section class="gm-card gm-medals">
          <h3>Медали <span id="gm-mcount" class="gm-pill">0</span></h3>
          <div id="gm-mlist" class="gm-mlist"></div>
        </section>
        <section class="gm-card gm-notices"><h3>Важное</h3><div id="hm-notices"></div></section>
      </div>
    </div>
  </div>`;

  const $ = (q) => body.querySelector(q);
  body.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => go(b.dataset.go); });
  const play = $('#gm-play');
  if (play) play.onclick = () => { if (!play.dataset.wait) { go('live'); return; } shake(play); bubble('Дверь откроется, когда преподаватель начнёт урок. Придёт сообщение.'); };
  const sc = $('.gm-scene');
  if (sc && matchMedia('(pointer:fine)').matches) sc.addEventListener('pointermove', (e) => { const r = sc.getBoundingClientRect(); const k = (e.clientX - r.left) / r.width - .5; sc.style.setProperty('--px', (k * 30).toFixed(1) + 'px'); });
  cabinet.homeNotices($('#hm-notices'));

  // Задания дня: настоящие — занятие сегодня, открытая домашняя работа, правило дня
  const quests = [];
  if (next && new Date(next.startsAt).toDateString() === new Date().toDateString()) quests.push({ t: `Занятие сегодня в ${new Date(next.startsAt).toTimeString().slice(0, 5)}`, done: false, tab: roomOpen ? 'live' : null });
  open.slice(0, 3).forEach((a) => quests.push({ t: `Домашняя работа: ${a.title}`, done: false, tab: 'tasks' }));
  const drawQuests = (rule) => {
    const list = rule ? [...quests, { t: `Прочитать правило дня: ${rule.title}`, done: readToday(), rule: true }] : quests;
    const done = list.filter((q) => q.done).length;
    $('#gm-qcount').textContent = `${done}/${list.length}`;
    $('#gm-qfill').style.width = list.length ? `${(done / list.length) * 100}%` : '0';
    $('#gm-qlist').innerHTML = list.length ? list.map((q, i) => `<li><button type="button" class="gm-q ${q.done ? 'done' : ''}" data-q="${i}"><span class="gm-qc">${q.done ? CHECK : ''}</span><span>${esc(q.t)}</span></button></li>`).join('') : '<li class="gm-mute">На сегодня заданий нет. Можно отдохнуть.</li>';
    $('#gm-qlist').querySelectorAll('[data-q]').forEach((b) => {
      b.onclick = () => {
        const q = list[Number(b.dataset.q)];
        if (q.rule) { if (!q.done) { const r = b.getBoundingClientRect(); markRead(); drawQuests(rule); confetti(r.left + 30, r.top + r.height / 2); bubble('Отлично! Правило дня прочитано'); } return; }
        if (q.tab) go(q.tab);
      };
    });
  };
  drawQuests(null);
  api('/api/student/rule-of-day').then((r) => {
    if (!r) return;
    drawQuests(r);
    const box = document.createElement('section');
    box.className = 'gm-card gm-rule';
    box.innerHTML = `<h3>Правило дня</h3><h4>${esc(r.title)}</h4><p>${esc(r.text)}</p>${r.example ? `<p class="gm-ex">${esc(r.example)}</p>` : ''}${r.verified ? '' : '<small class="gm-mute">Черновик: преподаватель ещё сверяет с учебником</small>'}`;
    const side = $('.gm-side'); if (side) side.prepend(box);
  }).catch(() => {});

  // Уровень, звёзды и медали из настоящих результатов
  api('/api/student/progress').then((pr) => {
    const n = (pr.lessons || 0) + (pr.checked || 0);
    const lvl = 1 + Math.floor(n / 5);
    $('#gm-lvl').textContent = lvl; countUp($('#gm-stars'), n);
    $('#gm-xpbar').style.width = `${((n % 5) / 5) * 100}%`;
    $('#gm-xptxt').textContent = `Уровень ${lvl} · до следующего ещё ${5 - (n % 5)} ★`;
    const got = pr.badges.filter((b) => b.earned);
    $('#gm-mcount').textContent = `${got.length}/${pr.badges.length}`;
    $('#gm-mlist').innerHTML = pr.badges.map((b, i) => `<button type="button" class="gm-medal ${b.earned ? 'on' : ''}" data-m="${i}" aria-label="${esc(b.title)}">${b.earned ? STAR : LOCK.replace(/width="30" height="30"/, 'width="20" height="20"')}</button>`).join('');
    $('#gm-mlist').querySelectorAll('[data-m]').forEach((m) => { m.onclick = () => { const b = pr.badges[Number(m.dataset.m)]; if (b.earned) { const r = m.getBoundingClientRect(); confetti(r.left + 20, r.top + 20); bubble(`Медаль «${b.title}» твоя!`); } else { shake(m); bubble(`${b.title}: ${b.hint}`); } }; });
  }).catch(() => {});

  // Дорога: настоящие темы ученика; текущая подсвечена, закрытые — с замком
  api('/api/student/topics').then((d) => {
    const box = $('#gm-road');
    if (!d.items.length) { box.innerHTML = '<p class="gm-mute">Дорога появится, когда преподаватель откроет темы для твоего класса.</p>'; return; }
    const items = d.items;
    let ci = items.findIndex((i) => i.status === 'learning'); if (ci < 0) ci = items.findIndex((i) => i.status === 'review'); if (ci < 0) ci = items.findIndex((i) => i.status === 'todo'); if (ci < 0) ci = items.length - 1;
    const from = Math.max(0, Math.min(ci - 1, items.length - 6)); const view = items.slice(from, from + 6);
    const W = 300; const step = 118;
    const pts = view.map((_, i) => ({ x: W / 2 + Math.sin((i + from) * 1.25) * 78, y: 52 + i * step }));
    const path = pts.map((q, i) => (i ? `C ${pts[i - 1].x} ${pts[i - 1].y + step / 2}, ${q.x} ${q.y - step / 2}, ${q.x} ${q.y}` : `M ${q.x} ${q.y}`)).join(' ');
    box.innerHTML = `<div class="gm-map" style="height:${view.length * step}px"><svg viewBox="0 0 ${W} ${view.length * step}" preserveAspectRatio="none" aria-hidden="true"><path d="${path}" /></svg>
      ${view.map((it, i) => {
        const st = it.status === 'done' ? 'done' : (from + i === ci ? 'now' : (it.status === 'todo' && from + i > ci ? 'lock' : 'open'));
        return `<button type="button" class="gm-node ${st}${pts[i].x > W / 2 - 4 ? ' fl' : ''}" data-t="${esc(it.key)}" style="left:${(pts[i].x / W) * 100}%;top:${pts[i].y}px" aria-label="${esc(it.name)}">${st === 'done' ? CHECK : st === 'lock' ? LOCK : BOOK}${st === 'now' ? '<em>Начать</em>' : ''}<span>${esc(it.name)}</span></button>`;
      }).join('')}</div>
      <button class="gm-all" data-go="topics" type="button">Все темы · ${items.length}</button>`;
    box.querySelectorAll('[data-t]').forEach((b) => {
      b.onclick = () => {
        if (b.classList.contains('lock')) { shake(b); bubble('Эта тема откроется после предыдущей'); return; }
        if (b.classList.contains('done')) { const r = b.getBoundingClientRect(); confetti(r.left + 40, r.top + 30); }
        go('topics', b.dataset.t);
      };
    });
    box.querySelector('[data-go]').onclick = () => go('topics');
  }).catch(() => { $('#gm-road').innerHTML = ''; });
}
