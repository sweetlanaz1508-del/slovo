// Кабинет ученика. Чужого доступа нет: всё через собственную сессию.

import { lessonTimer } from './lesson-timer.js';
import { createStudentCabinet } from './student-cabinet.js';
import { empty as mcEmpty } from './student-mascot.js';
import { icon } from './student-icons.js';

const app = document.getElementById('app');

const esc = (value) =>
  String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

const fmtDate = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
};
const fmtDateTime = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return `${d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })} · ${d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}`;
};
const fmtTime = (iso) =>
  iso ? new Date(iso).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) : '';

function pill(text, kind = '') {
  return `<span class="pill ${kind}">${esc(text)}</span>`;
}

function deadlineClass(iso) {
  if (!iso) return 'deadline';
  const diff = new Date(iso).getTime() - Date.now();
  return diff < 24 * 3600 * 1000 ? 'deadline soon' : 'deadline';
}

async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(path, {
    method,
    headers: body ? { 'content-type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    state.profile = null;
    paintLogin();
    throw new Error('Нужно войти');
  }
  if (!res.ok) throw new Error(data.error || 'Ошибка');
  return data;
}

const state = {
  topicKey: null,
  topicFilter: 'all',
  prefs: null,
  profile: null,
  tab: 'home',
  overview: null,
  assignment: null,
};

const cabinet = createStudentCabinet({ esc, api, pill, state, repaint: () => paintApp(), fmtDateTime, fmtDate });

/* ---------- Вход ---------- */

function paintLogin(error = '') {
  app.innerHTML = `
    <div class="login-body">
      <div class="login-card">
        <div class="brand-mark big" style="background:linear-gradient(135deg,#1f8a5f,#5fc79b)">С</div>
        <h1>Слово</h1>
        <p class="small">кабинет ученика</p>
        <div class="field">
          <label>Логин</label>
          <input class="input" id="lg-login" autocomplete="username" autocapitalize="none" />
        </div>
        <div class="field">
          <label>Пароль</label>
          <input class="input" id="lg-pass" type="password" autocomplete="current-password" />
        </div>
        ${error ? `<p class="login-error">${esc(error)}</p>` : ''}
        <button class="btn primary wide mt" id="lg-go">Войти</button>
        <p class="small mt">
          Есть код приглашения? <button class="btn sm" id="lg-invite" style="border:0;background:transparent;color:var(--accent);padding:0;min-height:0">Ввести код</button>
        </p>
      </div>
    </div>
  `;

  const go = async () => {
    const login = app.querySelector('#lg-login').value.trim();
    const password = app.querySelector('#lg-pass').value;
    if (!login || !password) return paintLogin('Заполните логин и пароль');
    try {
      const res = await api('/api/student/login', { method: 'POST', body: { login, password } });
      state.profile = res.profile;
      await paintApp();
    } catch (e) {
      paintLogin(e.message);
    }
  };
  app.querySelector('#lg-go').onclick = go;
  app.querySelector('#lg-pass').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') go();
  });
  app.querySelector('#lg-invite').onclick = paintInvite;
}

function paintInvite(error = '') {
  app.innerHTML = `
    <div class="login-body">
      <div class="login-card">
        <div class="brand-mark big" style="background:linear-gradient(135deg,#1f8a5f,#5fc79b)">С</div>
        <h1>Первый вход</h1>
        <p class="small">Введите код, который дала преподаватель</p>
        <div class="field">
          <label>Код приглашения</label>
          <input class="input" id="iv-code" autocapitalize="characters" autocomplete="off" />
        </div>
        ${error ? `<p class="login-error">${esc(error)}</p>` : ''}
        <button class="btn primary wide mt" id="iv-go">Продолжить</button>
        <button class="btn wide mt" id="iv-back">Назад</button>
      </div>
    </div>
  `;
  app.querySelector('#iv-back').onclick = () => paintLogin();
  app.querySelector('#iv-go').onclick = async () => {
    const code = app.querySelector('#iv-code').value.trim();
    if (!code) return paintInvite('Введите код');
    try {
      const res = await api('/api/student/login', { method: 'POST', body: { invite: code } });
      if (res.needsSetup) paintSetup(code);
      else {
        state.profile = res.profile;
        await paintApp();
      }
    } catch (e) {
      paintInvite(e.message);
    }
  };
}

function paintSetup(invite, error = '') {
  app.innerHTML = `
    <div class="login-body">
      <div class="login-card">
        <h1>Придумайте вход</h1>
        <p class="small">Это твои личные логин и пароль. Никому их не передавай.</p>
        <div class="field">
          <label>Логин</label>
          <input class="input" id="su-login" autocapitalize="none" autocomplete="username" placeholder="латиница, цифры, точка" />
        </div>
        <div class="field">
          <label>Пароль</label>
          <input class="input" id="su-pass" type="password" autocomplete="new-password" placeholder="не короче 6 символов" />
        </div>
        ${error ? `<p class="login-error">${esc(error)}</p>` : ''}
        <button class="btn primary wide mt" id="su-go">Сохранить и войти</button>
      </div>
    </div>
  `;
  app.querySelector('#su-go').onclick = async () => {
    const login = app.querySelector('#su-login').value.trim();
    const password = app.querySelector('#su-pass').value;
    if (!login || !password) return paintSetup(invite, 'Заполните оба поля');
    try {
      const res = await api('/api/student/setup', { method: 'POST', body: { invite, login, password } });
      state.profile = res.profile;
      await paintApp();
    } catch (e) {
      paintSetup(invite, e.message);
    }
  };
}

/* ---------- Кабинет ---------- */

let homeTick = null;
let roomTimer = null;
let roomOpen = false;

const firstName = (n) => String(n || '').trim().split(/\s+/)[0] || '';
const NAV = [['topics', 'Мои темы'], ['tasks', 'Домашняя работа'], ['progress', 'Мои результаты'], ['settings', 'Настройки']];

async function checkRoom() {
  const next = state.overview?.upcomingLessons?.[0];
  if (!next) { roomOpen = false; return; }
  try { const r = await api(`/api/student/lessons/${next.id}/video-room`); roomOpen = Boolean(r); } catch { roomOpen = false; }
  const btn = document.querySelector('#st-join');
  if (btn) setJoin(btn);
}
function setJoin(btn) {
  const next = state.overview?.upcomingLessons?.[0];
  btn.classList.toggle('on', roomOpen);
  btn.setAttribute('aria-disabled', roomOpen ? 'false' : 'true');
  btn.title = roomOpen ? 'Урок начался: подключиться' : next ? `Урок ещё не начат. Ближайший: ${fmtDateTime(next.startsAt)}` : 'Занятий пока нет';
  btn.querySelector('.j-sub').textContent = roomOpen ? 'урок идёт' : next ? 'преподаватель ещё не начал' : 'занятий нет';
}

async function paintApp() {
  if (!state.profile) {
    const session = await fetch('/api/student/session').then((r) => r.json()).catch(() => ({ authorized: false }));
    if (!session.authorized) return paintLogin();
    state.profile = session.profile;
  }
  state.overview = await fetch('/api/student/overview').then(async (r) => {
    if (r.status === 401) {
      state.profile = null;
      paintLogin();
      return null;
    }
    return r.json();
  });
  if (!state.overview) return;

  if (!state.prefs) await cabinet.loadPrefs();
  const p = state.profile;
  const o = state.overview;
  const next = o.upcomingLessons[0];
  const nextMore = o.upcomingLessons.slice(1, 3);
  const ageBand = p.grade <= 4 ? 'junior' : p.grade <= 8 ? 'middle' : 'senior';
  const DOCK = [['home', icon('home'), 'Главная'], ['topics', icon('topics'), 'Мои темы'], ['schedule', icon('schedule'), 'Занятия'], ['tasks', icon('tasks'), 'Домашняя работа'], ['progress', icon('progress'), 'Мои результаты'], ['settings', icon('settings'), 'Настройки']];
  app.innerHTML = `
    <div class="w" data-age="${ageBand}">
      <header class="w-top">
        <button class="w-brand" id="st-home" aria-label="На главную"><span class="w-logo">С</span><b>Слово</b></button>
        <div class="grow"></div>
        <div class="bell-wrap"><button class="w-round bell" id="st-bell" aria-label="Уведомления" aria-expanded="false">${icon("bell", 22)}<span class="bell-n" id="st-bell-n" hidden></span></button><div class="bell-pop" id="st-bell-pop" hidden></div></div>
        <button class="join-btn" id="st-join" type="button"><span class="j-ico" aria-hidden="true">${icon("video", 24)}</span><span class="j-txt"><b>Подключиться к уроку</b><small class="j-sub"></small></span></button>
        <button class="w-round w-out" id="st-out" aria-label="Выйти" title="Выйти">${icon("out", 22)}</button>
      </header>
      <main class="w-main" id="st-main"><div id="st-body"></div></main>
      <nav class="w-dock" aria-label="Разделы кабинета">
        ${DOCK.map(([k, ic, n]) => `<button class="w-dk ${state.tab === k || (state.tab === 'live' && k === 'home') ? 'active' : ''}" data-tab="${k}"><span class="w-ic" aria-hidden="true">${ic}${k === 'tasks' && o.openCount ? `<i class="w-cnt">${o.openCount}</i>` : ''}</span><span class="w-lb">${n}</span></button>`).join('')}
      </nav>
    </div>
  `;
  app.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.onclick = () => {
      state.tab = btn.dataset.tab;
      if (state.tab !== 'topics') state.topicKey = null;
      state.assignment = null;
      paintApp();
    };
  });
  app.querySelector('#st-home').onclick = () => { state.tab = 'home'; state.topicKey = null; state.assignment = null; paintApp(); };
  app.querySelector('#st-out').onclick = async () => {
    await fetch('/api/student/logout', { method: 'POST' });
    state.profile = null;
    paintLogin();
  };
  const jb = app.querySelector('#st-join');
  setJoin(jb);
  jb.onclick = () => {
    if (!roomOpen) { alert(next ? `Урок ещё не начат: преподаватель откроет его в ${fmtDateTime(next.startsAt)}. Кнопка станет активной, когда урок начнётся.` : 'Занятий пока нет.'); return; }
    state.tab = 'live'; paintApp();
  };
  clearInterval(roomTimer);
  checkRoom();
  roomTimer = setInterval(() => { if (!document.hidden) checkRoom(); }, 15000);

  // Уведомления
  const bell = app.querySelector('#st-bell'); const pop = app.querySelector('#st-bell-pop');
  api('/api/student/notices').then((n) => {
    const cnt = app.querySelector('#st-bell-n'); if (n.length) { cnt.textContent = n.length; cnt.hidden = false; }
    pop.innerHTML = n.length ? `<ul class="notice-list">${n.map((x) => `<li class="notice ${x.kind}">${esc(x.text)}</li>`).join('')}</ul>` : '<p class="small" style="margin:0">Новых уведомлений нет.</p>';
  }).catch(() => {});
  bell.onclick = () => { pop.hidden = !pop.hidden; bell.setAttribute('aria-expanded', String(!pop.hidden)); };

  const body = app.querySelector('#st-body');
  if (state.tab === 'home') paintHome(body);
  if (state.tab === 'schedule') import('/student-schedule.js').then((m) => m.paintSchedule(body, api, state));
  if (state.tab === 'tasks') paintTasks(body);
  if (state.tab === 'topics') cabinet.paintTopics(body);
  if (state.tab === 'progress') Promise.resolve(cabinet.paintProgress(body)).then(() => pinify(body));
  if (state.tab === 'settings') { paintSettings(body); setTimeout(() => pinify(body), 0); }
  if (state.tab === 'live') paintLive(body);
}

function paintHome(body) {
  const o = state.overview; const p = state.profile;
  const next = o.upcomingLessons[0];
  const h = new Date().getHours();
  const hello = h < 5 ? 'Доброй ночи' : h < 12 ? 'Доброе утро' : h < 18 ? 'Добрый день' : 'Добрый вечер';
  const open = o.assignments.filter((a) => a.status === 'published' || a.status === 'returned');
  const ring = (() => {
    if (!next) return '';
    const ms = Math.max(0, new Date(next.startsAt).getTime() - Date.now());
    const frac = Math.max(0.05, 1 - Math.min(ms, 3 * 86400000) / (3 * 86400000));
    const C = 2 * Math.PI * 52;
    return `<svg class="w-ring" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" class="rg-bg"/><circle cx="60" cy="60" r="52" class="rg-fg" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - frac)).toFixed(1)}"/></svg>`;
  })();
  const dueTxt = (a) => (a.dueAt ? 'до ' + esc(fmtDate(a.dueAt)) : 'без срока');
  body.innerHTML = `
    <section class="w-hello"><h1>${hello}, ${esc(firstName(p.fullName))}</h1><p>${p.grade} класс · Русский язык · преподаватель ${esc(p.teacherName)}</p></section>
    <div class="pins">
      <button class="pin pin-lesson" data-go="live-or-topics" type="button">
        <span class="pin-lab">Ближайший урок</span>
        ${next ? `<div class="pl-row"><div class="t-ring">${ring}<div class="t-ringtxt"><b id="next-until">${esc(cabinet.untilShort(next.startsAt))}</b><small>до урока</small></div></div>
          <div class="t-info"><div class="t-when">${esc(fmtDateTime(next.startsAt))}</div><div class="t-topic">${esc(next.topic || 'тема будет на занятии')}</div></div></div>
          ${o.upcomingLessons.length > 1 ? `<div class="t-more">Потом: ${o.upcomingLessons.slice(1, 3).map((l) => esc(fmtDateTime(l.startsAt))).join(' · ')}</div>` : ''}`
          : '<div class="pin-empty">Занятий пока нет. Когда преподаватель назначит урок, он появится здесь.</div>'}
      </button>
      <div class="pin pin-rule" id="hm-rule" hidden></div>
      <button class="pin pin-home" data-go="tasks" type="button">
        <div class="pin-in"><span class="pin-lab">Домашняя работа</span>
        ${open.length ? `<div class="t-num">${open.length}</div><ul class="t-list">${open.slice(0, 3).map((a) => `<li>${esc(a.title)}<small class="${deadlineClass(a.dueAt)}">${dueTxt(a)}</small></li>`).join('')}</ul>`
          : '<div class="pin-empty">Всё сделано. Можно отдыхать.</div>'}</div>
      </button>
      <button class="pin pin-road" data-go="topics" type="button"><span class="pin-lab">Моя дорога</span><div id="hm-road" class="t-road"><small>Загружаем…</small></div></button>
      <button class="pin pin-stars" data-go="progress" type="button"><div class="pin-in"><span class="pin-lab">Мои звёзды</span><div id="hm-stars" class="t-stars-in"><small>Считаем…</small></div></div></button>
      <div class="pin pin-notice"><span class="pin-lab">Важное</span><div id="hm-notices"></div></div>
      ${o.payment ? `<div class="pin pin-pay"><span class="pin-lab">Оплата занятий</span>${o.payment.rate ? `<p>Одно занятие: <b>${Number(o.payment.rate).toLocaleString('ru-RU')} ₽</b></p>` : ''}${o.payment.text ? `<p class="small" style="white-space:pre-wrap">${esc(o.payment.text)}</p>` : (o.payment.link || o.payment.qr) ? '' : '<p class="small">Преподаватель подскажет, как удобнее оплатить.</p>'}${o.payment.link ? `<a class="btn sm" href="${esc(o.payment.link)}" target="_blank" rel="noopener noreferrer">Открыть ссылку на оплату</a>` : ''}${o.payment.qr ? `<img src="${o.payment.qr}" alt="QR для оплаты" class="t-qr">` : ''}<p class="small">Платформа деньги не принимает: оплата идёт напрямую преподавателю.</p></div>` : ''}
    </div>`;
  api('/api/student/rule-of-day').then((r) => {
    const el = body.querySelector('#hm-rule');
    if (!r || !el) return;
    el.hidden = false;
    el.innerHTML = `<div class="pin-in"><span class="pr-glyph" aria-hidden="true">${esc(r.title.trim().charAt(0).toUpperCase())}</span><span class="pin-lab">Правило дня</span><h3>${esc(r.title)}</h3><p>${esc(r.text)}</p>${r.example ? `<p class="pr-ex">${esc(r.example)}</p>` : ''}${r.verified ? '' : '<small class="pr-note">Черновик: преподаватель ещё сверяет с учебником</small>'}</div>`;
  }).catch(() => {});
  cabinet.homeNotices(body.querySelector('#hm-notices'));
  body.querySelectorAll('[data-go]').forEach((b) => {
    b.onclick = () => {
      let t = b.dataset.go;
      if (t === 'live-or-topics') { if (roomOpen) t = 'live'; else return; }
      state.tab = t; state.topicKey = null; state.assignment = null; paintApp();
    };
  });
  cabinet.homeRoad(body.querySelector('#hm-road'));
  cabinet.homeStars(body.querySelector('#hm-stars'));
  clearInterval(homeTick);
  homeTick = setInterval(() => { const el = document.querySelector('#next-until'); if (el && next) el.textContent = cabinet.untilShort(next.startsAt); }, 30000);
}

/* Настройки: данные аккаунта и оформление отдельно от учебных разделов */
// Раскладывает блоки «sheet» страницы лентой карточек
function pinify(body) {
  const sheets = [...body.querySelectorAll(':scope > .sheet')];
  if (sheets.length < 2 || body.querySelector(':scope > .pins')) return;
  const wrap = document.createElement('div'); wrap.className = 'pins pins-2';
  sheets[0].before(wrap);
  sheets.forEach((x) => wrap.appendChild(x));
}
function paintSettings(body) {
  const p = state.profile;
  body.innerHTML = `
    <div class="sheet"><h3 style="margin-top:0">Аккаунт</h3>
      <p style="margin:0">${esc(p.fullName)}</p>
      <p class="small" style="margin:4px 0 0">${p.grade} класс · преподаватель ${esc(p.teacherName)}</p>
      <p class="small" style="margin:8px 0 0">Чтобы сменить пароль или логин, напишите преподавателю.</p>
    </div>
    <div id="st-look" class="mt"></div>`;
  cabinet.paintLook(body.querySelector('#st-look'));
}

/* Урок: видео и доска в одном рабочем пространстве */
async function paintLive(body) {
  body.innerHTML = `<div class="sheet"><h3 style="margin-top:0">Урок</h3><div id="hm-call"></div></div><div id="live-boards" class="mt"></div>`;
  const host = body.querySelector('#hm-call');
  const next = state.overview.upcomingLessons[0];
  if (!next) { host.innerHTML = '<p class="small">Занятий пока нет.</p>'; return; }
  host.innerHTML = '<p class="small" id="hm-wait">Подключаюсь…</p>';
  { const h3 = body.querySelector('.card h3'); if (h3 && next.startsAt) { const w = document.createElement('span'); w.style.cssText = 'float:right'; h3.appendChild(w); lessonTimer(w, next); } }
  await joinLesson(next.id, host);
  paintBoards(body.querySelector('#live-boards'));
}

function paintTasks(body) {
  const o = state.overview;
  if (state.assignment) return paintAssignment(body, state.assignment);

  const open = o.assignments.filter((a) => a.status === 'published' || a.status === 'returned');
  const done = o.assignments.filter((a) => a.status === 'submitted' || a.status === 'checked');

  body.innerHTML = `
    <section class="w-hello"><h1>Домашняя работа</h1><p>Здесь всё, что нужно сделать, и то, что ты уже сдал.</p></section>
    <div class="sheet">
      <h3>К выполнению</h3>
      <div id="tk-open"></div>
    </div>
    <div class="sheet">
      <h3>Сданные</h3>
      <div id="tk-done"></div>
    </div>
  `;
  const openBox = body.querySelector('#tk-open');
  openBox.innerHTML = open.length
    ? `<div class="list">${open
        .map(
          (a) => `<div class="row" data-open="${a.id}" style="cursor:pointer">
            <div class="row-main">
              <div class="row-title">${esc(a.title)}</div>
              <div class="${deadlineClass(a.dueAt)}">${a.dueAt ? `срок ${esc(fmtDateTime(a.dueAt))}` : 'без срока'}</div>
            </div>
            ${a.status === 'returned' ? pill('на доработку', 'danger') : pill('выдано', '')}
          </div>`,
        )
        .join('')}</div>`
    : mcEmpty('Заданий пока нет','Можно отдохнуть. Когда преподаватель что-то задаст, оно появится здесь.', 'sleep');

  const doneBox = body.querySelector('#tk-done');
  doneBox.innerHTML = done.length
    ? `<div class="list">${done
        .map(
          (a) => `<div class="row" data-open="${a.id}" style="cursor:pointer">
            <div class="row-main">
              <div class="row-title">${esc(a.title)}</div>
              <div class="row-sub">${a.lastScore !== null && a.lastScore !== undefined ? `оценка ${a.lastScore}` : a.status === 'checked' ? 'проверено' : 'на проверке'}</div>
            </div>
            ${pill(a.status === 'checked' ? 'проверено' : a.status === 'returned' ? 'на доработку' : 'сдано', a.status === 'checked' ? 'ok' : a.status === 'returned' ? 'danger' : 'warn')}
          </div>`,
        )
        .join('')}</div>`
    : mcEmpty('Здесь будут твои работы','Сдай первое задание — и оно окажется в этом списке.');

  body.querySelectorAll('[data-open]').forEach((el) => {
    el.onclick = () => {
      state.assignment = el.dataset.open;
      paintApp();
    };
  });
}

async function paintAssignment(body, assignmentId) {
  body.innerHTML = '<div class="empty">Загрузка…</div>';
  let a;
  try {
    a = await api(`/api/student/assignments/${assignmentId}`);
  } catch (e) {
    body.innerHTML = `<div class="empty">${esc(e.message)}</div>`;
    return;
  }
  const last = a.submissions[0];
  const canSubmit = a.status === 'published' || a.status === 'returned';

  body.innerHTML = `
    <button class="btn sm" id="as-back">← Назад</button>
    <div class="sheet">
      <h3>${esc(a.title)}</h3>
      ${a.dueAt ? `<div class="${deadlineClass(a.dueAt)}">срок ${esc(fmtDateTime(a.dueAt))}</div>` : ''}
      ${a.instructions ? `<p style="white-space:pre-wrap" class="mt">${esc(a.instructions)}</p>` : ''}
      ${a.material ? `<div class="sheet" style="background:#fcfbf8"><div class="small">Материал</div><div class="row-title">${esc(a.material.title)}</div>${a.material.body ? `<p class="small" style="white-space:pre-wrap">${esc(a.material.body)}</p>` : ''}${a.material.url ? `<a href="${esc(a.material.url)}" target="_blank" rel="noreferrer noopener">Открыть ссылку</a>` : ''}</div>` : ''}
      ${last && last.score !== null && last.score !== undefined ? `<p class="mt">${pill(`оценка ${last.score}`, 'ok')}</p>` : ''}
      ${last && last.comment ? `<div class="answer-text"><strong>Комментарий преподавателя</strong><br />${esc(last.comment)}</div>` : ''}
      ${last ? `<p class="small mt">Версия ${last.version} · ${esc(fmtDateTime(last.submittedAt))}</p>` : ''}
    </div>

    ${a.questions.length ? `
      <div class="sheet">
        <h3>Вопросы</h3>
        <div id="qu"></div>
      </div>` : ''}

    <div class="sheet">
      <h3>${canSubmit ? 'Ваш ответ' : a.status === 'checked' ? 'Ваша работа' : 'Ответ отправлен'}</h3>
      <p class="mt" style="margin-top:0">${pill({ published: 'ещё не отправлено', returned: 'вернули на доработку', submitted: 'отправлено, ждёт проверки', checked: 'проверено' }[a.status] || a.status, a.status === 'checked' ? 'ok' : a.status === 'submitted' ? 'warn' : 'muted')}</p>
      <textarea class="textarea" id="ans-text" placeholder="Напишите ответ здесь" ${canSubmit ? '' : 'disabled'}>${esc(last?.text || '')}</textarea>
      ${last?.files?.length ? `<div class="small mt">Прикреплено к последней отправке:</div><div class="att-list">${last.files.map((f) => `<a class="att" href="/api/student/files/${f.id}" target="_blank" rel="noopener">${f.isImage ? `<img src="/api/student/files/${f.id}" alt="${esc(f.name)}">` : '<span class="att-ico">📄</span>'}<span>${esc(f.name)}</span></a>`).join('')}</div>` : ''}
      ${canSubmit ? `<div class="att-pick mt">
          <label class="btn sm" for="att-file">Прикрепить файл или фото</label><input id="att-file" type="file" multiple accept="image/*,.pdf,.doc,.docx,.txt" hidden>
          <label class="btn sm" for="att-cam">Сфотографировать</label><input id="att-cam" type="file" accept="image/*" capture="environment" hidden>
        </div>
        <div class="att-list" id="att-prev" aria-live="polite"></div>
        <button class="btn primary wide mt" id="ans-send">Отправить</button>` : `<p class="small mt">${a.status === 'checked' ? 'Работа проверена. Если нужно что-то уточнить — напишите преподавателю.' : a.status === 'returned' ? 'Преподаватель вернул работу на доработку.' : 'Преподаватель проверит работу и вернёт комментарий.'}</p>`}
    </div>
  `;

  body.querySelector('#as-back').onclick = () => {
    state.assignment = null;
    paintApp();
  };

  if (a.questions.length) {
    const qu = body.querySelector('#qu');
    qu.innerHTML = a.questions
      .map(
        (q, i) => `<div style="margin-bottom:14px">
          <div style="font-weight:600;margin-bottom:6px">${i + 1}. ${esc(q.prompt)}</div>
          <input class="input" data-answer="${q.id}" placeholder="Ответ" ${canSubmit ? '' : 'disabled'} />
        </div>`,
      )
      .join('');
  }

  const files = [];
  const toData = (file) => new Promise((ok, no) => {
    const done = (data, mime, name) => ok({ name, mime, data, preview: data });
    if (file.type.startsWith('image/') && file.type !== 'image/gif') {
      const img = new Image(); const url = URL.createObjectURL(file);
      img.onload = () => {
        const k = Math.min(1, 1800 / Math.max(img.width, img.height));
        const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        done(c.toDataURL('image/jpeg', 0.82), 'image/jpeg', file.name.replace(/\.\w+$/, '') + '.jpg');
      };
      img.onerror = () => no(new Error('Не удалось открыть изображение'));
      img.src = url; return;
    }
    if (file.size > 4 * 1024 * 1024) return no(new Error('Файл больше 4 МБ'));
    const r = new FileReader(); r.onload = () => done(r.result, file.type, file.name); r.onerror = () => no(new Error('Не удалось прочитать файл')); r.readAsDataURL(file);
  });
  const drawPrev = () => {
    const box = body.querySelector('#att-prev'); if (!box) return;
    box.innerHTML = files.map((f, i) => `<div class="att">${f.mime.startsWith('image/') ? `<img src="${f.preview}" alt="">` : '<span class="att-ico">📄</span>'}<span>${esc(f.name)}</span><button class="btn sm" data-rm="${i}" aria-label="Убрать файл">✕</button></div>`).join('');
    box.querySelectorAll('[data-rm]').forEach((b) => { b.onclick = () => { files.splice(Number(b.dataset.rm), 1); drawPrev(); }; });
  };
  const addFiles = async (list) => {
    for (const file of list) {
      if (files.length >= 5) { alert('Можно прикрепить не больше 5 файлов'); break; }
      try { files.push(await toData(file)); } catch (e) { alert(e.message); }
    }
    drawPrev();
  };
  body.querySelector('#att-file')?.addEventListener('change', (e) => { addFiles([...e.target.files]); e.target.value = ''; });
  body.querySelector('#att-cam')?.addEventListener('change', (e) => { addFiles([...e.target.files]); e.target.value = ''; });

  const send = async () => {
    const text = body.querySelector('#ans-text').value.trim();
    const answers = [...body.querySelectorAll('[data-answer]')].map((el) => ({
      questionId: el.dataset.answer,
      answer: el.value.trim(),
    }));
    if (!text && !files.length && !answers.some((a2) => a2.answer)) return alert('Напишите ответ или прикрепите файл');
    try {
      const res = await api(`/api/student/assignments/${a.id}/submit`, { method: 'POST', body: { text, answers, files: files.map(({ name, data }) => ({ name, data })) } });
      state.assignment = null;
      await paintApp();
      if (res.autoChecked) alert('Отправлено. Автоматическая проверка выполнена, подробности покажет преподаватель.');
      else alert('Отправлено. Преподаватель проверит работу.');
    } catch (e) {
      alert(e.message);
    }
  };
  const sendBtn = body.querySelector('#ans-send');
  if (sendBtn) sendBtn.onclick = send;
}

function paintBoards(body) {
  const o = state.overview;
  body.innerHTML = `
    <div class="sheet">
      <h3>Доски</h3>
      <div id="bd-list"></div>
    </div>
    <div id="bd-view" class="mt"></div>
  `;
  const list = body.querySelector('#bd-list');
  list.innerHTML = o.boards.length
    ? `<div class="list">${o.boards
        .map(
          (b) => `<div class="row" data-board="${b.id}" style="cursor:pointer">
            <div class="row-main">
              <div class="row-title">${esc(b.title)}</div>
              <div class="row-sub">${b.lessonTopic ? esc(b.lessonTopic) : 'без занятия'} · ${esc(fmtDate(b.updatedAt))}</div>
            </div>
            <div class="row-actions"><button class="btn sm">Открыть</button></div>
          </div>`,
        )
        .join('')}</div>`
    : '<div class="small">Преподаватель ещё не открыл доски.</div>';

  list.querySelectorAll('[data-board]').forEach((el) => {
    el.onclick = async () => {
      const board = await api(`/api/student/boards/${el.dataset.board}`);
      const view = body.querySelector('#bd-view');
      view.innerHTML = `<div class="sheet"><h3>${esc(board.title)}</h3><div id="bd-root"></div>
        <p class="small mt">Можно дописывать и рисовать. Изменения сохраняются кнопкой.</p>
        <button class="btn primary mt" id="bd-save">Сохранить</button></div>`;
      const mod = await import('/board-canvas.js');
      const inst = mod.mountBoard(view.querySelector('#bd-root'), {
        data: board.data,
        onChange: () => {},
      });
      let revision = board.revision;
      view.querySelector('#bd-save').onclick = async () => {
        const res = await api(`/api/student/boards/${board.id}`, {
          method: 'PUT',
          body: { data: inst.getData(), expectedRevision: revision },
        });
        if (res.conflict) {
          alert('Доска обновилась. Показываю свежую версию.');
          inst.setData(res.board.data);
          revision = res.board.revision;
          return;
        }
        revision = res.board.revision;
        alert('Сохранено');
      };
      view.scrollIntoView({ behavior: 'smooth' });
    };
  });
}

paintApp().catch(() => paintLogin());

/* ---------- Видеоурок ученика ---------- */
let activeCall = null;

async function joinLesson(lessonId, host) {
  const btn = host.querySelector('#hm-join');
  if (btn) btn.disabled = true;
  try {
    const room = await api(`/api/student/lessons/${lessonId}/video-room`);
    if (!room) {
      host.insertAdjacentHTML('beforeend', '<p class="small" id="hm-wait">Преподаватель ещё не начал урок. Попробуйте через минуту.</p>');
      if (btn) btn.disabled = false;
      return;
    }
    const [{ SlovoVideoCall }, cfg] = await Promise.all([import('/video-call.js'), api('/api/student/video/config')]);
    await api(`/api/student/video/rooms/${room.id}/join`, { method: 'POST' });
    if (activeCall) { try { await activeCall.stop(); } catch { /* уже закрыт */ } }
    const call = new SlovoVideoCall({ role: 'student', roomId: room.id, iceServers: cfg.iceServers });
    activeCall = call;
    host.innerHTML = `<div class="video-box" id="vbox"><div class="video-note" id="vnote">Соединяюсь…</div></div>
      <div class="video-controls"><button class="btn sm" id="v-mic">Микрофон: вкл</button><button class="btn sm" id="v-cam">Камера: вкл</button><button class="btn sm danger" id="v-stop">Выйти</button></div>`;
    const vbox = host.querySelector('#vbox');
    call.addEventListener('remote-track', (e) => {
      let rv = vbox.querySelector('video.remote');
      if (!rv) { rv = document.createElement('video'); rv.className = 'remote'; rv.autoplay = true; rv.playsInline = true; vbox.prepend(rv); }
      rv.srcObject = e.detail.streams[0];
      vbox.querySelector('#vnote')?.remove();
    });
    call.addEventListener('connection-state', (e) => { const n = vbox.querySelector('#vnote'); if (n) n.textContent = e.detail === 'connected' ? '' : `Связь: ${e.detail}`; });
    call.addEventListener('remote-hangup', () => { const n = vbox.querySelector('#vnote'); if (n) n.textContent = 'Преподаватель завершил урок'; });
    call.addEventListener('error', (e) => { const n = vbox.querySelector('#vnote'); if (n) n.textContent = e.detail?.message || 'Ошибка видеосвязи'; });
    await call.start();
    const lv = document.createElement('video'); lv.className = 'local'; lv.muted = true; lv.autoplay = true; lv.playsInline = true; lv.srcObject = call.localStream; vbox.append(lv);
    const toggle = (kind, el) => {
      const tr = kind === 'audio' ? call.localStream?.getAudioTracks() : call.localStream?.getVideoTracks();
      if (!tr?.length) return;
      const on = !tr[0].enabled; tr.forEach((t) => { t.enabled = on; });
      el.textContent = `${kind === 'audio' ? 'Микрофон' : 'Камера'}: ${on ? 'вкл' : 'выкл'}`;
    };
    host.querySelector('#v-mic').onclick = (e) => toggle('audio', e.currentTarget);
    host.querySelector('#v-cam').onclick = (e) => toggle('video', e.currentTarget);
    host.querySelector('#v-stop').onclick = async () => { try { await call.stop(); } catch { /* закрыт */ } activeCall = null; paintApp(); };
  } catch (e) {
    host.insertAdjacentHTML('beforeend', `<p class="small" style="color:var(--red)">${esc(e.message)}</p>`);
    if (btn) btn.disabled = false;
  }
}
