// Доски преподавателя: создание, рисование, публикация ученику.

export function createBoardsView(ctx) {
  const { api, esc, view, modal, toast, pill, emptyState, fmtDate, state } = ctx;

  async function renderBoards() {
    if (!state.students.length) state.students = await api('/api/students');
    const boards = await api('/api/boards');

    view.innerHTML = `
      <div class="page-head">
        <div>
          <h1 class="page-title">Интерактивная доска</h1>
          <p class="page-sub">рисуйте сами или вместе с учеником</p>
        </div>
        <button class="btn primary" id="b-add">Новая доска</button>
      </div>
      <div id="b-list"></div>
      <div id="b-stage" class="mt"></div>
    `;

    const listBox = view.querySelector('#b-list');
    listBox.innerHTML = boards.length
      ? `<div class="grid">${boards
          .map(
            (b) => `<div class="card">
              <div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline">
                <div class="row-title">${esc(b.title)}</div>
                ${b.published ? pill('опубликована', 'ok') : pill('черновик', 'muted')}
              </div>
              <div class="row-sub mt">${esc(b.studentName || 'без ученика')} · страниц: ${b.pageCount ?? 1} · изменена ${esc(fmtDate(b.updatedAt, false))}</div>
              <div class="toolbar mt">
                <button class="btn sm primary" data-open="${b.id}">Открыть</button>
                <button class="btn sm" data-pub="${b.id}">${b.published ? 'Снять публикацию' : 'Показать ученику'}</button>
                <button class="btn sm danger" data-del="${b.id}">Удалить</button>
              </div>
            </div>`,
          )
          .join('')}</div>`
      : emptyState('Досок нет. Создайте первую — привяжите к ученику или занятию.');

    listBox.querySelectorAll('[data-open]').forEach((btn) => {
      btn.onclick = () => openBoardView(btn.dataset.open);
    });
    listBox.querySelectorAll('[data-pub]').forEach((btn) => {
      btn.onclick = async () => {
        const board = boards.find((b) => b.id === btn.dataset.pub);
        await api(`/api/boards/${board.id}/publish`, { method: 'POST', body: { published: !board.published } });
        toast(board.published ? 'Публикация снята' : 'Ученик увидит доску в своём кабинете');
        renderBoards();
      };
    });
    listBox.querySelectorAll('[data-del]').forEach((btn) => {
      btn.onclick = async () => {
        if (!confirm('Удалить доску?')) return;
        await api(`/api/boards/${btn.dataset.del}`, { method: 'DELETE' });
        toast('Доска удалена');
        renderBoards();
      };
    });
    view.querySelector('#b-add').onclick = () => openBoardDialog();
  }

  function openBoardDialog() {
    const html = `
      <div class="field"><label>Название</label><input class="input" id="bd-title" value="Доска" /></div>
      <div class="field"><label>Ученик</label>
        <select class="select" id="bd-student">
          <option value="">Без ученика</option>
          ${state.students.map((s) => `<option value="${s.id}">${esc(s.fullName)} (${s.grade})</option>`).join('')}
        </select>
      </div>
      <div class="modal-actions">
        <button class="btn" id="bd-cancel">Отмена</button>
        <button class="btn primary" id="bd-save">Создать</button>
      </div>
    `;
    modal('Новая доска', html, (dialog, close) => {
      dialog.querySelector('#bd-cancel').onclick = close;
      dialog.querySelector('#bd-save').onclick = async () => {
        const body = {
          title: dialog.querySelector('#bd-title').value.trim() || 'Доска',
          studentId: dialog.querySelector('#bd-student').value || null,
        };
        const board = await api('/api/boards', { method: 'POST', body });
        close();
        toast('Доска создана');
        openBoardView(board.id);
      };
    });
  }

  async function openBoardView(boardId) {
    const board = await api(`/api/boards/${boardId}`);
    view.innerHTML = `
      <div class="page-head">
        <div>
          <button class="btn ghost sm" id="b-back">← Доски</button>
          <h1 class="page-title" style="margin-top:8px">${esc(board.title)}</h1>
          <p class="page-sub">${board.published ? 'видна ученику' : 'черновик — ученик не видит'} · ревизия ${board.revision}</p>
        </div>
        <div class="toolbar" style="margin:0">
          <button class="btn" id="b-save">Сохранить</button>
          <button class="btn" id="b-clear">Очистить</button>
        </div>
      </div>
      <div id="board-root"></div>
      <p class="small mt" id="b-status">Изменения сохраняются по кнопке. Черновик не виден ученику.</p>
    `;
    view.querySelector('#b-back').onclick = () => renderBoards();

    const root = view.querySelector('#board-root');
    let dirty = false;
    const boardApi = await import('/board-canvas.js');
    const instance = boardApi.mountBoard(root, {
      data: board.data,
      onChange: () => {
        dirty = true;
        view.querySelector('#b-status').textContent = 'Есть несохранённые изменения.';
      },
    });

    view.querySelector('#b-save').onclick = async () => {
      const res = await api(`/api/boards/${board.id}`, {
        method: 'PUT',
        body: { data: instance.getData(), expectedRevision: board.revision },
      });
      if (res.conflict) {
        toast('Доска изменена в другом месте — показываю свежую версию');
        instance.setData(res.board.data);
        return;
      }
      dirty = false;
      view.querySelector('#b-status').textContent = `Сохранено. Ревизия ${res.board.revision}.`;
      toast('Сохранено');
    };

    view.querySelector('#b-clear').onclick = async () => {
      if (!confirm('Очистить все страницы доски?')) return;
      const res = await api(`/api/boards/${board.id}/clear`, { method: 'POST' });
      instance.setData(res.data);
      toast('Доска очищена');
    };
  }

  return { renderBoards };
}
