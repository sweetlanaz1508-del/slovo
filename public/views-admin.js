// Администрирование: техническая сводка владельца. Только чтение; правки — в соответствующих разделах.
export function createAdminView(ctx) {
  const { api, esc, view, navigate } = ctx;
  const mb = (b) => (b == null ? '—' : b < 1048576 ? `${Math.round(b / 1024)} КБ` : b < 1073741824 ? `${(b / 1048576).toFixed(1)} МБ` : `${(b / 1073741824).toFixed(1)} ГБ`);
  const dur = (s) => (s < 90 ? `${s} с` : s < 5400 ? `${Math.round(s / 60)} мин` : s < 172800 ? `${Math.round(s / 3600)} ч` : `${Math.round(s / 86400)} дн`);
  const dt = (iso) => { if (!iso) return '—'; const d = new Date(iso); return Number.isNaN(+d) ? '—' : d.toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); };
  const kv = (rows) => `<dl class="ad-kv">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;

  async function renderAdmin() {
    view.innerHTML = '<div class="page-head"><div><h1 class="page-title">Администрирование</h1><p class="page-sub">Загружаю сводку…</p></div></div>';
    let d;
    try { d = await api('/api/admin/overview'); } catch (e) { view.innerHTML = `<div class="page-head"><div><h1 class="page-title">Администрирование</h1><p class="page-sub">Не удалось получить сводку: ${esc(e.message || e)}</p></div></div>`; return; }
    const tot = d.content.grades.reduce((a, g) => ({ topics: a.topics + g.topics, rules: a.rules + g.rules, exercises: a.exercises + g.exercises, olympiad: a.olympiad + g.olympiad }), { topics: 0, rules: 0, exercises: 0, olympiad: 0 });
    const b = d.backups;
    const warn = [];
    if (!b.total) warn.push('Резервных копий нет. Создайте первую в разделе «Резервные копии».');
    else if (!b.verified) warn.push('Ни одна копия не проверена восстановлением.');
    if (d.disk && d.disk.freeBytes < 500 * 1048576) warn.push('Мало свободного места на диске.');
    if (!d.access.codeSet) warn.push('Код доступа не задан.');
    view.innerHTML = `
      <div class="page-head"><div><h1 class="page-title">Администрирование</h1><p class="page-sub">Техническая часть платформы: состояние, данные, учебная база, копии</p></div>
        <div class="toolbar" style="margin:0"><button class="btn" id="ad-back">← В кабинет преподавателя</button></div></div>
      ${warn.length ? `<div class="ad-warn" role="status">${warn.map((w) => `<p>${esc(w)}</p>`).join('')}</div>` : '<div class="ad-ok">Всё в порядке: замечаний нет.</div>'}
      <div class="ad-grid">
        <section class="card ad-c"><h2>Платформа</h2>${kv([
          ['Версия', esc(d.app.version)],
          ['Последняя правка', d.app.git ? `${esc(d.app.git.commit)} · ${esc(dt(d.app.git.date))}<br><small>${esc(d.app.git.message)}</small>` : 'нет данных'],
          ['Где запущена', esc(d.access.hosting)],
          ['Работает без перезапуска', esc(dur(d.app.uptimeSec))],
          ['Node.js', esc(d.app.node)],
        ])}</section>
        <section class="card ad-c"><h2>База данных</h2>${kv([
          ['Размер', mb(d.db.sizeBytes)],
          ['Ученики', d.db.rows.students ?? '—'], ['Занятия', d.db.rows.lessons ?? '—'], ['Задания', d.db.rows.assignments ?? '—'], ['Доски', d.db.rows.boards ?? '—'],
          ['Свободно на диске', d.disk ? `${mb(d.disk.freeBytes)} из ${mb(d.disk.totalBytes)}` : '—'],
        ])}</section>
        <section class="card ad-c"><h2>Резервные копии</h2>${kv([
          ['Всего копий', b.total], ['Проверено восстановлением', b.verified],
          ['Последняя', b.last ? `${esc(dt(b.last.createdAt))} ${b.last.verified ? '· проверена' : '· не проверена'}` : 'нет'],
        ])}<div class="ad-act"><button class="btn sm" data-go="backups">Открыть копии</button></div></section>
        <section class="card ad-c"><h2>Доступ</h2>${kv([
          ['Код доступа', d.access.codeSet ? 'задан' : '<b>не задан</b>'],
          ['Источник кода', d.access.envCode ? 'переменная окружения хостинга' : 'файл на компьютере'],
          ['Люди и роли', 'пока один владелец'],
        ])}<p class="ad-note">Роли «преподаватель» и «методист» появятся следующим шагом.</p></section>
      </div>
      <section class="card ad-c ad-wide"><h2>Учебная база</h2>
        <p class="ad-note">Правила и упражнения, которые платформа показывает ученикам. Источников-описаний: ${d.content.sourceFiles} (карты книг: ${d.content.sourceMaps}). Тексты книг в этих описаниях не хранятся.</p>
        <div class="ad-scroll"><table class="ad-t"><thead><tr><th>Класс</th><th>Темы</th><th>Правила</th><th>Упражнения</th><th>Олимпиада</th></tr></thead><tbody>
          ${d.content.grades.map((g) => `<tr><td>${g.grade}</td><td>${g.topics}</td><td>${g.rules}</td><td>${g.exercises}</td><td>${g.olympiad}</td></tr>`).join('')}
        </tbody><tfoot><tr><th>Всего</th><th>${tot.topics}</th><th>${tot.rules}</th><th>${tot.exercises}</th><th>${tot.olympiad}</th></tr></tfoot></table></div>
      </section>`;
    view.querySelector('#ad-back').onclick = () => navigate('overview');
    view.querySelectorAll('[data-go]').forEach((x) => { x.onclick = () => navigate(x.dataset.go); });
  }
  return { renderAdmin };
}
