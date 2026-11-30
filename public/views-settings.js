// Настройки преподавателя: оформление, уведомления, реквизиты для оплаты, служебные сведения.
// Резервные копии выполняются автоматически и в пользовательские настройки не вынесены.

const NOTE_KEY = 'slovo-notify';
const NOTES = [
  ['homework', 'Ученик сдал домашнюю работу'],
  ['lesson', 'Напоминание о занятии за час'],
  ['review', 'Пора повторить тему с учеником'],
  ['moved', 'Ученик перенёс или отменил занятие'],
];

export function createSettingsView(ctx) {
  const { api, esc, view, toast } = ctx;
  const readN = () => { try { return JSON.parse(localStorage.getItem(NOTE_KEY) || '{}'); } catch { return {}; } };

  async function renderSettings() {
    const fin = await api('/api/finance').catch(() => ({}));
    const n = readN();
    const theme = document.documentElement.dataset.theme || 'minimal';
    view.innerHTML = `<div class="st">
      <div class="page-head"><div><h1 class="page-title">Настройки</h1><p class="page-sub">аккаунт, уведомления и параметры кабинета</p></div></div>
      <section class="card st-sec"><h2>Оформление кабинета</h2>
        <div class="bs-chips" role="group" aria-label="Тема"><button class="btn sm ${theme === 'minimal' ? 'primary' : ''}" data-th="minimal">Светлая</button><button class="btn sm ${theme === 'tech' ? 'primary' : ''}" data-th="tech">Тёмная</button></div>
        <p class="small">Выбор запоминается в этом браузере.</p></section>
      <section class="card st-sec"><h2>Уведомления</h2>
        ${NOTES.map(([k, t]) => `<label class="st-chk"><input type="checkbox" data-n="${k}" ${n[k] === false ? '' : 'checked'}> ${t}</label>`).join('')}
        <p class="small">Уведомления собираются в блоке «Актуальные задачи» на главной.</p></section>
      <section class="card st-sec"><h2>Как ученику оплатить занятие</h2>
        <p class="small">Ученик увидит это в своём кабинете рядом со стоимостью. Платформа деньги не принимает и не переводит.</p>
        <form id="st-pay"><textarea id="st-pt" rows="2" class="input" placeholder="Например: перевод по СБП на +7 900 000-00-00">${esc(fin.payInfo || '')}</textarea>
        <input id="st-pl" type="url" class="input" placeholder="Ссылка на оплату (необязательно)" value="${esc(fin.payLink || '')}" aria-label="Ссылка на оплату">
        <button class="btn primary" type="submit">Сохранить</button></form></section>
      <section class="card st-sec"><h2>Доступ учеников</h2><p class="small">Доступ в кабинет создаётся сам, когда в карточке ученика выбран статус «Продолжает занятия». Вручную ничего заводить не нужно.</p></section>
    </div>`;
    view.querySelectorAll('[data-th]').forEach((b) => { b.onclick = () => { document.querySelector(`[data-theme-btn="${b.dataset.th}"]`)?.click(); document.documentElement.dataset.theme = b.dataset.th; try { localStorage.setItem('slovo-theme', b.dataset.th); } catch { /* */ } renderSettings(); }; });
    view.querySelectorAll('[data-n]').forEach((c) => { c.onchange = () => { const v = readN(); v[c.dataset.n] = c.checked; try { localStorage.setItem(NOTE_KEY, JSON.stringify(v)); } catch { /* */ } }; });
    view.querySelector('#st-pay').onsubmit = async (e) => {
      e.preventDefault();
      try { await api('/api/settings/payment', { method: 'PUT', body: { text: view.querySelector('#st-pt').value, link: view.querySelector('#st-pl').value } }); toast('Сохранено'); } catch (err) { toast(err.message); }
    };
  }
  return { renderSettings };
}
