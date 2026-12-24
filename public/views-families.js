// Семьи, подписки и заявки на занятия. Раздел владельца внутри «Администрирования».
export function createFamiliesView(ctx) {
  const { api, esc, view, toast } = ctx;
  const d = (iso) => (iso ? new Date(iso).toLocaleDateString('ru-RU') : '—');
  const ST = { trial: 'пробный период', active: 'оплачена', expired: 'закончилась', none: 'нет' };
  const RS = { new: 'новая', accepted: 'принята', done: 'проведена', cancelled: 'отменена' };

  async function render() {
    view.innerHTML = '<div class="page-head"><div><h1 class="page-title">Семьи и подписки</h1><p class="page-sub">Загружаю…</p></div></div>';
    let data;
    try { data = await api('/api/admin/families'); } catch (e) { view.innerHTML = `<div class="page-head"><div><h1 class="page-title">Семьи и подписки</h1><p class="page-sub">Не удалось загрузить: ${esc(e.message || '')}</p></div></div>`; return; }
    const fam = data.families;
    const reqs = fam.flatMap((f) => f.requests.map((r) => ({ ...r, contact: f.contact }))).filter((r) => r.status === 'new' || r.status === 'accepted');
    view.innerHTML = `
      <div class="page-head"><div><h1 class="page-title">Семьи и подписки</h1><p class="page-sub">Родители, дети, оплата вручную и заявки на занятия с репетитором</p></div>
        <div class="toolbar" style="margin:0"><button class="btn" id="fm-back">← Администрирование</button></div></div>
      <section class="card ad-c ad-wide"><h2>Заявки на занятия · ${reqs.length}</h2>
        ${reqs.length ? `<div class="ad-scroll"><table class="ad-t"><thead><tr><th>Родитель</th><th>Ребёнок</th><th>Тема</th><th>Что пробовали</th><th>Статус</th><th></th></tr></thead><tbody>${reqs.map((r) => `<tr><td>${esc(r.contact)}</td><td>${esc(r.alias)}, ${r.grade} кл.</td><td>${esc(r.topic) || '—'}</td><td>${esc(r.tried) || '—'}</td><td>${RS[r.status] || esc(r.status)}</td><td>${r.status === 'new' ? `<button class="btn sm" data-rs="${esc(r.id)}" data-s="accepted">Принять</button> ` : ''}<button class="btn sm" data-rs="${esc(r.id)}" data-s="done">Проведена</button> <button class="btn sm" data-rs="${esc(r.id)}" data-s="cancelled">Отменить</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="ad-note">Новых заявок нет.</p>'}
      </section>
      <section class="card ad-c ad-wide"><h2>Родители · ${fam.length}</h2>
        ${fam.length ? `<div class="ad-scroll"><table class="ad-t"><thead><tr><th>Контакт</th><th>Дети</th><th>Подписка</th><th>До</th><th>Отметить оплату</th></tr></thead><tbody>${fam.map((f) => `<tr><td>${esc(f.contact)}<div class="small">с ${d(f.createdAt)}</div></td><td>${f.children.map((c) => `${esc(c.alias)} (${c.grade})`).join(', ') || '—'}</td><td>${ST[f.subscription.state] || '—'}</td><td>${d(f.subscription.periodEnd)}</td><td><input class="input" style="width:90px" type="number" min="0" placeholder="₽" data-pr="${esc(f.id)}" aria-label="Сумма"> <select data-pk="${esc(f.id)}" aria-label="Пакет"><option value="0">только цифровой учитель</option><option value="2">с репетитором: 2 занятия</option><option value="4">с репетитором: 4 занятия</option><option value="8">с репетитором: 8 занятий</option></select> <button class="btn sm primary" data-pd="${esc(f.id)}">Оплачено на 30 дней</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="ad-note">Родителей пока нет. Регистрация для посторонних закрыта, пока не включена настройка запуска.</p>'}
        <p class="ad-note">Оплату вы принимаете сами (перевод или счёт), здесь только отмечаете, что она получена. Сумма нужна для вашей статистики.</p>
      </section>`;
    view.querySelector('#fm-back').onclick = () => ctx.navigate('admin');
    view.querySelectorAll('[data-rs]').forEach((b) => { b.onclick = async () => { await api(`/api/admin/lesson-requests/${b.dataset.rs}`, { method: 'PUT', body: { status: b.dataset.s } }); render(); }; });
    view.querySelectorAll('[data-pd]').forEach((b) => { b.onclick = async () => {
      const pr = view.querySelector(`[data-pr="${b.dataset.pd}"]`);
      try { await api(`/api/admin/families/${b.dataset.pd}/paid`, { method: 'POST', body: { days: 30, priceRub: pr && pr.value ? Number(pr.value) : 0, lessons: Number((view.querySelector(`[data-pk="${b.dataset.pd}"]`) || {}).value) || 0 } }); toast('Оплата отмечена'); render(); } catch (e) { toast(e.message || 'Не получилось'); }
    }; });
  }
  return { render };
}
