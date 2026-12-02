// Настройки преподавателя: оформление, уведомления, реквизиты для оплаты, служебные сведения.
// Резервные копии выполняются автоматически и в пользовательские настройки не вынесены.

import { TEACHER_WALLS, currentWall, setWall, setCustomWall, hasCustom, resizeToDataUrl } from './teacher-wall.js';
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
      <section class="card st-sec"><h2>Обои кабинета</h2>
        <p class="small">Обои ложатся под интерфейс: логотип SLOVO, меню и карточки остаются на месте.</p>
        <div class="tw-grid" role="radiogroup" aria-label="Обои">${Object.entries(TEACHER_WALLS).map(([k, t]) => `<button type="button" role="radio" class="tw-tile" data-w="${k}" aria-checked="${currentWall() === k}"><span class="tw-prev" ${k === 'plain' ? '' : `style="--tw-bg:var(--tw-${k})"`} data-twall-prev="${k}"></span><span>${t}</span></button>`).join('')}</div>
        <label class="btn sm">Своя картинка <input type="file" id="tw-file" accept="image/*" hidden></label>
        ${hasCustom() ? '<button class="btn sm ghost" id="tw-own">Показать мою картинку</button>' : ''}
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
    view.querySelectorAll('[data-w]').forEach((b) => { b.onclick = () => { setWall(b.dataset.w); renderSettings(); }; });
    view.querySelector('#tw-own')?.addEventListener('click', () => { setWall('custom'); renderSettings(); });
    view.querySelector('#tw-file')?.addEventListener('change', async (e) => { const f = e.target.files[0]; if (!f) return; try { setCustomWall(await resizeToDataUrl(f)); renderSettings(); } catch (er) { alert(er.message); } });
    view.querySelectorAll('[data-n]').forEach((c) => { c.onchange = () => { const v = readN(); v[c.dataset.n] = c.checked; try { localStorage.setItem(NOTE_KEY, JSON.stringify(v)); } catch { /* */ } }; });
    view.querySelector('#st-pay').onsubmit = async (e) => {
      e.preventDefault();
      try { await api('/api/settings/payment', { method: 'PUT', body: { text: view.querySelector('#st-pt').value, link: view.querySelector('#st-pl').value } }); toast('Сохранено'); } catch (err) { toast(err.message); }
    };
  }
  return { renderSettings };
}
