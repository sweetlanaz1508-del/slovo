const app = document.getElementById('app');
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const api = async (u, m = 'GET', b) => {
  const r = await fetch('/api/admin' + u, { method: m, headers: { 'Content-Type': 'application/json' }, body: b ? JSON.stringify(b) : undefined });
  if (r.status === 401 && u !== '/login') { login(); throw new Error('login'); }
  return r.json();
};
const ST = { new: ['создан', 'mu'], consented: ['согласие получено', 'mu'], in_progress: ['проходит', 'warn'], submitted: ['ждёт проверки', 'bad'], reviewed: ['проверен', 'ok'], report_ready: ['отчёт готов', 'ok'] };
const ST_EXT = n => n ? `<span class="pill bad">письменных ждут разбора: ${n}</span>` : '';
const fmt = d => d ? new Date(d).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
const copy = (t, b) => navigator.clipboard.writeText(t).then(() => { const o = b.textContent; b.textContent = 'Скопировано'; setTimeout(() => b.textContent = o, 1400); }, () => prompt('Скопируйте ссылку', t));

function login(msg) {
  app.innerHTML = `<h1>Вход для владельца</h1><div class="card"><p class="mu">Код хранится в файле <span class="mono">data/admin-code.txt</span> рядом с сайтом.</p>
  <input type="text" id="c" autocomplete="off" placeholder="Код доступа" aria-label="Код доступа"><div id="e">${msg ? `<div class="err">${esc(msg)}</div>` : ''}</div><p></p><button class="btn pri" id="go">Войти</button></div>`;
  const go = async () => { const r = await api('/login', 'POST', { code: document.getElementById('c').value }).catch(() => ({})); if (r.ok) list(); else login('Неверный код'); };
  document.getElementById('go').onclick = go; document.getElementById('c').onkeydown = e => e.key === 'Enter' && go();
}
async function list() {
  const { orders, schools } = await api('/orders');
  app.innerHTML = `<h1>Заказы</h1>
  <div class="card"><div class="row"><input type="text" id="lb" maxlength="60" placeholder="Метка заказа без ФИО ребёнка, например «Заказ 1, 4 «Б»»" style="flex:1 1 280px" aria-label="Метка">
  <select id="gl" style="width:auto;flex:0 1 260px" aria-label="Тип отчёта"><option value="gaps">Карта пробелов</option><option value="admission">Готовность к школе</option></select></div>
  <div id="sc" hidden style="margin-top:12px"><p class="sm mu" style="margin:0 0 6px">Выберите до трёх школ. Школы без официальных требований помечены: отчёт честно напишет, что требования не подтверждены.</p>
  <div class="opts" style="grid-template-columns:repeat(auto-fill,minmax(250px,1fr))">${(schools || []).map(s => `<label class="chk" style="margin:2px 0"><input type="checkbox" value="${s.id}"><span>${esc(s.name)} ${s.level === 'official' ? '<span class="pill ok">официально</span>' : '<span class="pill mu">не подтверждено</span>'}</span></label>`).join('')}</div></div>
  <div class="row" style="margin-top:12px"><button class="btn pri" id="new">Создать заказ и ссылку</button></div>
  <p class="mu sm" style="margin:10px 0 0">Метка нужна только вам. Не пишите в ней фамилии и школу.</p></div>
  ${orders.length ? orders.map(o => { const s = ST[o.status] || [o.status, 'mu']; return `<div class="card"><div class="row"><b>${esc(o.label || 'Заказ ' + o.id)}</b>${o.goal === 'admission' ? '<span class="pill warn">готовность к школе</span>' : ''}<span class="pill ${s[1]}">${s[0]}</span>${ST_EXT(o.ext_pending)}<span class="sp"></span><span class="mu sm">${fmt(o.created_at)}</span></div>
   <div class="row" style="margin-top:12px"><button class="btn" data-copy="${location.origin}/d/${o.token}">Скопировать ссылку для ребёнка</button>
   ${o.status === 'report_ready' ? `<button class="btn" data-copy="${location.origin}/r/${o.report_token}">Скопировать ссылку на отчёт</button>` : ''}
   <button class="btn pri" data-open="${o.id}">${o.ext_pending ? 'Разобрать письменные' : 'Открыть'}</button>
   <button class="btn" data-del="${o.id}" aria-label="Удалить заказ">Удалить</button></div></div>`; }).join('') : '<p class="mu">Заказов пока нет. Создайте первый и отправьте родителю ссылку.</p>'}`;
  const gl = document.getElementById('gl'), sc = document.getElementById('sc');
  gl.onchange = () => { sc.hidden = gl.value !== 'admission'; };
  sc.addEventListener('change', e => { const on = [...sc.querySelectorAll('input:checked')]; if (on.length > 3) { e.target.checked = false; } });
  document.getElementById('new').onclick = async () => { await api('/orders', 'POST', { label: document.getElementById('lb').value, goal: gl.value, schools: [...sc.querySelectorAll('input:checked')].map(i => i.value) }); list(); };
  app.querySelectorAll('[data-copy]').forEach(b => b.onclick = () => copy(b.dataset.copy, b));
  app.querySelectorAll('[data-open]').forEach(b => b.onclick = () => order(b.dataset.open));
  app.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { if (b.dataset.arm) { api('/orders/' + b.dataset.del, 'DELETE').then(list); } else { b.dataset.arm = 1; b.textContent = 'Точно удалить все ответы?'; setTimeout(() => { b.dataset.arm = ''; b.textContent = 'Удалить'; }, 4000); } });
}
function ansText(it, a) {
  if (!a) return '<span class="mu">нет ответа</span>';
  if (a.skip) return '<span class="pill warn">отмечено «ещё не проходили»</span>';
  const v = a.v;
  if (it.format === 'choice') return esc(v + '. ' + ((it.options.find(o => o.id === v) || {}).text || ''));
  if (it.format === 'multi') return esc((v || []).join(', '));
  if (Array.isArray(v)) return esc(v.join(' · '));
  if (v && typeof v === 'object' && ('ink' in v || 'audio' in v || 'text' in v)) {
    const safe = x => /^data:(image|audio)\/[\w.+-]+(;codecs=[\w.,-]+)?;base64,[A-Za-z0-9+/=]+$/.test(x || '');
    return (v.text ? `<div>${esc(v.text).replace(/\n/g, '<br>')}</div>` : '') +
      (v.audio && safe(v.audio) ? `<div class="sm mu" style="margin-top:6px">Голосовая запись${v.audioSecs ? ' (' + v.audioSecs + ' с)' : ''}</div><audio controls src="${v.audio}" style="max-width:100%"></audio>` : '') +
      (v.ink && safe(v.ink) ? `<div class="sm mu" style="margin-top:6px">Запись от руки</div><img src="${v.ink}" alt="Ответ от руки" style="max-width:100%;border:1px solid var(--ln);border-radius:12px;background:#fff">` : '');
  }
  if (v && typeof v === 'object') return esc(Object.entries(v).map(([k, x]) => k + ': ' + x).join('; '));
  return esc(v).replace(/\n/g, '<br>');
}
function keyText(it) {
  if (!it.autoCheck && it.format !== 'short') return '';
  const k = it.key; if (k == null) return '';
  if (it.format === 'choice') return k + '. ' + (it.options.find(o => o.id === k) || {}).text;
  if (it.format === 'multi') return k.join(', ');
  if (Array.isArray(k)) return k.join(' · ');
  if (typeof k === 'object') return Object.entries(k).map(([a, b]) => a + ': ' + b).join('; ');
  return k;
}
async function order(id) {
  const D = await api('/orders/' + id);
  const o = D.order, rev = D.reviews, ready = ['submitted', 'reviewed', 'report_ready'].includes(o.status);
  let h = `<p><button class="btn" id="back">← К заказам</button></p><h1>${esc(o.label || 'Заказ ' + o.id)}</h1>
  <div class="row" style="margin-bottom:14px"><span class="pill ${(ST[o.status] || [0, 'mu'])[1]}">${(ST[o.status] || [o.status])[0]}</span><span class="mu sm">отправлено: ${fmt(o.submitted_at) || 'ещё нет'}</span></div>
  ${o.conditions ? `<div class="card"><b>Условия (со слов взрослого):</b> ${esc(o.conditions)}</div>` : ''}
  ${ready ? '<div class="card">Базовый отчёт сформировался автоматически при отправке. Письменные задания (помечены «доп. услуга») оцениваете вы по рубрике: после «Обновить отчёт» они появятся у родителя.</div>' : '<div class="card hl">Ребёнок ещё не отправил работу. Уже сохранённые ответы видно ниже.</div>'}
  <div class="card sm"><b>Коды помощи:</b> ${Object.entries(D.helpCodes).map(([k, v]) => `<b>${k}</b> — ${esc(v)}`).join('; ')}. Если вы подсказывали по содержанию, ставьте П.</div>`;
  for (const sp of D.spec) {
    h += `<h2>${esc(sp.name)}</h2>`;
    for (const it of D.items.filter(i => i.area === sp.area)) {
      const a = D.answers[it.id], r = rev[it.id], lv = r?.levels_json ? JSON.parse(r.levels_json) : [];
      const help = r?.help_code || (a ? (a.skip ? '?' : 'С') : '?');
      h += `<div class="card" data-item="${it.id}"><div class="row"><b>${it.id}</b><span class="mu">${esc(it.skillName)} · ${esc(it.action)}</span>${it.tier === 'extended' ? '<span class="pill warn">письменное, доп. услуга</span>' : ''}<span class="sp"></span>${a?.timeSec ? `<span class="mu sm">${a.timeSec} с</span>` : ''}${r ? `<span class="pill ${r.source === 'expert' ? 'ok' : 'mu'}">${r.source === 'expert' ? 'оценено вами' : r.source === 'auto' ? 'авто' : 'ждёт оценки'}</span>` : ''}</div>
      <p style="margin:8px 0 2px"><b>${esc(it.instruction)}</b></p>${it.stem ? `<p class="mu" style="margin:0 0 8px">${esc(it.stem)}</p>` : ''}
      <div class="ev"><div class="mu sm">Ответ ребёнка</div><div>${ansText(it, a)}</div>${keyText(it) ? `<div class="mu sm" style="margin-top:8px">Ключ</div><div>${esc(keyText(it))}</div>` : ''}</div>`;
      if (!it.autoCheck) {
        h += `<div class="sm mu">Рубрика:</div>` + it.rubric.map((c, i) => `<div class="row" style="margin:6px 0"><span style="flex:1 1 260px">${esc(c.criterion)}</span><select data-lv="${i}" style="width:auto;flex:0 1 330px" aria-label="${esc(c.criterion)}"><option value="">выберите</option>${Object.entries(c.levels).sort((x, y) => y[0] - x[0]).map(([k, t]) => `<option value="${k}" ${String(lv[i]) === k ? 'selected' : ''}>${k} — ${esc(t)}</option>`).join('')}</select></div>`).join('');
      } else {
        h += `<div class="row"><label class="sm">Баллы (из ${it.autoCheck ? (r?.max ?? '') : ''}):</label><input type="text" data-score value="${r ? r.score : ''}" style="width:80px"><span class="mu sm">${r?.source === 'auto' ? 'посчитано автоматически, можно исправить' : ''}</span></div>`;
      }
      h += `<div class="row" style="margin-top:10px"><label class="sm">Код помощи</label><select data-help style="width:auto">${Object.keys(D.helpCodes).map(k => `<option ${k === help ? 'selected' : ''}>${k}</option>`).join('')}</select>
      <input type="text" data-err placeholder="Тип ошибки (кратко)" value="${esc(r?.error_type || '')}" style="flex:1 1 200px"><input type="text" data-com placeholder="Комментарий для отчёта" value="${esc(r?.comment || '')}" style="flex:2 1 260px"></div>
      ${it.typicalErrors?.length ? `<p class="mu sm" style="margin:8px 0 0">Типичные ошибки: ${esc(it.typicalErrors.join('; '))}</p>` : ''}
      <div class="row" style="margin-top:10px"><button class="btn pri" data-save>Сохранить оценку</button><span class="mu sm" data-msg></span></div></div>`;
    }
  }
  h += `<h2>Заключение для родителя</h2><div class="card"><label class="sm mu" for="sm">Краткое заключение: что проверяли, что показал ребёнок, что нельзя заключить. Без диагнозов и ярлыков.</label>
  <textarea id="sm">${esc(o.expert_summary)}</textarea><p></p><label class="sm mu" for="rc">Рекомендации: что закрепить в ближайший период.</label><textarea id="rc">${esc(o.recommendations)}</textarea>
  <div class="row" style="margin-top:14px"><button class="btn" id="fz">Сохранить как проверенное</button><button class="btn pri" id="pb">Обновить отчёт для родителя</button><span id="fm" class="mu sm"></span></div>
  ${o.status === 'report_ready' ? `<p class="sm">Отчёт: <a href="/r/${o.report_report || ''}" id="rl"></a><button class="btn" id="rcp" style="margin-left:8px">Скопировать ссылку на отчёт</button></p>` : ''}</div>`;
  app.innerHTML = h;
  document.getElementById('back').onclick = list;
  app.querySelectorAll('[data-save]').forEach(b => b.onclick = async () => {
    const c = b.closest('[data-item]'), it = D.items.find(i => i.id === c.dataset.item);
    const body = { itemId: it.id, helpCode: c.querySelector('[data-help]').value, errorType: c.querySelector('[data-err]').value, comment: c.querySelector('[data-com]').value };
    if (it.autoCheck) { const s = c.querySelector('[data-score]').value.replace(',', '.'); if (s !== '') body.score = Number(s); }
    else { const sel = [...c.querySelectorAll('[data-lv]')]; if (sel.some(s => s.value === '')) { c.querySelector('[data-msg]').textContent = 'Выберите уровень по каждому критерию'; return; } body.levels = sel.map(s => Number(s.value)); }
    const r = await api('/orders/' + id + '/review', 'POST', body);
    c.querySelector('[data-msg]').textContent = r.ok ? `Сохранено: ${r.score} из ${r.max}` : (r.error || 'Ошибка');
  });
  const fin = async pub => { const r = await api('/orders/' + id + '/finalize', 'POST', { summary: document.getElementById('sm').value, recommendations: document.getElementById('rc').value, publish: pub }); if (r.error) { document.getElementById('fm').textContent = r.error; return; } order(id); };
  document.getElementById('fz').onclick = () => fin(false);
  document.getElementById('pb').onclick = () => fin(true);
  const rcp = document.getElementById('rcp'); if (rcp) { const L = (await api('/orders')).orders.find(x => x.id == id); document.getElementById('rl').textContent = `${location.origin}/r/${L.report_token}`; document.getElementById('rl').href = `/r/${L.report_token}`; rcp.onclick = () => copy(`${location.origin}/r/${L.report_token}`, rcp); }
}
api('/orders').then(list).catch(() => login());
