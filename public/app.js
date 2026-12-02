/* Слово — клиент платформы. Без сборки и зависимостей: ES-модуль + fetch. */

import { createScheduleViews } from './views-schedule.js';
import { createHomeView } from './views-home.js';
import { createSignalView } from './views-signal.js';
import { createWorkView } from './views-work.js';
import { levelLabel, levelPill, levelSelect } from './levels.js';
import { createDiagnosticView } from './views-diagnostic.js';
import { createCallsUi } from './calls-ui.js';
import { createAssignmentsView } from './views-assignments.js';
import { createBoardsView } from './views-boards.js';
import { createBackupsView } from './views-backups.js';
import { createIntellectView } from './views-intellect.js';
import { createAiView } from './views-ai.js';
import { createRoomView } from './views-room.js';
import { createMethodicView } from './views-methodic.js';
import { createMainView } from './views-main.js';
import { createBaseView } from './views-base.js';
import { createSettingsView } from './views-settings.js';

const state = {
  route: 'lessons',
  session: null,
  students: [],
  materials: [],
  lessons: [],
  routes: [],
  studentDetail: null,
  filters: { studentQuery: '', studentGrade: '', libraryKind: '', libraryQuery: '', librarySubject: 'all' },
  chat: [],
  calendar: null,
  assignTab: 'list',
  assignments: [],
};

const view = document.getElementById('view');

/* ---------- Утилиты ---------- */

const esc = (value) =>
  String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

const fmtDate = (iso, withTime = true) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  const date = d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
  if (!withTime) return date;
  return `${date} ${d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}`;
};

const fmtTime = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
};

const toLocalInput = (iso) => {
  const d = iso ? new Date(iso) : new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const GRADES = Array.from({ length: 9 }, (_, i) => i + 3);

const LESSON_STATUS = {
  planned: ['Запланировано', 'muted'],
  done: ['Проведено', 'ok'],
  cancelled: ['Отменено', 'danger'],
  moved: ['Перенесено', 'warn'],
};

const ATTENDANCE = {
  pending: ['—', 'muted'],
  present: ['Был', 'ok'],
  absent: ['Не был', 'danger'],
  late: ['Опоздал', 'warn'],
};

const MATERIAL_KINDS = {
  note: 'Заметка',
  lesson: 'Конспект занятия',
  exercise: 'Упражнение',
  test: 'Тест',
  link: 'Ссылка',
  book: 'Книга',
};

function toast(text) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = text;
  document.body.append(el);
  setTimeout(() => el.remove(), 2600);
}

async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(path, {
    method,
    headers: body ? { 'content-type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 401) {
    location.replace('/login.html');
    throw new Error('Нужен код доступа');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Ошибка запроса');
  return data;
}

function modal(title, bodyHtml, onMount) {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML = `<div class="modal"><h2>${esc(title)}</h2><div class="modal-body">${bodyHtml}</div></div>`;
  document.body.append(backdrop);
  const close = () => backdrop.remove();
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });
  const dialog = backdrop.querySelector('.modal');
  if (onMount) onMount(dialog, close);
  return { dialog, close };
}

function emptyState(text) {
  return `<div class="empty">${esc(text)}</div>`;
}

function pill(text, kind = '') {
  return `<span class="pill ${kind}">${esc(text)}</span>`;
}

/* ---------- Обзор ---------- */

/* ---------- Ученики ---------- */

async function renderStudents() {
  const params = new URLSearchParams();
  if (state.filters.studentQuery) params.set('q', state.filters.studentQuery);
  if (state.filters.studentGrade) params.set('grade', state.filters.studentGrade);
  const students = await api(`/api/students?${params}`);
  state.students = students;

  view.innerHTML = `
    <div class="page-head">
      <div>
        <h1 class="page-title">Ученики</h1>
        <p class="page-sub">карточки, диагностика и маршруты</p>
      </div>
      <button class="btn primary" id="add-student">Добавить ученика</button>
    </div>
    <div class="toolbar">
      <input class="input" id="f-q" placeholder="Поиск по имени, цели, заметке" value="${esc(state.filters.studentQuery)}" />
      <select class="select" id="f-grade">
        <option value="">Все классы</option>
        ${GRADES.map((g) => `<option value="${g}" ${String(g) === state.filters.studentGrade ? 'selected' : ''}>${g} класс</option>`).join('')}
      </select>
    </div>
    <div id="students-list"></div>
  `;

  const list = view.querySelector('#students-list');
  list.innerHTML = students.length
    ? `<div class="list">${students
        .map(
          (s) => `<div class="row" data-id="${s.id}">
            <div class="row-main">
              <div class="row-title">${esc(s.fullName)}</div>
              <div class="row-sub">${s.grade} класс${s.goals ? ` · ${esc(s.goals)}` : ''}</div>
            </div>
            ${pill(
              s.status === 'active' ? 'активен' : s.status === 'paused' ? 'пауза' : 'завершён',
              s.status === 'active' ? 'ok' : 'muted',
            )}
            <div class="row-actions"><button class="btn sm" data-open="${s.id}">Открыть</button></div>
          </div>`,
        )
        .join('')}</div>`
    : emptyState('Учеников пока нет. Добавьте первого — имя и класс достаточно.');

  list.querySelectorAll('[data-open]').forEach((btn) => {
    btn.onclick = () => renderStudentCard(btn.dataset.open);
  });

  const q = view.querySelector('#f-q');
  q.oninput = () => {
    state.filters.studentQuery = q.value;
    clearTimeout(q._t);
    q._t = setTimeout(renderStudents, 260);
  };
  const grade = view.querySelector('#f-grade');
  grade.onchange = () => {
    state.filters.studentGrade = grade.value;
    renderStudents();
  };
  view.querySelector('#add-student').onclick = () => openStudentDialog();
}

async function renderConnectBox(student, invite = null) {
  const box = view.querySelector('#connect-box'); if (!box) return;
  const c = await api(`/api/students/${student.id}/connection`);
  const tone = { connected: 'ok', invited: 'warn', waiting: 'warn', closed: 'muted', none: 'muted' }[c.state];
  box.innerHTML = `
    <div class="bs-chips" role="group" aria-label="Статус ученика">
      ${[['active', 'Продолжает занятия'], ['paused', 'Пауза'], ['finished', 'Завершил занятия']].map(([k, v]) => `<button class="btn sm ${c.status === k ? 'primary' : ''}" data-st="${k}">${v}</button>`).join('')}
    </div>
    <p class="small mt" style="margin:10px 0 0">${pill(c.text, tone)}${c.login ? ` · логин ${esc(c.login)}` : ''}${c.lastLoginAt ? ` · вход ${esc(fmtDate(c.lastLoginAt))}` : ''}</p>
    ${invite ? `<div class="mt"><p class="small" style="margin:0 0 6px">Автоматическая отправка пока не настроена. Скопируйте приглашение и отправьте ученику любым удобным способом:</p>
      <textarea class="input" id="inv-text" rows="4" readonly>${esc(invite.text)}</textarea>
      <button class="btn primary mt" id="inv-copy">Скопировать приглашение</button></div>` : (c.status === 'active' && c.state !== 'connected' ? '<button class="btn sm mt" id="inv-new">Выдать новое приглашение</button>' : '')}`;
  const setStatus = async (status) => {
    try {
      const r = await api(`/api/students/${student.id}/status`, { method: 'POST', body: { status } });
      toast(status === 'active' ? 'Готово: доступ открыт, приглашение подготовлено' : 'Статус сохранён');
      student.status = status; await renderConnectBox(student, r.invite);
    } catch (e) { toast(e.message); }
  };
  box.querySelectorAll('[data-st]').forEach((b) => { b.onclick = () => { if (b.dataset.st !== c.status) setStatus(b.dataset.st); }; });
  box.querySelector('#inv-new')?.addEventListener('click', async () => {
    try { const r = await api(`/api/students/${student.id}/reinvite`, { method: 'POST' }); await renderConnectBox(student, r.invite); } catch (e) { toast(e.message); }
  });
  box.querySelector('#inv-copy')?.addEventListener('click', async () => {
    const ta = box.querySelector('#inv-text');
    try { await navigator.clipboard.writeText(ta.value); toast('Скопировано'); } catch { ta.select(); toast('Выделено: нажмите Ctrl+C'); }
  });
}

async function renderMoneyBox(student) {
  const box = view.querySelector('#money-box'); if (!box) return;
  const [fin, abs] = await Promise.all([api('/api/finance').catch(() => null), api(`/api/absences?studentId=${student.id}`).catch(() => [])]);
  const m = fin?.students?.find((x) => x.studentId === student.id);
  const rub = (n) => `${Number(n || 0).toLocaleString('ru-RU')} ₽`;
  const pending = abs.filter((a) => a.makeup === 'needed').length;
  box.innerHTML = `
    <div class="grid two">
      <div><p class="small" style="margin:0 0 6px">Финансы</p>${m ? `<div>${m.rate ? `${rub(m.rate)} за занятие · ` : ''}проведено ${m.done}</div>
        <div><b>${m.debt ? `Долг ${rub(m.debt)}` : m.credit ? `Аванс ${rub(m.credit)}` : 'Всё оплачено'}</b></div>
        ${m.unpaid?.length ? `<ul class="small" style="margin:6px 0 0;padding-left:18px">${m.unpaid.slice(0, 5).map((u) => `<li>${esc(fmtDate(u.startsAt))} · ${esc(u.topic || 'занятие')}</li>`).join('')}</ul>` : ''}` : '<span class="small">Данных пока нет.</span>'}</div>
      <div><p class="small" style="margin:0 0 6px">Пропуски и отработки</p>${abs.length ? `<div>Записей: ${abs.length}${pending ? ` · ждут отработки: ${pending}` : ''}</div>
        <ul class="small" style="margin:6px 0 0;padding-left:18px">${abs.slice(0, 5).map((a) => `<li>${esc(fmtDate(a.originalStartsAt))} · ${esc({ cancelled: 'отмена', moved: 'перенос', missed: 'пропуск' }[a.kind] || a.kind)}</li>`).join('')}</ul>` : '<span class="small">Пропусков нет.</span>'}</div>
    </div>
    <button class="btn sm mt" id="money-more">Принять оплату, абонемент, отработки</button>`;
  box.querySelector('#money-more').onclick = () => { state.workTab = 'money'; navigate('work'); };
}

async function renderStudentCard(studentId) {
  const s = await api(`/api/students/${studentId}`);
  state.studentDetail = s;

  view.innerHTML = `
    <div class="page-head">
      <div>
        <button class="btn ghost sm" id="back">← Ученики</button>
        <h1 class="page-title" style="margin-top:8px">${esc(s.fullName)}</h1>
        <p class="page-sub">${s.grade} класс · статус: ${esc({ active: 'занимается', paused: 'пауза', finished: 'завершён' }[s.status] || s.status)}${s.guardianContact ? ` · ${esc(s.guardianContact)}` : ''}${s.defaultRate ? ` · ${esc(s.defaultRate)} ₽ за занятие` : ''}</p>
      </div>
      <div class="toolbar" style="margin:0">
        <button class="btn" id="to-diag">Провести диагностику-урок</button>
        <button class="btn" id="to-timeline">Динамика</button>
        <button class="btn" id="edit">Изменить</button>
        <button class="btn primary" id="add-diag">Новая диагностика</button>
      </div>
    </div>

    <div class="grid two">
      <div class="card">
        <h3>Цели и заметки</h3>
        <p class="small" style="margin:0 0 8px">Цель</p>
        <div>${s.goals ? esc(s.goals) : '<span class="small">не задана</span>'}</div>
        <p class="small" style="margin:16px 0 8px">Заметки</p>
        <div>${s.notes ? esc(s.notes) : '<span class="small">пусто</span>'}</div>
      </div>
      <div class="card">
        <h3>Индивидуальный маршрут</h3>
        <div id="routes-box"></div>
      </div>
    </div>

    <div class="grid two" style="margin-top:14px">
      <div class="card">
        <h3>Освоение навыков</h3>
        <div id="skills-box"><div class="small">Считаю…</div></div>
      </div>
      <div class="card">
        <h3>Сценарии занятий</h3>
        <div id="plans-box"><div class="small">Считаю…</div></div>
        <button class="btn sm mt" id="new-plan">Собрать сценарий</button>
      </div>
    </div>

    <div class="grid two" style="margin-top:14px">
      <div class="card">
        <h3>Диагностика</h3>
        <div id="diag-box"></div>
      </div>
      <div class="card">
        <h3>Последние занятия</h3>
        <div id="lessons-box"></div>
      </div>
    </div>

    <div class="card mt">
      <h3>Аналитика и рекомендации ИИ</h3>
      <div id="ai-box"><div class="small">Загружаю…</div></div>
    </div>
    <div id="call-box"></div>

    <div class="grid two" style="margin-top:14px">
      <div class="card">
        <h3>Подключение к кабинету</h3>
        <div id="connect-box"><div class="small">Проверяю…</div></div>
        <details class="mt"><summary class="small" style="cursor:pointer">Технические настройки доступа</summary><div id="account-box" style="margin-top:10px"><div class="small">Проверяю…</div></div></details>
      </div>
      <div class="card">
        <h3>Контакты и способы связи</h3>
        <div>${s.guardianContact ? esc(s.guardianContact).replace(/\n/g, '<br>') : '<span class="small">Телефон, почта и ссылки пока не указаны.</span>'}</div>
        <button class="btn sm mt" id="edit-contacts">Указать контакты</button>
      </div>
    </div>
    <div class="card mt">
      <h3>Пропуски, отработки и оплата</h3>
      <div id="money-box"><div class="small">Считаю…</div></div>
    </div>
  `;

  view.querySelector('#back').onclick = () => navigate('students');
  view.querySelector('#edit').onclick = () => openStudentDialog(s);
  view.querySelector('#to-timeline').onclick = () => workView.timelineDialog(s.id).catch((e) => toast(e.message));
  view.querySelector('#to-diag').onclick = () => { state.diagStudent = s.id; navigate('diagnostic'); };
  view.querySelector('#add-diag').onclick = () => openDiagnosticDialog(s.id);

  view.querySelector('#edit-contacts').onclick = () => openStudentDialog(s);
  renderConnectBox(s);
  renderMoneyBox(s);
  renderAccountBox(s);
  renderSkillsBox(s.id);
  renderPlansBox(s.id);
  callsUi.renderCallBox(s.id, view.querySelector('#call-box'));
  aiView.renderAiBox(s.id, view.querySelector('#ai-box'), () => renderPlansBox(s.id)).catch((e) => { view.querySelector('#ai-box').innerHTML = emptyState(e.message); });

  const routesBox = view.querySelector('#routes-box');
  if (!s.routes.length) {
    routesBox.innerHTML = `<div class="empty">Маршрута нет.<br /><button class="btn sm mt" id="new-route">Собрать маршрут</button></div>`;
    routesBox.querySelector('#new-route').onclick = () => openRouteDialog(s.id);
  } else {
    routesBox.innerHTML = s.routes
      .map(
        (r) => `<div style="margin-bottom:14px">
          <div style="display:flex;justify-content:space-between;gap:10px;align-items:center">
            <div class="row-title">${esc(r.title)}</div>
            <div class="small">${(r.steps || []).filter((x) => x.status === 'done').length} из ${(r.steps || []).length} шагов</div>
          </div>
          <div class="progress mt" style="margin:8px 0 10px"><span style="width:${r.progress}%"></span></div>
          <div class="steps">
            ${r.steps
              .map(
                (st) => `<div class="step ${st.status === 'done' ? 'done' : ''}">
                  <input type="checkbox" data-step="${st.id}" ${st.status === 'done' ? 'checked' : ''} />
                  <div style="flex:1">
                    <div class="step-title">${esc(st.title)}</div>
                    ${st.description ? `<div class="row-sub">${esc(st.description)}</div>` : ''}
                  </div>
                  ${st.skill ? pill(st.skill, 'muted') : ''}
                </div>`,
              )
              .join('')}
          </div>
          <button class="btn sm mt" data-add-step="${r.id}">Добавить шаг</button>
        </div>`,
      )
      .join('');
    routesBox.querySelectorAll('[data-step]').forEach((cb) => {
      cb.onchange = async () => {
        await api(`/api/steps/${cb.dataset.step}`, {
          method: 'PATCH',
          body: { status: cb.checked ? 'done' : 'todo' },
        });
        renderStudentCard(s.id);
      };
    });
    routesBox.querySelectorAll('[data-add-step]').forEach((btn) => {
      btn.onclick = () => openStepDialog(btn.dataset.addStep, s.id);
    });
  }

  const diagBox = view.querySelector('#diag-box');
  diagBox.innerHTML = s.diagnostics.length
    ? s.diagnostics
        .map(
          (d) => `<div class="row" style="align-items:flex-start">
            <div class="row-main">
              <div class="row-title">${esc(d.title)} ${pill(levelLabel(d.overall), levelPill(d.overall))}</div>
              <div class="row-sub">${esc(fmtDate(d.takenAt, false))}</div>
              <div class="mt small">${d.sections
                .map((sec) => `${esc(sec.skill || '—')}: ${levelLabel(sec.score)}`)
                .join(' · ')}</div>
              ${d.notes ? `<div class="small mt">${esc(d.notes)}</div>` : ''}
            </div>
          </div>`,
        )
        .join('')
    : emptyState('Диагностик нет.');

  const lessonsBox = view.querySelector('#lessons-box');
  lessonsBox.innerHTML = s.lessons.length
    ? `<div class="list">${s.lessons
        .map(
          (l) => `<div class="row">
            <div class="row-main">
              <div class="row-title">${esc(fmtDate(l.startsAt))}</div>
              <div class="row-sub">${esc(l.topic || 'тема не задана')}</div>
            </div>
            ${pill(LESSON_STATUS[l.status]?.[0] || l.status, LESSON_STATUS[l.status]?.[1] || '')}
          </div>`,
        )
        .join('')}</div>`
    : emptyState('Занятий не было.');
}

async function renderSkillsBox(studentId) {
  const box = view.querySelector('#skills-box');
  if (!box) return;
  box.innerHTML = await intellectView.skillProfileBlock(studentId);
  const add = box.querySelector('#pf-add');
  if (add) {
    add.onclick = () => intellectView.openAttemptDialog(studentId, () => renderSkillsBox(studentId));
  }
}

async function renderPlansBox(studentId) {
  const box = view.querySelector('#plans-box');
  if (!box) return;
  let plans = [];
  try {
    plans = await api(`/api/plans?studentId=${encodeURIComponent(studentId)}`);
  } catch {
    plans = [];
  }
  box.innerHTML = plans.length
    ? `<div class="list">${plans
        .slice(0, 5)
        .map(
          (p) => `<div class="row" style="cursor:pointer" data-plan="${p.id}">
            <div class="row-main">
              <div class="row-title">${esc(p.objective || 'без цели')}</div>
              <div class="row-sub">шагов ${p.steps.length} · ${esc(fmtDate(p.createdAt, false))}</div>
            </div>
            ${pill(p.status === 'finished' ? 'завершён' : p.status === 'approved' ? 'утверждён' : 'черновик', p.status === 'draft' ? 'muted' : 'ok')}
          </div>`,
        )
        .join('')}</div>`
    : emptyState('Сценариев нет. Соберите первый — он подстроится под профиль ученика.');
  box.querySelectorAll('[data-plan]').forEach((row) => {
    row.onclick = async () => {
      const plan = await api(`/api/plans/${row.dataset.plan}`);
      intellectView.renderPlan(plan);
    };
  });
  const btn = view.querySelector('#new-plan');
  if (btn) btn.onclick = () => intellectView.openPlanDialog(studentId, (plan) => intellectView.renderPlan(plan));
}

async function renderAccountBox(student) {
  const box = view.querySelector('#account-box');
  if (!box) return;

  let account = null;
  let sessions = [];
  try {
    account = await api(`/api/students/${student.id}/account`);
  } catch {
    account = null;
  }
  if (account) {
    try {
      sessions = await api(`/api/students/${student.id}/sessions`);
    } catch {
      sessions = [];
    }
  }

  if (!account) {
    box.innerHTML = `
      <p class="small" style="margin:0 0 10px">Ученик пока не может войти. Создайте логин и пароль — он войдёт на этом же адресе, что и вы.</p>
      <button class="btn primary" id="acc-create">Выдать доступ</button>
    `;
    box.querySelector('#acc-create').onclick = () => openAccountDialog(student);
    return;
  }

  const active = sessions.filter((x) => !x.revokedAt && new Date(x.expiresAt) > new Date());
  box.innerHTML = `
    <div class="row">
      <div class="row-main">
        <div class="row-title">${esc(account.login)}</div>
        <div class="row-sub">статус: ${account.status === 'active' ? 'активен' : 'заблокирован'}${account.lastLoginAt ? ` · последний вход ${esc(fmtDate(account.lastLoginAt))}` : ' · ещё не входил'}</div>
      </div>
      ${pill(active.length ? `сессий: ${active.length}` : 'нет сессий', active.length ? 'ok' : 'muted')}
    </div>
    <div class="toolbar mt">
      <button class="btn sm" id="acc-pass">Сменить пароль</button>
      <button class="btn sm" id="acc-invite">Приглашение</button>
      ${active.length ? '<button class="btn sm" id="acc-kick">Завершить сессии</button>' : ''}
      <button class="btn sm danger" id="acc-del">Забрать доступ</button>
    </div>
    <p class="small mt" style="margin-bottom:0">Логин для входа: <strong>${esc(account.login)}</strong>. Пароль знаете только вы и ученик — в базе хранится только его хеш.</p>
  `;
  box.querySelector('#acc-pass').onclick = () => openAccountDialog(student, account);
  box.querySelector('#acc-invite').onclick = async () => {
    try {
      const invite = await api(`/api/students/${student.id}/invites`, { method: 'POST' });
      modal(
        'Приглашение',
        `<p class="small">Одноразовый код для входа. Действует ограниченное время, после входа сгорает.</p>
         <div class="code-badge">${esc(invite.code)}</div>
         <p class="small mt">Передайте ученику код и логин <strong>${esc(account.login)}</strong>. Код в базе не хранится — только его хеш, поэтому показан один раз.</p>
         <div class="modal-actions"><button class="btn" id="inv-ok">Понятно</button></div>`,
        (dialog, close) => {
          dialog.querySelector('#inv-ok').onclick = close;
        },
      );
    } catch (e) {
      toast(e.message);
    }
  };
  const kick = box.querySelector('#acc-kick');
  if (kick) {
    kick.onclick = async () => {
      if (!confirm('Завершить все сессии ученика? Придётся войти заново.')) return;
      try {
        await api(`/api/students/${student.id}/sessions/revoke`, { method: 'POST' });
        toast('Сессии завершены');
        renderAccountBox(student);
      } catch (e) {
        toast(e.message);
      }
    };
  }
  box.querySelector('#acc-del').onclick = async () => {
    if (!confirm(`Забрать доступ у ${student.fullName}? Логин и пароль перестанут работать.`)) return;
    try {
      await api(`/api/students/${student.id}/account`, { method: 'DELETE' });
      toast('Доступ закрыт');
      renderAccountBox(student);
    } catch (e) {
      toast(e.message);
    }
  };
}

function openAccountDialog(student, account = null) {
  const isEdit = Boolean(account);
  const guess = loginGuess(student.fullName);
  const html = `
    <div class="field"><label>Логин</label>
      <input class="input" id="ac-login" value="${esc(account?.login || guess)}" autocomplete="off" />
      <p class="small" style="margin:6px 0 0">Латиница, цифры, точка, дефис. Подсказка уже подставлена — можно изменить.</p>
    </div>
    <div class="field"><label>${isEdit ? 'Новый пароль' : 'Пароль'}</label>
      <input class="input" id="ac-pass" type="text" placeholder="не короче 6 символов" autocomplete="off" />
    </div>
    <div class="modal-actions">
      <button class="btn" id="ac-cancel">Отмена</button>
      <button class="btn primary" id="ac-save">${isEdit ? 'Сменить пароль' : 'Выдать доступ'}</button>
    </div>
  `;
  modal(isEdit ? 'Доступ в кабинет' : 'Новый доступ', html, (dialog, close) => {
    dialog.querySelector('#ac-cancel').onclick = close;
    dialog.querySelector('#ac-save').onclick = async () => {
      const login = dialog.querySelector('#ac-login').value.trim();
      const password = dialog.querySelector('#ac-pass').value;
      if (!login) return toast('Укажите логин');
      if (password.length < 6) return toast('Пароль короче 6 символов не подойдёт');
      try {
        await api(`/api/students/${student.id}/account`, { method: 'PUT', body: { login, password } });
        close();
        toast(isEdit ? 'Пароль изменён' : 'Доступ выдан');
        renderAccountBox(student);
      } catch (e) {
        toast(e.message);
      }
    };
  });
}

/* Подсказка логина: кириллица → латиница, «Соколова Аня» → anya.sokolova */
const TRANSLIT = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i',
  й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't',
  у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '',
  э: 'e', ю: 'yu', я: 'ya',
};

function loginGuess(fullName) {
  const parts = String(fullName || '')
    .toLowerCase()
    .split(/\s+/)
    .map((word) =>
      word
        .split('')
        .map((ch) => (TRANSLIT[ch] !== undefined ? TRANSLIT[ch] : ch))
        .join('')
        .replace(/[^a-z0-9]/g, ''),
    )
    .filter(Boolean);
  if (!parts.length) return '';
  if (parts.length === 1) return parts[0].slice(0, 32);
  // Имя и фамилию в списке пишут в любом порядке, поэтому фамилию ищем по окончанию.
  const SURNAME = /(ov|ev|in|yn|ova|eva|ina|yna|skiy|sky|skaya|enko|uk|yuk|ich|ovich|ko|aya|iy)$/;
  const surnameIndex = parts.findIndex((p) => p.length > 3 && SURNAME.test(p));
  const guess =
    surnameIndex >= 0
      ? `${parts.find((_, i) => i !== surnameIndex)}.${parts[surnameIndex]}`
      : `${parts[0]}.${parts[1]}`;
  return guess.slice(0, 32);
}

function openStudentDialog(student = null, onDone = null) {
  const isEdit = Boolean(student);
  const html = `
    <div class="field"><label>Имя и фамилия</label><input class="input" id="s-name" value="${esc(student?.fullName || '')}" /></div>
    <div class="form-row">
      <div class="field"><label>Класс</label>
        <select class="select" id="s-grade">
          ${GRADES.map((g) => `<option value="${g}" ${student?.grade === g ? 'selected' : ''}>${g}</option>`).join('')}
        </select>
      </div>
      <div class="field"><label>Статус</label>
        <select class="select" id="s-status">
          <option value="active" ${student?.status === 'active' ? 'selected' : ''}>активен</option>
          <option value="paused" ${student?.status === 'paused' ? 'selected' : ''}>пауза</option>
          <option value="finished" ${student?.status === 'finished' ? 'selected' : ''}>завершён</option>
        </select>
      </div>
    </div>
    <div class="field"><label>Цель занятий</label><input class="input" id="s-goals" value="${esc(student?.goals || '')}" placeholder="например: ОГЭ на 4, подтянуть пунктуацию" /></div>
    <div class="field"><label>Стоимость одного занятия, ₽</label><input class="input" type="number" min="0" step="50" id="s-rate" value="${esc(student?.defaultRate ?? '')}" placeholder="например: 1500" />
      <p class="small" style="margin:6px 0 0">Подставляется в каждое новое занятие этого ученика. Старые занятия не пересчитываются. Оплата через платформу не проходит — это только учёт.</p></div>
    <div class="field"><label>Контакты и способы связи</label><textarea class="input" id="s-guardian" rows="3" placeholder="Телефон, электронная почта, мессенджер, ссылки; чьи это контакты (ученик или родитель)">${esc(student?.guardianContact || '')}</textarea></div>
    <div class="field"><label>Заметки</label><textarea class="textarea" id="s-notes">${esc(student?.notes || '')}</textarea></div>
    <div class="modal-actions">
      ${isEdit ? '<button class="btn danger" id="s-del">Удалить</button>' : ''}
      <button class="btn" id="s-cancel">Отмена</button>
      <button class="btn primary" id="s-save">${isEdit ? 'Сохранить' : 'Добавить'}</button>
    </div>
  `;
  modal(isEdit ? 'Карточка ученика' : 'Новый ученик', html, (dialog, close) => {
    dialog.querySelector('#s-cancel').onclick = close;
    dialog.querySelector('#s-save').onclick = async () => {
      const body = {
        fullName: dialog.querySelector('#s-name').value.trim(),
        grade: Number(dialog.querySelector('#s-grade').value),
        status: dialog.querySelector('#s-status').value,
        goals: dialog.querySelector('#s-goals').value.trim(),
        guardianContact: dialog.querySelector('#s-guardian').value.trim(),
        defaultRate: Number(dialog.querySelector('#s-rate').value) || 0,
        notes: dialog.querySelector('#s-notes').value.trim(),
      };
      if (!body.fullName) return toast('Укажите имя ученика');
      try {
        if (isEdit) await api(`/api/students/${student.id}`, { method: 'PATCH', body });
        else await api('/api/students', { method: 'POST', body });
        close();
        toast(isEdit ? 'Сохранено' : 'Ученик добавлен');
        if (onDone) { state.students = []; onDone(); return; }
        if (state.route === 'students') renderStudents();
        else navigate('students');
      } catch (e) {
        toast(e.message);
      }
    };
    const del = dialog.querySelector('#s-del');
    if (del) {
      del.onclick = async () => {
        if (!confirm('Удалить ученика вместе с диагностиками и маршрутами?')) return;
        await api(`/api/students/${student.id}`, { method: 'DELETE' });
        close();
        toast('Ученик удалён');
        navigate('students');
      };
    }
  });
}

function openDiagnosticDialog(studentId) {
  const skills = ['Орфография', 'Пунктуация', 'Синтаксис', 'Морфология', 'Речь и стиль', 'Литература', 'Читательская грамотность'];
  const html = `
    <div class="field"><label>Название среза</label><input class="input" id="d-title" value="Входная диагностика" /></div>
    <div class="field"><label>Дата</label><input class="input" type="datetime-local" id="d-date" value="${toLocalInput()}" /></div>
    <p class="small">Оценки по разделам, 0–100. Итог считается средним.</p>
    <div id="d-sections">
      ${skills
        .slice(0, 5)
        .map(
          (sk, i) => `<div class="form-row" data-sec>
            <div class="field"><label>Навык ${i + 1}</label><input class="input" data-skill value="${sk}" /></div>
            <div class="field"><label>Что получается</label>${levelSelect('hint')}</div>
          </div>`,
        )
        .join('')}
    </div>
    <button class="btn sm" id="d-more">Ещё раздел</button>
    <div class="field mt"><label>Комментарий</label><textarea class="textarea" id="d-notes" placeholder="Что заметили на срезе"></textarea></div>
    <div class="modal-actions">
      <button class="btn" id="d-cancel">Отмена</button>
      <button class="btn primary" id="d-save">Сохранить</button>
    </div>
  `;
  modal('Новая диагностика', html, (dialog, close) => {
    dialog.querySelector('#d-cancel').onclick = close;
    dialog.querySelector('#d-more').onclick = () => {
      const sec = document.createElement('div');
      sec.className = 'form-row';
      sec.dataset.sec = '';
      sec.innerHTML = `<div class="field"><label>Навык</label><input class="input" data-skill value="Навык" /></div>
        <div class="field"><label>Что получается</label>${levelSelect('hint')}</div>`;
      dialog.querySelector('#d-sections').append(sec);
    };
    dialog.querySelector('#d-save').onclick = async () => {
      const sections = [...dialog.querySelectorAll('[data-sec]')].map((row) => ({
        skill: row.querySelector('[data-skill]').value.trim(),
        score: Number(row.querySelector('[data-score]').value) || 0,
      }));
      try {
        await api(`/api/students/${studentId}/diagnostics`, {
          method: 'POST',
          body: {
            title: dialog.querySelector('#d-title').value.trim() || 'Диагностика',
            takenAt: new Date(dialog.querySelector('#d-date').value).toISOString(),
            sections,
            notes: dialog.querySelector('#d-notes').value.trim(),
          },
        });
        close();
        toast('Диагностика сохранена');
        renderStudentCard(studentId);
      } catch (e) {
        toast(e.message);
      }
    };
  });
}

function openRouteDialog(studentId) {
  const html = `
    <div class="field"><label>Название маршрута</label><input class="input" id="r-title" placeholder="например: Подтянуть пунктуацию к ОГЭ" /></div>
    <div class="field"><label>Цель</label><textarea class="textarea" id="r-goal" placeholder="Что должно измениться к концу маршрута"></textarea></div>
    <div class="field"><label>Шаги, по одному в строке</label><textarea class="textarea" id="r-steps" placeholder="Повторить правила обособленных членов&#10;Разобрать 10 заданий формата ОГЭ&#10;Написать изложение с самопроверкой"></textarea></div>
    <div class="modal-actions">
      <button class="btn" id="r-cancel">Отмена</button>
      <button class="btn primary" id="r-save">Создать</button>
    </div>
  `;
  modal('Новый маршрут', html, (dialog, close) => {
    dialog.querySelector('#r-cancel').onclick = close;
    dialog.querySelector('#r-save').onclick = async () => {
      const title = dialog.querySelector('#r-title').value.trim();
      if (!title) return toast('Укажите название');
      const steps = dialog
        .querySelector('#r-steps')
        .value.split('\n')
        .map((t) => t.trim())
        .filter(Boolean)
        .map((t) => ({ title: t }));
      try {
        await api(`/api/students/${studentId}/routes`, {
          method: 'POST',
          body: { title, goal: dialog.querySelector('#r-goal').value.trim(), steps },
        });
        close();
        toast('Маршрут создан');
        renderStudentCard(studentId);
      } catch (e) {
        toast(e.message);
      }
    };
  });
}

function openStepDialog(routeId, studentId) {
  const html = `
    <div class="field"><label>Шаг</label><input class="input" id="st-title" /></div>
    <div class="field"><label>Пояснение</label><textarea class="textarea" id="st-desc"></textarea></div>
    <div class="form-row">
      <div class="field"><label>Навык</label><input class="input" id="st-skill" placeholder="пунктуация" /></div>
      <div class="field"><label>Срок</label><input class="input" type="datetime-local" id="st-due" /></div>
    </div>
    <div class="modal-actions">
      <button class="btn" id="st-cancel">Отмена</button>
      <button class="btn primary" id="st-save">Добавить</button>
    </div>
  `;
  modal('Новый шаг маршрута', html, (dialog, close) => {
    dialog.querySelector('#st-cancel').onclick = close;
    dialog.querySelector('#st-save').onclick = async () => {
      const title = dialog.querySelector('#st-title').value.trim();
      if (!title) return toast('Укажите шаг');
      const due = dialog.querySelector('#st-due').value;
      await api(`/api/routes/${routeId}/steps`, {
        method: 'POST',
        body: {
          title,
          description: dialog.querySelector('#st-desc').value.trim(),
          skill: dialog.querySelector('#st-skill').value.trim(),
          dueAt: due ? new Date(due).toISOString() : null,
        },
      });
      close();
      toast('Шаг добавлен');
      renderStudentCard(studentId);
    };
  });
}

/* ---------- Занятия ---------- */

async function renderLessons() {
  const lessons = await api('/api/lessons');
  state.lessons = lessons;
  const nowMs = Date.now();

  const upcoming = lessons.filter((l) => new Date(l.startsAt).getTime() >= nowMs);
  const past = lessons.filter((l) => new Date(l.startsAt).getTime() < nowMs).reverse();

  view.innerHTML = `
    <div class="page-head">
      <div>
        <h1 class="page-title">Занятия</h1>
        <p class="page-sub">расписание, посещаемость, оплата</p>
      </div>
      <button class="btn primary" id="add-lesson">Запланировать занятие</button>
    </div>
    <div class="card">
      <h3>Предстоящие</h3>
      <div id="up"></div>
    </div>
    <div class="card mt">
      <h3>Прошедшие</h3>
      <div id="past"></div>
    </div>
  `;

  const renderRow = (l) => `
    <div class="row">
      <div style="min-width:96px">
        <div style="font-weight:650">${esc(fmtDate(l.startsAt, false))}</div>
        <div class="row-sub">${esc(fmtTime(l.startsAt))} · ${l.durationMin} мин</div>
      </div>
      <div class="row-main">
        <div class="row-title">${esc(l.studentName || 'Без ученика')}${l.grade ? ` · ${l.grade} класс` : ''}</div>
        <div class="row-sub">${esc(l.topic || 'тема не задана')}</div>
      </div>
      ${pill(LESSON_STATUS[l.status]?.[0] || l.status, LESSON_STATUS[l.status]?.[1] || '')}
      ${pill(ATTENDANCE[l.attendance]?.[0] || '—', ATTENDANCE[l.attendance]?.[1] || 'muted')}
      <div class="row-actions">
        <button class="btn sm primary" data-room="${l.id}">Начать урок</button>
        ${l.meetingUrl ? `<a class="btn sm" href="${esc(l.meetingUrl)}" target="_blank" rel="noopener">Внешняя ссылка</a>` : ''}
        <button class="btn sm" data-edit="${l.id}">Изменить</button>
      </div>
    </div>`;

  const up = view.querySelector('#up');
  up.innerHTML = upcoming.length
    ? `<div class="list">${upcoming.map(renderRow).join('')}</div>`
    : emptyState('Предстоящих занятий нет.');

  view.querySelectorAll('[data-room]').forEach((b) => { b.onclick = () => openRoom(b.dataset.room); });
  const pastBox = view.querySelector('#past');
  pastBox.innerHTML = past.length
    ? `<div class="list">${past.slice(0, 25).map(renderRow).join('')}</div>`
    : emptyState('Прошедших занятий нет.');

  view.querySelectorAll('[data-edit]').forEach((btn) => {
    btn.onclick = () => openLessonDialog(lessons.find((l) => l.id === btn.dataset.edit));
  });
  view.querySelector('#add-lesson').onclick = () => openLessonDialog();
}

async function openLessonDialog(lesson = null, prefillStart = null) {
  if (!state.students.length) state.students = await api('/api/students');
  if (!state.topicNames) state.topicNames = [...new Set((await api('/api/topics').catch(() => [])).map((t) => t.name))];
  const isEdit = Boolean(lesson);
  const html = `
    <div class="field"><label>Ученик</label>
      <select class="select" id="l-student">
        <option value="">Без ученика</option>
        ${isEdit ? '' : '<option value="__new">＋ Новый ученик…</option>'}
        ${state.students
          .map((s) => `<option value="${s.id}" ${lesson?.studentId === s.id ? 'selected' : ''}>${esc(s.fullName)} (${s.grade} класс)</option>`)
          .join('')}
      </select>
    </div>
    <div id="l-newst" hidden class="card" style="padding:12px;margin:0 0 12px">
      <div class="form-row">
        <div class="field"><label>Имя и фамилия</label><input class="input" id="n-name" /></div>
        <div class="field"><label>Класс</label><select class="select" id="n-grade">${GRADES.map((g) => `<option value="${g}">${g}</option>`).join('')}</select></div>
      </div>
      <div class="field"><label>Стоимость занятия, ₽</label><input class="input" type="number" min="0" step="50" id="n-rate" placeholder="например: 1500" /></div>
    </div>
    <div class="form-row">
      <div class="field"><label>Начало</label><input class="input" type="datetime-local" id="l-start" value="${toLocalInput(lesson?.startsAt || prefillStart)}" /></div>
      <div class="field"><label>Длительность, мин</label><input class="input" type="number" min="15" max="240" step="5" id="l-dur" value="${lesson?.durationMin || 60}" /></div>
    </div>
    <div class="field"><label>Тема</label><input class="input" id="l-topic" list="l-topics" value="${esc(lesson?.topic || '')}" /><datalist id="l-topics">${(state.topicNames || []).map((n) => `<option value="${esc(n)}"></option>`).join('')}</datalist></div>
    <div class="field"><label>Ссылка на видеовстречу</label>
      <input class="input" id="l-meet" placeholder="https://telemost.yandex.ru/j/…" value="${esc(lesson?.meetingUrl || '')}" />
      <p class="small" style="margin:6px 0 0">Можно вставить ссылку Яндекс Телемост или VK Звонки. Ученик увидит её в своём кабинете и сможет скопировать.</p>
    </div>
    <div class="field"><label>Цель занятия</label>
      <input class="input" id="l-obj" placeholder="например: отработать обособленные определения" value="${esc(lesson?.objective || '')}" />
    </div>
    <div class="form-row">
      <div class="field"><label>Формат</label>
        <select class="select" id="l-format">
          <option value="online" ${lesson?.format === 'online' ? 'selected' : ''}>онлайн</option>
          <option value="offline" ${lesson?.format === 'offline' ? 'selected' : ''}>офлайн</option>
        </select>
      </div>
      <div class="field"><label>Статус</label>
        <select class="select" id="l-status">
          ${Object.entries(LESSON_STATUS).map(([k, v]) => `<option value="${k}" ${lesson?.status === k ? 'selected' : ''}>${v[0]}</option>`).join('')}
        </select>
      </div>
    </div>
    <div class="form-row">
      <div class="field"><label>Посещение</label>
        <select class="select" id="l-att">
          ${Object.entries(ATTENDANCE).map(([k, v]) => `<option value="${k}" ${lesson?.attendance === k ? 'selected' : ''}>${v[0]}</option>`).join('')}
        </select>
      </div>
      <div class="field"><label>Оплата</label>
        <select class="select" id="l-paid">
          <option value="0" ${!lesson?.paid ? 'selected' : ''}>не оплачено</option>
          <option value="1" ${lesson?.paid ? 'selected' : ''}>оплачено</option>
        </select>
      </div>
    </div>
    <div class="field"><label>Стоимость занятия, ₽</label><input class="input" type="number" min="0" step="50" id="l-price" value="${esc(lesson?.price ?? '')}" placeholder="по умолчанию — ставка ученика" /></div>
    <div class="field"><label>Заметки</label><textarea class="textarea" id="l-notes">${esc(lesson?.notes || '')}</textarea></div>
    <div class="modal-actions">
      ${isEdit ? '<button class="btn danger" id="l-del">Удалить</button>' : ''}
      ${isEdit ? '<button class="btn" id="l-room">Начать урок</button>' : ''}
      <button class="btn" id="l-cancel">Отмена</button>
      <button class="btn primary" id="l-save">${isEdit ? 'Сохранить' : 'Запланировать'}</button>
    </div>
  `;
  modal(isEdit ? 'Занятие' : 'Новое занятие', html, (dialog, close) => {
    dialog.querySelector('#l-cancel').onclick = close;
    const stSel = dialog.querySelector('#l-student');
    stSel.onchange = () => { dialog.querySelector('#l-newst').hidden = stSel.value !== '__new'; if (stSel.value === '__new') dialog.querySelector('#n-name').focus(); };
    const roomBtn = dialog.querySelector('#l-room');
    if (roomBtn) roomBtn.onclick = () => { close(); openRoom(lesson.id); };
    dialog.querySelector('#l-save').onclick = async () => {
      const start = dialog.querySelector('#l-start').value;
      if (!start) return toast('Укажите время начала');
      let studentId = dialog.querySelector('#l-student').value || null;
      if (studentId === '__new') {
        const name = dialog.querySelector('#n-name').value.trim();
        if (!name) return toast('Укажите имя нового ученика');
        try {
          const st = await api('/api/students', { method: 'POST', body: { fullName: name, grade: Number(dialog.querySelector('#n-grade').value), defaultRate: Number(dialog.querySelector('#n-rate').value) || 0 } });
          studentId = st.id; state.students = [];
        } catch (e) { return toast(e.message); }
      }
      const body = {
        studentId,
        startsAt: new Date(start).toISOString(),
        durationMin: Number(dialog.querySelector('#l-dur').value) || 60,
        topic: dialog.querySelector('#l-topic').value.trim(),
        format: dialog.querySelector('#l-format').value,
        status: dialog.querySelector('#l-status').value,
        attendance: dialog.querySelector('#l-att').value,
        paid: dialog.querySelector('#l-paid').value === '1',
        notes: dialog.querySelector('#l-notes').value.trim(),
        meetingUrl: dialog.querySelector('#l-meet').value.trim(),
        objective: dialog.querySelector('#l-obj').value.trim(),
      };
      const priceText = dialog.querySelector('#l-price').value.trim();
      if (priceText !== '') body.price = Number(priceText);
      try {
        if (isEdit) await api(`/api/lessons/${lesson.id}`, { method: 'PATCH', body });
        else await api('/api/lessons', { method: 'POST', body });
        close();
        toast(isEdit ? 'Сохранено' : 'Занятие запланировано');
        if (state.route === 'lessons') homeView.renderHome();
        else if (state.route === 'student' && state.studentDetail) renderStudentCard(state.studentDetail.id);
        else if (ROUTES[state.route]) navigate(state.route);
        else navigate('lessons');
      } catch (e) {
        toast(e.message);
      }
    };
    const del = dialog.querySelector('#l-del');
    if (del) {
      del.onclick = async () => {
        if (!confirm('Удалить занятие?')) return;
        await api(`/api/lessons/${lesson.id}`, { method: 'DELETE' });
        close();
        toast('Занятие удалено');
        homeView.renderHome();
      };
    }
  });
}

/* ---------- Маршруты ---------- */

async function renderRoutes() {
  const routes = await api('/api/routes');
  view.innerHTML = `
    <div class="page-head">
      <div>
        <h1 class="page-title">Маршруты</h1>
        <p class="page-sub">индивидуальные траектории учеников</p>
      </div>
    </div>
    <div id="routes"></div>
  `;
  const box = view.querySelector('#routes');
  box.innerHTML = routes.length
    ? `<div class="grid">${routes
        .map(
          (r) => `<div class="card">
            <div style="display:flex;justify-content:space-between;gap:10px;align-items:baseline">
              <div>
                <div class="row-title" style="font-size:16px">${esc(r.title)}</div>
                <div class="row-sub">${r.studentName ? `${esc(r.studentName)}${r.studentGrade ? ` · ${r.studentGrade} класс` : ''} · ` : ''}${r.steps.length} шагов · прогресс ${r.progress}%</div>
              </div>
              <button class="btn sm" data-open="${r.studentId}">К ученику</button>
            </div>
            ${r.goal ? `<p class="small mt">${esc(r.goal)}</p>` : ''}
            <div class="progress mt" style="margin-top:12px"><span style="width:${r.progress}%"></span></div>
            <div class="steps mt">
              ${r.steps
                .map(
                  (st) => `<div class="step ${st.status === 'done' ? 'done' : ''}">
                    <input type="checkbox" data-step="${st.id}" ${st.status === 'done' ? 'checked' : ''} />
                    <div style="flex:1"><div class="step-title">${esc(st.title)}</div></div>
                  </div>`,
                )
                .join('')}
            </div>
          </div>`,
        )
        .join('')}</div>`
    : emptyState('Маршрутов нет. Откройте карточку ученика и соберите первый.');

  box.querySelectorAll('[data-step]').forEach((cb) => {
    cb.onchange = async () => {
      await api(`/api/steps/${cb.dataset.step}`, {
        method: 'PATCH',
        body: { status: cb.checked ? 'done' : 'todo' },
      });
      renderRoutes();
    };
  });
  box.querySelectorAll('[data-open]').forEach((btn) => {
    btn.onclick = () => renderStudentCard(btn.dataset.open);
  });
}

/* ---------- Библиотека ---------- */

const LIBRARY_TABS = {
  materials: 'Материалы',
  topics: 'Темы',
  skills: 'Умения',
  sections: 'Разделы',
};

async function renderLibrary() {
  if (!state.libraryTab) state.libraryTab = 'materials';

  view.innerHTML = `
    <div class="page-head">
      <div>
        <h1 class="page-title">Методическая библиотека</h1>
        <p class="page-sub">материалы, темы, умения и разделы программы</p>
      </div>
      <button class="btn primary" id="lib-add"></button>
    </div>
    <div class="toolbar" id="lib-tabs">
      ${Object.entries(LIBRARY_TABS)
        .map(
          ([k, v]) =>
            `<button class="btn sm ${state.libraryTab === k ? 'primary' : ''}" data-ltab="${k}">${v}</button>`,
        )
        .join('')}
    </div>
    <div id="lib-body"></div>
  `;

  view.querySelectorAll('[data-ltab]').forEach((btn) => {
    btn.onclick = () => {
      state.libraryTab = btn.dataset.ltab;
      renderLibrary();
    };
  });

  const addBtn = view.querySelector('#lib-add');
  if (state.libraryTab === 'topics') {
    addBtn.textContent = 'Добавить тему';
    addBtn.onclick = () => openTopicDialog();
    await renderLibraryTopics();
  } else if (state.libraryTab === 'skills') {
    addBtn.textContent = 'Добавить умение';
    addBtn.onclick = () => openSkillDialog();
    await renderLibrarySkills();
  } else if (state.libraryTab === 'sections') {
    addBtn.remove();
    await renderLibrarySections();
  } else {
    addBtn.textContent = 'Добавить материал';
    addBtn.onclick = () => openMaterialDialog();
    await renderLibraryMaterials();
  }
}

async function renderLibraryMaterials() {
  const params = new URLSearchParams();
  if (state.filters.libraryKind) params.set('kind', state.filters.libraryKind);
  if (state.filters.libraryQuery) params.set('q', state.filters.libraryQuery);
  if (state.filters.librarySubject && state.filters.librarySubject !== 'all') params.set('subject', state.filters.librarySubject);
  const materials = await api(`/api/materials?${params}`);
  state.materials = materials;

  const holder = view.querySelector('#lib-body');
  holder.innerHTML = `
    <div class="toolbar">
      <input class="input" id="m-q" placeholder="Поиск по названию, тексту, тегам" value="${esc(state.filters.libraryQuery)}" style="min-width:260px" />
      <select class="select" id="m-subject">
        <option value="all" ${(state.filters.librarySubject || 'all') === 'all' ? 'selected' : ''}>Все предметы</option>
        <option value="russian" ${state.filters.librarySubject === 'russian' ? 'selected' : ''}>Русский язык</option>
        <option value="literature" ${state.filters.librarySubject === 'literature' ? 'selected' : ''}>Литература</option>
        <option value="both" ${state.filters.librarySubject === 'both' ? 'selected' : ''}>Оба предмета</option>
      </select>
      <select class="select" id="m-kind">
        <option value="">Все типы</option>
        ${Object.entries(MATERIAL_KINDS).map(([k, v]) => `<option value="${k}" ${state.filters.libraryKind === k ? 'selected' : ''}>${v}</option>`).join('')}
      </select>
    </div>
    <div id="mats"></div>
  `;

  const list = holder.querySelector('#mats');
  list.innerHTML = materials.length
    ? `<div class="grid">${materials
        .map(
          (m) => `<div class="card" data-id="${m.id}">
            <div style="display:flex;justify-content:space-between;gap:10px;align-items:baseline">
              <div class="row-title">${esc(m.title)}</div>
              ${pill(MATERIAL_KINDS[m.kind] || m.kind)}
            </div>
            <div class="row-sub mt">${m.subject === 'literature' ? 'Литература' : m.subject === 'both' ? 'Русский язык и литература' : 'Русский язык'} · ${m.gradeMin}–${m.gradeMax} класс${m.tags.length ? ` · ${m.tags.map((t) => esc(t)).join(', ')}` : ''}</div>
            ${m.body ? `<p class="small mt" style="white-space:pre-wrap;max-height:120px;overflow:hidden">${esc(m.body)}</p>` : ''}
            ${m.url ? `<p class="small"><a href="${esc(m.url)}" target="_blank" rel="noreferrer">${esc(m.url)}</a></p>` : ''}
            <div class="toolbar" style="margin:10px 0 0">
              <button class="btn sm" data-edit="${m.id}">Изменить</button>
            </div>
          </div>`,
        )
        .join('')}</div>`
    : emptyState('Материалов нет. Добавьте конспект, упражнение или ссылку.');

  list.querySelectorAll('[data-edit]').forEach((btn) => {
    btn.onclick = () => openMaterialDialog(materials.find((m) => m.id === btn.dataset.edit));
  });

  const q = holder.querySelector('#m-q');
  q.oninput = () => {
    state.filters.libraryQuery = q.value;
    clearTimeout(q._t);
    q._t = setTimeout(renderLibraryMaterials, 260);
  };
  holder.querySelector('#m-subject').onchange = (e) => {
    state.filters.librarySubject = e.target.value;
    renderLibraryMaterials();
  };
  holder.querySelector('#m-kind').onchange = (e) => {
    state.filters.libraryKind = e.target.value;
    renderLibraryMaterials();
  };
}

async function renderLibraryTopics() {
  const topics = await api('/api/topics');
  const holder = view.querySelector('#lib-body');

  if (!topics.length) {
    holder.innerHTML = emptyState('Тем пока нет. Добавьте первую — например «Обособленные определения».');
    return;
  }

  // Группируем по разделу программы, чтобы список читался как оглавление.
  const groups = new Map();
  for (const t of topics) {
    const key = t.area || 'Без раздела';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(t);
  }

  holder.innerHTML = [...groups.entries()]
    .map(
      ([area, items]) => `
      <div class="card mt">
        <h3>${esc(area)}</h3>
        <div class="list">
          ${items
            .map(
              (t) => `<div class="row">
                <div class="row-main">
                  <div class="row-title">${esc(t.name)}</div>
                  <div class="row-sub">${t.gradeMin}–${t.gradeMax} класс</div>
                </div>
                <div class="row-actions">
                  <button class="btn sm" data-tedit="${t.id}">Изменить</button>
                </div>
              </div>`,
            )
            .join('')}
        </div>
      </div>`,
    )
    .join('');

  holder.querySelectorAll('[data-tedit]').forEach((btn) => {
    btn.onclick = () => openTopicDialog(topics.find((t) => t.id === btn.dataset.tedit));
  });
}

async function renderLibrarySkills() {
  const skills = await api('/api/skills');
  const holder = view.querySelector('#lib-body');

  if (!skills.length) {
    holder.innerHTML = emptyState('Умений пока нет. Например «Находить грамматическую основу».');
    return;
  }

  holder.innerHTML = `<div class="card">
    <p class="small">К умению привязываются материалы и задания. Счётчик показывает, сколько материалов уже есть.</p>
    <div class="list mt">
      ${skills
        .map(
          (s) => `<div class="row">
            <div class="row-main">
              <div class="row-title">${esc(s.name)}</div>
              <div class="row-sub">${esc(s.area || 'без раздела')}</div>
            </div>
            ${pill(s.materialCount ? `материалов: ${s.materialCount}` : 'нет материалов', s.materialCount ? 'ok' : 'muted')}
            <div class="row-actions"><button class="btn sm danger" data-sdel="${s.id}">Убрать</button></div>
          </div>`,
        )
        .join('')}
    </div>
  </div>`;

  holder.querySelectorAll('[data-sdel]').forEach((btn) => {
    btn.onclick = async () => {
      const skill = skills.find((s) => s.id === btn.dataset.sdel);
      if (!confirm(`Убрать умение «${skill.name}»? Материалы останутся, но потеряют связь.`)) return;
      try {
        await api(`/api/skills/${btn.dataset.sdel}`, { method: 'DELETE' });
        toast('Умение убрано');
        renderLibrarySkills();
      } catch (e) {
        toast(e.message);
      }
    };
  });
}

async function renderLibrarySections() {
  const sections = await api('/api/library/sections');
  const holder = view.querySelector('#lib-body');

  if (!sections.length) {
    holder.innerHTML = emptyState('Разделы появятся, когда вы укажете раздел у материалов.');
    return;
  }

  holder.innerHTML = `<div class="grid">
    ${sections
      .map(
        (s) => `<div class="card">
          <div class="row-title">${esc(s.section)}</div>
          <div class="metric-value">${s.total}</div>
          <div class="metric-note">готово: ${s.ready} из ${s.total}</div>
        </div>`,
      )
      .join('')}
  </div>`;
}

function openTopicDialog(topic = null) {
  const isEdit = Boolean(topic);
  const html = `
    <div class="field"><label>Название темы</label><input class="input" id="tp-name" value="${esc(topic?.name || '')}" placeholder="например: Обособленные определения" /></div>
    <div class="field"><label>Раздел программы</label><input class="input" id="tp-area" value="${esc(topic?.area || '')}" placeholder="например: Синтаксис" /></div>
    <div class="field"><label>Классы</label>
      <div style="display:flex;gap:6px;align-items:center">
        <input class="input" type="number" min="5" max="11" id="tp-gmin" value="${topic?.gradeMin || 5}" />
        <span class="small">—</span>
        <input class="input" type="number" min="5" max="11" id="tp-gmax" value="${topic?.gradeMax || 11}" />
      </div>
    </div>
    <div class="modal-actions">
      ${isEdit ? '<button class="btn danger" id="tp-del">Удалить</button>' : ''}
      <button class="btn" id="tp-cancel">Отмена</button>
      <button class="btn primary" id="tp-save">${isEdit ? 'Сохранить' : 'Добавить'}</button>
    </div>
  `;
  modal(isEdit ? 'Тема' : 'Новая тема', html, (dialog, close) => {
    dialog.querySelector('#tp-cancel').onclick = close;
    const del = dialog.querySelector('#tp-del');
    if (del) {
      del.onclick = async () => {
        if (!confirm(`Удалить тему «${topic.name}»?`)) return;
        try {
          await api(`/api/topics/${topic.id}`, { method: 'DELETE' });
          close();
          toast('Тема удалена');
          renderLibraryTopics();
        } catch (e) {
          toast(e.message);
        }
      };
    }
    dialog.querySelector('#tp-save').onclick = async () => {
      const body = {
        name: dialog.querySelector('#tp-name').value.trim(),
        area: dialog.querySelector('#tp-area').value.trim(),
        gradeMin: Number(dialog.querySelector('#tp-gmin').value),
        gradeMax: Number(dialog.querySelector('#tp-gmax').value),
      };
      if (!body.name) return toast('Укажите название темы');
      if (body.gradeMax < body.gradeMin) return toast('Верхняя граница класса меньше нижней');
      try {
        if (isEdit) await api(`/api/topics/${topic.id}`, { method: 'PATCH', body });
        else await api('/api/topics', { method: 'POST', body });
        close();
        toast(isEdit ? 'Тема сохранена' : 'Тема добавлена');
        renderLibraryTopics();
      } catch (e) {
        toast(e.message);
      }
    };
  });
}

function openSkillDialog() {
  const html = `
    <div class="field"><label>Название умения</label><input class="input" id="sk-name" placeholder="например: Находить грамматическую основу" /></div>
    <div class="field"><label>Раздел</label><input class="input" id="sk-area" placeholder="например: Синтаксис" /></div>
    <div class="modal-actions">
      <button class="btn" id="sk-cancel">Отмена</button>
      <button class="btn primary" id="sk-save">Добавить</button>
    </div>
  `;
  modal('Новое умение', html, (dialog, close) => {
    dialog.querySelector('#sk-cancel').onclick = close;
    dialog.querySelector('#sk-save').onclick = async () => {
      const name = dialog.querySelector('#sk-name').value.trim();
      const area = dialog.querySelector('#sk-area').value.trim();
      if (!name) return toast('Укажите название умения');
      try {
        await api('/api/skills', { method: 'POST', body: { name, area } });
        close();
        toast('Умение добавлено');
        renderLibrarySkills();
      } catch (e) {
        toast(e.message);
      }
    };
  });
}

function openMaterialDialog(material = null) {
  const isEdit = Boolean(material);
  const html = `
    <div class="field"><label>Название</label><input class="input" id="mat-title" value="${esc(material?.title || '')}" /></div>
    <div class="field"><label>Предмет</label>
      <select class="select" id="mat-subject">
        <option value="russian" ${(material?.subject || 'russian') === 'russian' ? 'selected' : ''}>Русский язык</option>
        <option value="literature" ${material?.subject === 'literature' ? 'selected' : ''}>Литература</option>
        <option value="both" ${material?.subject === 'both' ? 'selected' : ''}>Оба предмета</option>
      </select>
    </div>
    <div class="form-row">
      <div class="field"><label>Тип</label>
        <select class="select" id="mat-kind">
          ${Object.entries(MATERIAL_KINDS).map(([k, v]) => `<option value="${k}" ${material?.kind === k ? 'selected' : ''}>${v}</option>`).join('')}
        </select>
      </div>
      <div class="field"><label>Классы</label>
        <div style="display:flex;gap:6px;align-items:center">
          <input class="input" type="number" min="1" max="11" id="mat-gmin" value="${material?.gradeMin || 5}" />
          <span class="small">—</span>
          <input class="input" type="number" min="1" max="11" id="mat-gmax" value="${material?.gradeMax || 11}" />
        </div>
      </div>
    </div>
    <div class="field"><label>Теги через запятую</label><input class="input" id="mat-tags" value="${esc(material?.tags?.join(', ') || '')}" placeholder="пунктуация, ОГЭ, 8 класс" /></div>
    <div class="field"><label>Текст</label><textarea class="textarea" id="mat-body" style="min-height:140px">${esc(material?.body || '')}</textarea></div>
    <div class="field"><label>Ссылка</label><input class="input" id="mat-url" value="${esc(material?.url || '')}" placeholder="https://" /></div>
    <fieldset class="mat-access" style="border:1px solid var(--line);border-radius:14px;padding:10px 14px;margin:0 0 12px">
      <legend class="small">Кто может использовать материал</legend>
      <p class="small" style="margin:0 0 6px">По умолчанию материал виден только вам. Загрузка не даёт права распространять его и не передаёт его для обучения общих моделей ИИ.</p>
      <label style="display:flex;gap:8px;align-items:flex-start;margin:6px 0"><input type="checkbox" id="mat-ai" ${material?.aiAllowed ? 'checked' : ''} /> <span>Помощник может использовать его при подготовке моих занятий</span></label>
      <label style="display:flex;gap:8px;align-items:flex-start;margin:6px 0"><input type="checkbox" id="mat-pub" ${material?.publishOk ? 'checked' : ''} /> <span>Можно показывать ученикам (только материалы со статусом «готов»)</span></label>
    </fieldset>
    <div class="modal-actions">
      ${isEdit ? '<button class="btn danger" id="mat-del">Удалить</button>' : ''}
      <button class="btn" id="mat-cancel">Отмена</button>
      <button class="btn primary" id="mat-save">${isEdit ? 'Сохранить' : 'Добавить'}</button>
    </div>
  `;
  modal(isEdit ? 'Материал' : 'Новый материал', html, (dialog, close) => {
    dialog.querySelector('#mat-cancel').onclick = close;
    dialog.querySelector('#mat-save').onclick = async () => {
      const body = {
        title: dialog.querySelector('#mat-title').value.trim(),
        subject: dialog.querySelector('#mat-subject').value,
        kind: dialog.querySelector('#mat-kind').value,
        gradeMin: Number(dialog.querySelector('#mat-gmin').value),
        gradeMax: Number(dialog.querySelector('#mat-gmax').value),
        tags: dialog.querySelector('#mat-tags').value,
        body: dialog.querySelector('#mat-body').value,
        url: dialog.querySelector('#mat-url').value.trim(),
      };
      if (!body.title) return toast('Укажите название');
      try {
        const saved = isEdit ? await api(`/api/materials/${material.id}`, { method: 'PATCH', body }) : await api('/api/materials', { method: 'POST', body });
        await api(`/api/materials/${saved.id || material.id}/access`, { method: 'PUT', body: { aiAllowed: dialog.querySelector('#mat-ai').checked, publishOk: dialog.querySelector('#mat-pub').checked } });
        close();
        toast(isEdit ? 'Сохранено' : 'Материал добавлен');
        renderLibrary();
      } catch (e) {
        toast(e.message);
      }
    };
    const del = dialog.querySelector('#mat-del');
    if (del) {
      del.onclick = async () => {
        if (!confirm('Удалить материал?')) return;
        await api(`/api/materials/${material.id}`, { method: 'DELETE' });
        close();
        toast('Материал удалён');
        renderLibrary();
      };
    }
  });
}

/* ---------- Помощник ---------- */

async function renderAssistant() {
  const history = await api('/api/assistant/history');
  state.chat = history;
  view.innerHTML = `
    <div class="page-head">
      <div>
        <h1 class="page-title">Помощник</h1>
        <p class="page-sub">работает на ваших данных: диагностика, нагрузка, библиотека</p>
      </div>
    </div>
    <div class="card">
      <div class="chat" id="chat"></div>
      <div class="chat-input">
        <input class="input" id="chat-in" placeholder="кто отстаёт по пунктуации / собери план занятия / сколько занятий на неделе" />
        <button class="btn primary" id="chat-send">Спросить</button>
      </div>
      <p class="small mt">Помощник не отправляет данные учеников во внешние сервисы — всё считается локально.</p>
    </div>
  `;

  const chat = view.querySelector('#chat');
  const paint = () => {
    chat.innerHTML = state.chat.length
      ? state.chat.map((m) => `<div class="bubble ${m.role}">${esc(m.content)}</div>`).join('')
      : `<div class="bubble assistant">Здравствуйте. Спросите про слабые места, план занятия, нагрузку или библиотеку — отвечу по вашим данным.</div>`;
    chat.scrollTop = chat.scrollHeight;
  };
  paint();

  const input = view.querySelector('#chat-in');
  const send = async () => {
    const text = input.value.trim();
    if (!text) return;
    input.value = '';
    state.chat.push({ role: 'user', content: text });
    paint();
    try {
      const res = await api('/api/assistant', { method: 'POST', body: { message: text } });
      state.chat.push({ role: 'assistant', content: res.reply });
    } catch (e) {
      state.chat.push({ role: 'assistant', content: `Не получилось: ${e.message}` });
    }
    paint();
  };
  view.querySelector('#chat-send').onclick = send;
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') send();
  });
}

/* ---------- Маршрутизация ---------- */

const ROUTES = {
  diagnostic: () => diagnosticView.renderDiagnostic(),
  overview: () => mainView.renderMain(),
  prep: (...a) => signalView.renderPrep(...a),
  base: (...a) => baseView.renderBase(...a),
  settings: () => settingsView.renderSettings(),
  lessons: (...a) => homeView.renderHome(...a),
  methodic: (...args) => methodicView.renderMethodic(...args),
  students: renderStudents,
  calendar: (...args) => scheduleViews.renderCalendar(...args),
  assignments: (...args) => assignmentsView.renderAssignments(...args),
  boards: (...args) => boardsView.renderBoards(...args),
  backups: (...args) => backupsView.renderBackups(...args),
  routes: renderRoutes,
  library: renderLibrary,
  intellect: (...args) => intellectView.renderIntellect(...args),
  assistant: renderAssistant,
  work: (...args) => workView.renderWork(...args),
};

// Общий контекст для вынесенных разделов — один набор утилит, чтобы вид был одинаковый.
const viewContext = {
  api,
  esc,
  view,
  modal,
  toast,
  pill,
  emptyState,
  fmtDate,
  fmtTime,
  toLocalInput,
  state,
  navigate,
  openLessonDialog,
  openStudentDialog,
  openRoom,
  openPrep,
  loginGuess,
  renderStudentCardView: (id) => renderStudentCard(id),
  GRADES,
  LESSON_STATUS,
  ATTENDANCE,
  MATERIAL_KINDS,
};

const scheduleViews = createScheduleViews(viewContext);
const assignmentsView = createAssignmentsView(viewContext);
const boardsView = createBoardsView(viewContext);
const backupsView = createBackupsView(viewContext);
const intellectView = createIntellectView(viewContext);
const aiView = createAiView(viewContext);
viewContext.aiView = aiView;
const roomView = createRoomView(viewContext);
const methodicView = createMethodicView(viewContext);
const workView = createWorkView(viewContext);
viewContext.workView = workView;
const homeView = createHomeView(viewContext);
viewContext.home = homeView;
const signalView = createSignalView(viewContext);
const mainView = createMainView(viewContext);
const baseView = createBaseView(viewContext);
const settingsView = createSettingsView(viewContext);
const diagnosticView = createDiagnosticView(viewContext);
const callsUi = createCallsUi(viewContext);
callsUi.start();

async function openRoom(lessonId) {
  state.route = 'room';
  document.querySelectorAll('.nav-btn').forEach((btn) => btn.classList.toggle('active', btn.dataset.route === 'lessons'));
  view.innerHTML = `<div class="empty">Открываю урок…</div>`;
  try {
    await roomView.renderRoom(lessonId);
  } catch (e) {
    view.innerHTML = `<div class="empty">Не удалось открыть урок: ${esc(e.message)}</div>`;
  }
}

const NAV_OF = { prep: 'lessons', room: 'lessons', calendar: 'lessons', student: 'students', methodic: 'base', library: 'base', intellect: 'base', routes: 'students', work: 'overview', assistant: 'overview', boards: 'lessons', backups: 'settings' };
const navOf = (r) => NAV_OF[r] || r;

async function openPrep(lessonId) {
  if (state.route === 'room') await roomView.leave();
  state.route = 'prep';
  document.querySelectorAll('.nav-btn').forEach((btn) => btn.classList.toggle('active', btn.dataset.route === 'lessons'));
  view.innerHTML = `<div class="empty">Открываю подготовку…</div>`;
  try { await signalView.renderPrep({ lessonId }); } catch (e) { view.innerHTML = `<div class="empty">Не удалось открыть: ${esc(e.message)}</div>`; }
}

async function navigate(route) {
  if (state.route === 'room') await roomView.leave();
  state.route = route;
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.route === navOf(route));
  });
  view.innerHTML = `<div class="empty">Загрузка…</div>`;
  try {
    await ROUTES[route]();
  } catch (e) {
    view.innerHTML = `<div class="empty">Не удалось загрузить раздел: ${esc(e.message)}</div>`;
  }
}

document.querySelectorAll('.nav-btn').forEach((btn) => {
  btn.onclick = () => {
    if (!btn.dataset.route) return;
    const bar = document.querySelector('.sidebar');
    if (bar?.classList.contains('expanded')) bar.classList.remove('expanded');
    navigate(btn.dataset.route);
  };
});

document.querySelectorAll('.nav-btn[data-route]').forEach((b) => { const t = b.querySelector('.nav-text')?.textContent; if (t) b.setAttribute('aria-label', t); });

/* Верхняя панель: тема и поиск (Ctrl+K) */
document.getElementById('tb-theme')?.addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'tech' ? 'minimal' : 'tech';
  document.querySelector(`[data-theme-btn="${next}"]`)?.click();
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem('slovo-theme', next); } catch { /* приватный режим */ }
});

async function openSearch() {
  if (document.querySelector('.cmdk-back')) return;
  let students = [];
  try { students = await api('/api/students'); } catch { /* без учеников тоже работает */ }
  const items = [
    ...[...document.querySelectorAll('.nav-btn[data-route]')].map((b) => ({ t: b.querySelector('.nav-text').textContent, k: 'раздел', run: () => navigate(b.dataset.route) })),
    ...students.map((s) => ({ t: s.fullName || s.name, k: 'ученик', run: async () => { await navigate('students'); viewContext.renderStudentCardView(s.id); } })),
  ];
  const back = document.createElement('div');
  back.className = 'cmdk-back';
  back.innerHTML = '<div class="cmdk" role="dialog" aria-label="Поиск"><input type="text" placeholder="Ученик или раздел" aria-label="Поиск"><ul></ul></div>';
  document.body.append(back);
  const input = back.querySelector('input'); const ul = back.querySelector('ul');
  let sel = 0; let shown = [];
  const close = () => { back.remove(); document.removeEventListener('keydown', onKey, true); };
  const draw = () => {
    const q = input.value.trim().toLowerCase();
    shown = items.filter((i) => !q || String(i.t).toLowerCase().includes(q)).slice(0, 12);
    sel = Math.min(sel, Math.max(shown.length - 1, 0));
    ul.innerHTML = shown.length ? shown.map((i, n) => `<li class="${n === sel ? 'on' : ''}"><button type="button" data-n="${n}">${esc(i.t)}<small>${i.k}</small></button></li>`).join('') : '<li class="cmdk-empty">Ничего не найдено</li>';
  };
  const go = (n) => { const it = shown[n]; if (!it) return; close(); it.run(); };
  function onKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(sel + 1, shown.length - 1); draw(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(sel - 1, 0); draw(); }
    else if (e.key === 'Enter') { e.preventDefault(); go(sel); }
  }
  document.addEventListener('keydown', onKey, true);
  input.addEventListener('input', () => { sel = 0; draw(); });
  ul.addEventListener('click', (e) => { const b = e.target.closest('button[data-n]'); if (b) go(Number(b.dataset.n)); });
  back.addEventListener('mousedown', (e) => { if (e.target === back) close(); });
  draw(); input.focus();
}
document.getElementById('tb-search')?.addEventListener('click', openSearch);
document.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); } });

const navMore = document.getElementById('nav-more');
if (navMore) {
  navMore.onclick = () => {
    const bar = document.querySelector('.sidebar');
    if (!bar) return;
    bar.classList.toggle('expanded');
  };
}

async function doLogout() {
  await fetch('/api/logout', { method: 'POST' });
  location.replace('/login.html');
}

async function init() {
  try {
    state.session = await api('/api/session');
  } catch {
    state.session = { authorized: true, loopback: true };
  }
  const logout = document.getElementById('logout');
  if (logout) {
    if (state.session.loopback) {
      logout.classList.add('hidden');
    } else {
      logout.classList.remove('hidden');
      logout.onclick = doLogout;
    }
  }
  try { window.SLOVO_BASE = (await api('/api/public-url')).url || ''; } catch { window.SLOVO_BASE = ''; }
  navigate('overview');
}

init();
