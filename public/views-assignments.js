// Задания: создание, публикация, проверка работ, доступ учеников.

const KINDS = {
  text: 'развёрнутый ответ',
  choice: 'выбор варианта',
  gaps: 'вставить пропущенное',
  edit: 'редактирование текста',
  essay: 'сочинение',
  file: 'файл',
};

const STATUS_LABEL = {
  draft: ['черновик', 'muted'],
  published: ['выдано', ''],
  submitted: ['сдано', 'warn'],
  checked: ['проверено', 'ok'],
  returned: ['на доработку', 'danger'],
  archived: ['архив', 'muted'],
};

export function createAssignmentsView(ctx) {
  const { api, esc, view, modal, toast, pill, emptyState, fmtDate, fmtTime, toLocalInput, state, loginGuess } = ctx;

  const helperBox = (sub) => {
    const h = sub.helper;
    if (!h.hasDraft) return `<p class="small mt">Помощник: ${esc(h.note)}</p>`;
    const flagged = h.items.map((x) => `<li>№${x.n}: ${esc(x.why)}${x.maybeRight ? ' <b>(возможно верно)</b>' : ''}</li>`).join('');
    return `<div class="card mt" style="background:var(--soft,#f5f5f5)">
      <div class="small"><b>Черновик помощника</b> (по правилам, без нейросети). Ученик ничего не увидит, пока ты не нажмёшь «Проверено».</div>
      <div class="small">Совпало с ключом: ${h.right} из ${h.total}${h.score !== null ? ` · предлагаемая оценка ${h.score} из ${h.maxScore}` : ''}</div>
      ${flagged ? `<ul class="small">${flagged}</ul>` : ''}
      ${h.note ? `<div class="small">${esc(h.note)}</div>` : ''}
      <button class="btn sm" data-draft="${sub.id}">Подставить черновик</button>
    </div>`;
  };

  async function renderAssignments() {
    if (!state.assignTab) state.assignTab = 'list';
    if (!state.students.length) state.students = await api('/api/students');

    const [list, toCheck, accounts] = await Promise.all([
      api('/api/assignments'),
      api('/api/submissions'),
      api('/api/accounts'),
    ]);
    state.assignments = list;

    view.innerHTML = `
      <div class="page-head">
        <div>
          <h1 class="page-title">Домашние задания</h1>
          <p class="page-sub">выдача, сдача, проверка · на проверку: ${toCheck.length}</p>
        </div>
        <div class="toolbar" style="margin:0">
          <button class="btn" id="a-accounts">Доступ учеников</button>
          <button class="btn primary" id="a-add">Новое задание</button>
        </div>
      </div>

      <div class="toolbar">
        <button class="btn sm ${state.assignTab === 'list' ? 'primary' : ''}" data-tab="list">Все задания</button>
        <button class="btn sm ${state.assignTab === 'check' ? 'primary' : ''}" data-tab="check">На проверку ${toCheck.length ? `(${toCheck.length})` : ''}</button>
        <button class="btn sm ${state.assignTab === 'accounts' ? 'primary' : ''}" data-tab="accounts">Доступы</button>
      </div>

      <div id="a-body"></div>
    `;

    view.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.onclick = () => {
        state.assignTab = btn.dataset.tab;
        renderAssignments();
      };
    });
    view.querySelector('#a-add').onclick = () => openAssignmentDialog();
    view.querySelector('#a-accounts').onclick = () => {
      state.assignTab = 'accounts';
      renderAssignments();
    };

    const body = view.querySelector('#a-body');

    if (state.assignTab === 'check') {
      body.innerHTML = toCheck.length
        ? `<div class="list">${toCheck
            .map(
              (sub) => `<div class="card">
                <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:baseline">
                  <div>
                    <div class="row-title">${esc(sub.studentName)} · ${esc(sub.assignmentTitle)}</div>
                    <div class="row-sub">версия ${sub.version} · ${esc(fmtDate(sub.submittedAt))}</div>
                  </div>
                  ${pill('сдано', 'warn')}
                </div>
                ${sub.answers?.length
                  ? `<div class="answers">${sub.answers
                      .map(
                        (a, i) => `<div class="answer-row">
                          <div class="small">${i + 1}. ${esc(a.prompt)}</div>
                          <div class="answer-text">${esc(a.answer) || '<span class="small">пусто</span>'}</div>
                          ${a.autoCorrect === null ? '' : a.autoCorrect ? pill('верно', 'ok') : pill('неверно', 'danger')}
                        </div>`,
                      )
                      .join('')}</div>`
                  : ''}
                ${sub.text ? `<div class="answer-text">${esc(sub.text)}</div>` : sub.answers?.length || sub.files?.length ? '' : '<p class="small">Текст не приложен.</p>'}
                ${sub.files?.length ? `<div class="att-list">${sub.files.map((f) => `<a class="att" href="/api/submission-files/${f.id}" target="_blank" rel="noopener">${f.isImage ? `<img src="/api/submission-files/${f.id}" alt="${esc(f.name)}">` : '<span class="att-ico">📄</span>'}<span>${esc(f.name)}</span></a>`).join('')}</div>` : ''}
                ${sub.helper ? helperBox(sub) : ''}
                <div class="toolbar mt">
                  <input class="input" type="number" id="score-${sub.id}" placeholder="Оценка${sub.maxScore ? ` из ${sub.maxScore}` : ''}" min="0" max="100" style="max-width:140px" />
                  <input class="input" id="comment-${sub.id}" placeholder="Комментарий ученику" style="flex:1;min-width:180px" />
                  <button class="btn" data-return="${sub.id}">На доработку</button>
                  <button class="btn primary" data-check="${sub.id}">Проверено</button>
                </div>
              </div>`,
            )
            .join('')}</div>`
        : emptyState('Работ на проверку нет.');

      body.querySelectorAll('[data-draft]').forEach((btn) => {
        btn.onclick = () => {
          const sid = btn.dataset.draft;
          const h = toCheck.find((x) => x.id === sid)?.helper;
          if (!h?.hasDraft) return;
          if (h.score !== null) body.querySelector(`#score-${sid}`).value = h.score;
          body.querySelector(`#comment-${sid}`).value = h.comment;
          toast('Черновик подставлен: проверь и поправь');
        };
      });
      body.querySelectorAll('[data-check]').forEach((btn) => {
        btn.onclick = async () => {
          const sid = btn.dataset.check;
          const score = body.querySelector(`#score-${sid}`).value;
          const comment = body.querySelector(`#comment-${sid}`).value;
          await api(`/api/submissions/${sid}/review`, { method: 'POST', body: { score, comment } });
          toast('Работа проверена');
          renderAssignments();
        };
      });
      body.querySelectorAll('[data-return]').forEach((btn) => {
        btn.onclick = async () => {
          const sid = btn.dataset.return;
          const comment = body.querySelector(`#comment-${sid}`).value;
          await api(`/api/submissions/${sid}/review`, { method: 'POST', body: { comment, returnForRework: true } });
          toast('Возвращено на доработку');
          renderAssignments();
        };
      });
      return;
    }

    if (state.assignTab === 'accounts') {
      body.innerHTML = `
        <div class="card">
          <h3>Вход учеников</h3>
          <p class="small">Ученик открывает на своём устройстве <strong>/student</strong> и входит по логину и паролю. Пароли хранятся только как хеш — я их не вижу.</p>
          <div id="acc-list" class="mt"></div>
        </div>
        <div class="card mt">
          <h3>Ссылка для ученика</h3>
          <p class="small">Отправьте ученику адрес вашей платформы и страницу входа. Ссылка работает только в вашей домашней сети.</p>
          <div class="code-badge">${esc((window.SLOVO_BASE || location.origin))}/student</div>
          <div class="toolbar mt">
            <button class="btn" id="copy-link">Скопировать ссылку</button>
          </div>
        </div>
      `;

      const accBox = body.querySelector('#acc-list');
      accBox.innerHTML = state.students.length
        ? `<div class="list">${state.students
            .map((s) => {
              const acc = accounts.find((a) => a.studentId === s.id);
              return `<div class="row">
                <div class="row-main">
                  <div class="row-title">${esc(s.fullName)}</div>
                  <div class="row-sub">${s.grade} класс · ${acc ? `логин: ${esc(acc.login)}${acc.lastLoginAt ? ` · вход ${esc(fmtDate(acc.lastLoginAt, false))}` : ' · ещё не входил'}` : 'доступ не выдан'}</div>
                </div>
                ${acc ? pill(acc.status === 'active' ? 'доступ есть' : 'закрыт', acc.status === 'active' ? 'ok' : 'muted') : pill('нет доступа', 'muted')}
                <div class="row-actions">
                  <button class="btn sm" data-acc="${s.id}">${acc ? 'Сменить пароль' : 'Выдать доступ'}</button>
                  ${acc ? `<button class="btn sm" data-invite="${s.id}">Код-приглашение</button>` : ''}
                  ${acc ? `<button class="btn sm danger" data-revoke="${s.id}">Закрыть</button>` : ''}
                </div>
              </div>`;
            })
            .join('')}</div>`
        : emptyState('Сначала добавьте учеников.');

      accBox.querySelectorAll('[data-acc]').forEach((btn) => {
        btn.onclick = () => {
          const student = state.students.find((s) => s.id === btn.dataset.acc);
          openAccountDialog(student, accounts.find((a) => a.studentId === student.id));
        };
      });
      accBox.querySelectorAll('[data-invite]').forEach((btn) => {
        btn.onclick = async () => {
          const res = await api(`/api/students/${btn.dataset.invite}/invites`, { method: 'POST' });
          modal(
            'Код-приглашение',
            `<p class="small">Передайте ученику код. Он действует до ${esc(fmtDate(res.expiresAt))} и срабатывает один раз.</p>
             <div class="code-badge">${esc(res.code)}</div>
             <p class="small mt">После ввода кода ученик сам придумает логин и пароль.</p>
             <div class="modal-actions"><button class="btn primary" id="inv-ok">Понятно</button></div>`,
            (dialog, close) => {
              dialog.querySelector('#inv-ok').onclick = close;
            },
          );
        };
      });
      accBox.querySelectorAll('[data-revoke]').forEach((btn) => {
        btn.onclick = async () => {
          if (!confirm('Закрыть доступ ученику? Он не сможет войти, пока вы снова не откроете.')) return;
          await api(`/api/students/${btn.dataset.revoke}/account/revoke`, { method: 'POST' });
          toast('Доступ закрыт');
          renderAssignments();
        };
      });
      const copy = body.querySelector('#copy-link');
      if (copy) {
        copy.onclick = async () => {
          try {
            await navigator.clipboard.writeText(`${(window.SLOVO_BASE || location.origin)}/student`);
            toast('Ссылка скопирована');
          } catch {
            toast(`${(window.SLOVO_BASE || location.origin)}/student`);
          }
        };
      }
      return;
    }

    // Список заданий
    const counts = {
      all: list.length,
      open: list.filter((a) => a.status === 'published' || a.status === 'returned').length,
      submitted: list.filter((a) => a.status === 'submitted').length,
      draft: list.filter((a) => a.status === 'draft').length,
    };
    body.innerHTML = list.length
      ? `<div class="list">${list
          .map((a) => {
            const [label, kind] = STATUS_LABEL[a.status] || [a.status, ''];
            return `<div class="assign-row">
              <div class="grow">
                <div class="row-title">${esc(a.title)}</div>
                <div class="row-sub">
                  ${esc(a.studentName || 'без ученика')}${a.dueAt ? ` · до ${esc(fmtDate(a.dueAt))}` : ''}
                  ${a.submissionCount ? ` · сдано версий: ${a.submissionCount}` : ''}
                  ${a.lastScore !== null && a.lastScore !== undefined ? ` · оценка ${a.lastScore}` : ''}
                </div>
                ${a.skill || a.topic ? `<div class="small">${esc([a.skill, a.topic].filter(Boolean).join(' · '))}</div>` : ''}
              </div>
              ${pill(KINDS[a.kind] || a.kind, 'muted')}
              ${pill(label, kind)}
              <div class="row-actions">
                ${a.status === 'draft' ? `<button class="btn sm primary" data-publish="${a.id}">Выдать</button>` : ''}
                ${a.status === 'submitted' ? `<button class="btn sm primary" data-review-tab="1">Проверить</button>` : ''}
                <button class="btn sm" data-edit="${a.id}">${a.status === 'submitted' ? 'Изменить' : 'Открыть'}</button>
              </div>
            </div>`;
          })
          .join('')}</div>
          <p class="small mt">Всего: ${counts.all} · в работе: ${counts.open} · на проверке: ${counts.submitted} · черновиков: ${counts.draft}</p>`
      : emptyState('Заданий нет. Создайте первое — это займёт минуту.');

    body.querySelectorAll('[data-edit]').forEach((btn) => {
      btn.onclick = async () => {
        const full = await api(`/api/assignments/${btn.dataset.edit}`);
        openAssignmentDialog(full);
      };
    });
    body.querySelectorAll('[data-review-tab]').forEach((btn) => {
      btn.onclick = () => {
        state.assignTab = 'check';
        renderAssignments();
      };
    });
    body.querySelectorAll('[data-publish]').forEach((btn) => {
      btn.onclick = async () => {
        try {
          await api(`/api/assignments/${btn.dataset.publish}/publish`, { method: 'POST' });
          toast('Задание выдано ученику');
          renderAssignments();
        } catch (e) {
          toast(e.message);
        }
      };
    });
  }

  function openAccountDialog(student, account) {
    const html = `
      <p class="small">Логин и пароль для входа в личный кабинет. Скажите их ученику сами — я их не показываю после сохранения.</p>
      <div class="field"><label>Логин</label><input class="input" id="ac-login" value="${esc(account?.login || loginGuess(student.fullName))}" placeholder="например: ivan.p" autocomplete="off" />
        <p class="small" style="margin:6px 0 0">Латиница, цифры, точка, дефис или подчёркивание, 3–32 символа.</p>
      </div>
      <div class="field"><label>Пароль</label><input class="input" id="ac-pass" type="text" placeholder="не короче 6 символов" autocomplete="off" /></div>
      <div class="modal-actions">
        <button class="btn" id="ac-cancel">Отмена</button>
        <button class="btn primary" id="ac-save">Сохранить</button>
      </div>
    `;
    modal(`Доступ: ${student.fullName}`, html, (dialog, close) => {
      dialog.querySelector('#ac-cancel').onclick = close;
      dialog.querySelector('#ac-save').onclick = async () => {
        const login = dialog.querySelector('#ac-login').value.trim();
        const password = dialog.querySelector('#ac-pass').value;
        if (!login || !password) return toast('Заполните логин и пароль');
        if (password.length < 6) return toast('Пароль короче 6 символов не подойдёт');
        try {
          await api(`/api/students/${student.id}/account`, { method: 'PUT', body: { login, password } });
          close();
          toast('Доступ сохранён');
          renderAssignments();
        } catch (e) {
          toast(e.message);
        }
      };
    });
  }

  function questionEditor(q = {}, index = 1) {
    return `<div class="q-editor" data-q>
      <div class="form-row">
        <div class="field"><label>Вопрос ${index}</label><input class="input" data-q-prompt value="${esc(q.prompt || '')}" placeholder="Что нужно сделать?" /></div>
        <div class="field"><label>Баллы</label><input class="input" type="number" min="1" max="100" data-q-points value="${q.points || 1}" /></div>
      </div>
      <div class="form-row">
        <div class="field"><label>Тип</label>
          <select class="select" data-q-kind>
            ${Object.entries(KINDS).map(([k, v]) => `<option value="${k}" ${q.kind === k ? 'selected' : ''}>${v}</option>`).join('')}
          </select>
        </div>
        <div class="field"><label>Правильный ответ (для автопроверки)</label><input class="input" data-q-key value="${esc(q.answerKey || '')}" placeholder="можно оставить пустым" /></div>
      </div>
      <button class="btn sm" data-q-del>Убрать</button>
    </div>`;
  }

  function openAssignmentDialog(assignment = null) {
    const isEdit = Boolean(assignment);
    const html = `
      <div class="field"><label>Название</label><input class="input" id="as-title" value="${esc(assignment?.title || '')}" placeholder="например: Пунктуация при обособлении" /></div>
      <div class="form-row">
        <div class="field"><label>Ученик</label>
          <select class="select" id="as-student">
            <option value="">Выберите позже</option>
            ${state.students.map((s) => `<option value="${s.id}" ${assignment?.studentId === s.id ? 'selected' : ''}>${esc(s.fullName)} (${s.grade})</option>`).join('')}
          </select>
        </div>
        <div class="field"><label>Срок</label><input class="input" type="datetime-local" id="as-due" value="${assignment?.dueAt ? toLocalInput(assignment.dueAt) : ''}" /></div>
      </div>
      <div class="form-row">
        <div class="field"><label>Навык</label><input class="input" id="as-skill" value="${esc(assignment?.skill || '')}" /></div>
        <div class="field"><label>Тема</label><input class="input" id="as-topic" value="${esc(assignment?.topic || '')}" /></div>
      </div>
      <div class="field"><label>Инструкция ученику</label><textarea class="textarea" id="as-instr">${esc(assignment?.instructions || '')}</textarea></div>
      <div class="field"><label>Максимальный балл (необязательно)</label><input class="input" type="number" id="as-max" value="${assignment?.maxScore ?? ''}" min="1" max="100" /></div>
      <p class="small">Вопросы нужны, если хотите автопроверку. Без вопросов ученик просто пришлёт текст, и вы проверите сами.</p>
      <div id="as-questions">${(assignment?.questions || []).map((q, i) => questionEditor(q, i + 1)).join('')}</div>
      <div class="toolbar">
        <button class="btn sm" id="as-add-q">Добавить вопрос</button>
      </div>
      <div class="modal-actions">
        ${isEdit ? '<button class="btn danger" id="as-del">Удалить</button>' : ''}
        <button class="btn" id="as-cancel">Отмена</button>
        <button class="btn primary" id="as-save">${isEdit ? 'Сохранить' : 'Создать черновик'}</button>
      </div>
    `;
    modal(isEdit ? 'Задание' : 'Новое задание', html, (dialog, close) => {
      const qBox = dialog.querySelector('#as-questions');
      const bindDel = () => {
        qBox.querySelectorAll('[data-q-del]').forEach((btn) => {
          btn.onclick = () => btn.closest('[data-q]').remove();
        });
      };
      bindDel();
      dialog.querySelector('#as-add-q').onclick = () => {
        qBox.insertAdjacentHTML('beforeend', questionEditor({}, qBox.children.length + 1));
        bindDel();
      };
      dialog.querySelector('#as-cancel').onclick = close;

      const collect = () => ({
        title: dialog.querySelector('#as-title').value.trim(),
        studentId: dialog.querySelector('#as-student').value || null,
        dueAt: dialog.querySelector('#as-due').value ? new Date(dialog.querySelector('#as-due').value).toISOString() : null,
        skill: dialog.querySelector('#as-skill').value.trim(),
        topic: dialog.querySelector('#as-topic').value.trim(),
        instructions: dialog.querySelector('#as-instr').value.trim(),
        maxScore: dialog.querySelector('#as-max').value || null,
        kind: dialog.querySelector('[data-q] [data-q-kind]')?.value || 'text',
        questions: [...qBox.querySelectorAll('[data-q]')].map((el, i) => ({
          position: i + 1,
          prompt: el.querySelector('[data-q-prompt]').value.trim(),
          kind: el.querySelector('[data-q-kind]').value,
          answerKey: el.querySelector('[data-q-key]').value.trim(),
          points: Number(el.querySelector('[data-q-points]').value) || 1,
        })).filter((q) => q.prompt),
      });

      dialog.querySelector('#as-save').onclick = async () => {
        const body = collect();
        if (!body.title) return toast('Нужно название');
        try {
          if (isEdit) await api(`/api/assignments/${assignment.id}`, { method: 'PATCH', body });
          else await api('/api/assignments', { method: 'POST', body });
          close();
          toast(isEdit ? 'Сохранено' : 'Черновик создан');
          renderAssignments();
        } catch (e) {
          toast(e.message);
        }
      };
      const del = dialog.querySelector('#as-del');
      if (del) {
        del.onclick = async () => {
          if (!confirm('Удалить задание вместе с ответами ученика?')) return;
          await api(`/api/assignments/${assignment.id}`, { method: 'DELETE' });
          close();
          toast('Задание удалено');
          renderAssignments();
        };
      }
    });
  }

  return { renderAssignments };
}
