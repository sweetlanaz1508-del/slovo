// Раздел «Резервные копии»: создание, проверка, тест восстановления, восстановление.
// Главное правило: копия считается рабочей только после успешного восстановления.

export function createBackupsView(ctx) {
  const { api, esc, view, toast, pill, emptyState, fmtDate, modal } = ctx;

  function size(bytes) {
    if (!bytes) return '0 КБ';
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} КБ`;
    return `${(bytes / 1024 / 1024).toFixed(1)} МБ`;
  }

  async function renderBackups() {
    const list = await api('/api/backups');
    const counts = await api('/api/backups/current/counts').catch(() => ({ counts: {} }));
    const totalRows = Object.values(counts.counts || {}).reduce((s, n) => s + (n || 0), 0);
    const verified = list.filter((b) => b.verified).length;

    view.innerHTML = `
      <div class="page-head">
        <div>
          <h1 class="page-title">Резервные копии</h1>
          <p class="page-sub">копий: ${list.length} · проверено: ${verified} · строк в базе: ${totalRows}</p>
        </div>
        <div class="toolbar" style="margin:0">
          <button class="btn primary" id="bk-new">Создать копию</button>
        </div>
      </div>

      <div class="card" style="background:#fcfbf8">
        <p class="small" style="margin:0">
          Копия содержит файл базы и полную выгрузку данных в переносимом виде.
          Копия считается рабочей только после успешного восстановления — поэтому у каждой есть
          проверка целостности и тест восстановления на отдельной базе. Рабочие данные при тесте не меняются.
        </p>
      </div>

      <div id="bk-body" class="mt"></div>
    `;

    const body = view.querySelector('#bk-body');
    view.querySelector('#bk-new').onclick = async () => {
      const btn = view.querySelector('#bk-new');
      btn.disabled = true;
      btn.textContent = 'Создаю…';
      try {
        const created = await api('/api/backups', { method: 'POST', body: { note: '' } });
        toast(`Копия создана: ${created.name}`);
        renderBackups();
      } catch (e) {
        toast(e.message);
        btn.disabled = false;
        btn.textContent = 'Создать копию';
      }
    };

    body.innerHTML = list.length
      ? `<div class="list">${list
          .map(
            (b) => `<div class="card" data-bk="${b.name}">
              <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:baseline">
                <div>
                  <div class="row-title">${esc(fmtDate(b.createdAt))}</div>
                  <div class="row-sub">${esc(b.name)}${b.note ? ` · ${esc(b.note)}` : ''}</div>
                  <div class="small">строк: ${b.totalRows ?? '—'} · файл: ${size(b.dbBytes)}</div>
                </div>
                ${b.verified ? pill('проверена', 'ok') : pill('не проверена', 'warn')}
              </div>
              ${b.verifyDetail ? `<p class="small mt">${esc(b.verifyDetail)}</p>` : ''}
              <div class="toolbar mt">
                <button class="btn sm" data-verify="${b.name}">Проверить</button>
                <button class="btn sm" data-test="${b.name}">Тест восстановления</button>
                <button class="btn sm" data-restore="${b.name}">Восстановить</button>
                <a class="btn sm" href="/api/backups/${encodeURIComponent(b.name)}/db">Скачать базу</a>
                <a class="btn sm" href="/api/backups/${encodeURIComponent(b.name)}/json">Скачать JSON</a>
              </div>
            </div>`,
          )
          .join('')}</div>`
      : emptyState('Копий пока нет. Создайте первую — это займёт секунду.');

    body.querySelectorAll('[data-verify]').forEach((btn) => {
      btn.onclick = async () => {
        btn.disabled = true;
        btn.textContent = 'Проверяю…';
        try {
          const res = await api(`/api/backups/${btn.dataset.verify}/verify`, { method: 'POST' });
          toast(res.ok ? 'Копия целая, данные совпадают' : `Проблемы: ${res.problems.join('; ')}`);
          renderBackups();
        } catch (e) {
          toast(e.message);
          btn.disabled = false;
          btn.textContent = 'Проверить';
        }
      };
    });

    body.querySelectorAll('[data-test]').forEach((btn) => {
      btn.onclick = async () => {
        btn.disabled = true;
        btn.textContent = 'Проверяю…';
        try {
          const res = await api(`/api/backups/${btn.dataset.test}/test`, { method: 'POST' });
          if (res.ok) {
            toast(`Тест пройден: ${res.totalRows} строк, временная база удалена`);
          } else {
            toast(`Тест не пройден: ${res.problems.join('; ')}`);
          }
          renderBackups();
        } catch (e) {
          toast(e.message);
          btn.disabled = false;
          btn.textContent = 'Тест восстановления';
        }
      };
    });

    body.querySelectorAll('[data-restore]').forEach((btn) => {
      btn.onclick = () => confirmRestore(btn.dataset.restore);
    });
  }

  function confirmRestore(name) {
    const html = `
      <p class="small">
        Данные в базе будут заменены содержимым копии <strong>${esc(name)}</strong>.
        Перед заменой автоматически создаётся предохранительная копия текущего состояния,
        так что откатиться можно будет всегда.
      </p>
      <div class="field"><label>Чтобы подтвердить, введите слово ВОССТАНОВИТЬ</label>
        <input class="input" id="rs-word" placeholder="ВОССТАНОВИТЬ" autocomplete="off" /></div>
      <div class="modal-actions">
        <button class="btn" id="rs-cancel">Отмена</button>
        <button class="btn danger" id="rs-go">Восстановить</button>
      </div>
    `;
    modal('Восстановление из копии', html, (dialog, close) => {
      dialog.querySelector('#rs-cancel').onclick = close;
      dialog.querySelector('#rs-go').onclick = async () => {
        const word = dialog.querySelector('#rs-word').value.trim().toUpperCase();
        if (word !== 'ВОССТАНОВИТЬ') return toast('Введите слово ВОССТАНОВИТЬ');
        const go = dialog.querySelector('#rs-go');
        go.disabled = true;
        go.textContent = 'Восстанавливаю…';
        try {
          const res = await api(`/api/backups/${name}/restore`, { method: 'POST', body: {} });
          close();
          if (res.ok) {
            toast(`Восстановлено. Строк: ${Object.values(res.after || {}).reduce((s, n) => s + (n || 0), 0)}`);
          } else {
            toast(`Восстановлено с замечаниями: ${(res.mismatches || []).join('; ') || 'нарушены ссылки'}`);
          }
          renderBackups();
        } catch (e) {
          toast(e.message);
          go.disabled = false;
          go.textContent = 'Восстановить';
        }
      };
    });
  }

  return { renderBackups };
}
