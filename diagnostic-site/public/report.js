const app = document.getElementById('app'), token = location.pathname.split('/').pop();
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cls = s => /самостоятельно$/.test(s) ? 'ok' : /поддержкой|нестабильно/.test(s) ? 'warn' : /не продемонстрировано/.test(s) ? 'bad' : 'mu';
const HC = { 'С': 'самостоятельно', 'У': 'после уточнения инструкции', 'П': 'после подсказки', 'Н': 'не получилось', '?': 'не проверялось' };
fetch('/api/r/' + token).then(r => r.ok ? r.json() : Promise.reject()).then(R => {
  const date = R.reviewedAt ? new Date(R.reviewedAt).toLocaleDateString('ru-RU') : '';
  let h = `<h1>Русский язык: переход из 4 в 5 класс</h1><p class="mu">${esc(R.label)}${R.label ? ' · ' : ''}проверено ${date}</p>
  <div class="card hl"><b>Что важно знать сразу.</b> ${esc(R.disclaimer)}</div>
  <h2>Краткое заключение</h2><div class="card">${R.summary ? esc(R.summary).replace(/\n/g, '<br>') : '<span class="mu">Заключение эксперта не добавлено.</span>'}</div>
  <h2>Карта навыков</h2><div class="scroll"><table><thead><tr><th>Область</th><th>Статус в этой процедуре</th></tr></thead><tbody>${R.areas.map(a => `<tr><td>${esc(a.name)}</td><td><span class="pill ${cls(a.status)}">${esc(a.status)}</span></td></tr>`).join('')}</tbody></table></div>
  <p class="mu sm">Статусы описывают только это прохождение. «Не изучалось» не считается пробелом.</p>`;
  if (R.strengths.length) h += `<h2>Сильные стороны</h2><div class="card">${R.strengths.map(esc).join(', ')}. Подтверждено несколькими заданиями разного типа, примеры ниже.</div>`;
  if (R.attention.length) h += `<h2>Зоны внимания</h2><div class="card">${R.attention.map(esc).join(', ')}. Это то, что стоит закрепить. Подробные примеры ответов ниже.</div>`;
  if (R.notChecked.length) h += `<h2>Что пока нельзя заключить</h2><div class="card"><ul>${R.notChecked.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
  h += `<h2>Рекомендации</h2><div class="card">${R.recommendations ? esc(R.recommendations).replace(/\n/g, '<br>') : '<span class="mu">Не добавлены.</span>'}</div>
  <h2>Доказательства: что делал ребёнок</h2>`;
  for (const a of R.areas) {
    h += `<h3>${esc(a.name)} <span class="pill ${cls(a.status)}">${esc(a.status)}</span></h3>`;
    for (const e of a.evidence) {
      const bad = e.help !== '?' && e.score < e.max;
      h += `<div class="ev"><div class="q">${esc(e.skill)}</div><div class="stm">${esc(e.instruction)}${e.stem ? ' · ' + esc(e.stem) : ''}</div>
      <div><span class="mu sm">Ответ ребёнка:</span> ${esc(e.child)}</div>${bad && e.expected ? `<div><span class="mu sm">Ожидалось:</span> ${esc(e.expected)}</div>` : ''}
      <div class="sm" style="margin-top:6px">${e.help === '?' ? '<span class="pill mu">не проверялось</span>' : `<span class="pill ${bad ? 'warn' : 'ok'}">${e.score} из ${e.max}</span> выполнено: ${HC[e.help]}`}${e.errorType ? ` · тип ошибки: ${esc(e.errorType)}` : ''}</div>${e.comment ? `<div class="sm mu">${esc(e.comment)}</div>` : ''}</div>`;
    }
  }
  if (R.conditions) h += `<h2>Условия прохождения</h2><div class="card">${esc(R.conditions)}</div>`;
  h += `<h2>Ограничения</h2><div class="card"><ul>${R.limits.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
  <h2>Паспорт диагностики</h2><div class="card sm mu">Код ${esc(R.code)}, версия ${esc(R.version)}. Статус материалов: ${esc(R.status)}. Дата проверки: ${date}.</div>
  <p class="noprint"><button class="btn" onclick="window.print()">Сохранить как PDF или распечатать</button></p>`;
  app.innerHTML = h;
}).catch(() => { app.innerHTML = '<div class="card"><h1>Отчёт не найден</h1><p>Ссылка неверна или отчёт ещё не готов. Напишите педагогу.</p></div>'; });
