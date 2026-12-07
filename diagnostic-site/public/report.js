const app = document.getElementById('app'), token = location.pathname.split('/').pop();
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cls = s => /самостоятельно$/.test(s) ? 'ok' : /поддержкой|нестабильно/.test(s) ? 'warn' : /не продемонстрировано/.test(s) ? 'bad' : 'mu';
const HC = { 'С': 'самостоятельно', 'У': 'после уточнения инструкции', 'П': 'после подсказки', 'Н': 'не получилось', '?': 'не проверялось' };
const nl = s => esc(s).replace(/\n/g, '<br>');
fetch('/api/r/' + token).then(r => r.ok ? r.json() : Promise.reject()).then(R => {
  const date = R.reviewedAt ? new Date(R.reviewedAt).toLocaleDateString('ru-RU') : '';
  const gaps = R.areas.filter(a => a.gaps.length);
  let h = `<h1>${R.goal === 'admission' ? 'Готовность к поступлению: русский язык' : 'Карта пробелов: русский язык, переход из 4 в 5 класс'}</h1><p class="mu">${esc(R.label)}${R.label ? ' · ' : ''}${date}</p>
  <div class="card hl"><b>Что важно знать сразу.</b> Диагностика разработана по международным стандартам проектирования тестов. Это не стандартизированный тест: результат описывает выполнение заданий в этой процедуре и не сравнивает ребёнка с нормой.</div>
  <h2>Коротко</h2><div class="card">${nl(R.summary)}</div>
  <h2>Карта навыков</h2><div class="scroll"><table><thead><tr><th>Область</th><th>Статус в этой процедуре</th></tr></thead><tbody>${R.areas.map(a => `<tr><td>${esc(a.name)}</td><td><span class="pill ${cls(a.status)}">${esc(a.status)}</span></td></tr>`).join('')}</tbody></table></div>
  <p class="mu sm">Статусы описывают только это прохождение. Темы, которые ребёнок отметил как «ещё не проходили», не считаются пробелами.</p>`;
  if (R.readiness && R.readiness.length) {
    const ST = { ok: ['выполняет в этой процедуре', 'ok'], unstable: ['пока нестабильно', 'warn'], gap: ['не продемонстрировано', 'bad'], 'not-checked': ['не проверялось', 'mu'] };
    h += `<h2>Готовность к выбранным школам</h2><div class="card hl"><b>Как читать.</b> Мы сравниваем навыки ребёнка с требованиями школы, которые школа опубликовала. Это не прогноз зачисления: проходные баллы школы не публикуют, а часть форм испытаний (диктант, сочинение, списывание) диагностика не проверяет.</div>`;
    for (const s of R.readiness) {
      h += `<div class="card"><h3 style="margin-top:0">${esc(s.name)} <span class="pill ${s.level === 'official' ? 'ok' : 'mu'}">${s.level === 'official' ? 'требования подтверждены официально' : 'требования не подтверждены'}</span></h3>
      <p class="sm mu">Вход: ${esc(s.entry)}. Данные проверены ${esc(s.checkedAt)}. Источник: ${esc(s.source)}</p>
      <p><b>Формат испытаний.</b> ${esc(s.format)}</p>${s.scoring ? `<p class="sm">${esc(s.scoring)}</p>` : ''}`;
      if (!s.hasRequirements) {
        h += `<p>Официальный перечень требований школы по русскому языку мы не подтвердили, поэтому соответствие оценить нельзя. Уточните требования на сайте школы или в приёмной комиссии.</p></div>`; continue;
      }
      const c = s.counts;
      h += `<p><b>Из ${c.total} требований:</b> выполняет ${c.ok}, нестабильно ${c.unstable}, не продемонстрировано ${c.gap}, не проверялось ${c.notChecked}.</p>
      <div class="scroll"><table><thead><tr><th>Требование школы</th><th>В этой процедуре</th></tr></thead><tbody>${s.requirements.map(q => `<tr><td>${esc(q.text)}</td><td><span class="pill ${ST[q.state][1]}">${ST[q.state][0]}</span></td></tr>`).join('')}</tbody></table></div>`;
      const todo = s.requirements.filter(q => q.advice.length);
      if (todo.length) {
        h += `<h3>Что подтянуть для этой школы</h3>` + todo.map(q => `<div class="ev"><div class="q">${esc(q.text)}</div>${q.advice.map(a => `<div style="margin-top:6px"><b>${esc(a.skill)}.</b> ${esc(a.do)}</div>`).join('')}</div>`).join('');
      }
      if (s.notTested && s.notTested.length) h += `<p class="sm mu"><b>Диагностика не проверяет:</b> ${s.notTested.map(esc).join('; ')}.</p>`;
      h += `</div>`;
    }
  }
  if (R.strengths.length) h += `<h2>Что получается</h2><div class="card">${R.strengths.map(esc).join(', ')}. Эти навыки подтверждены несколькими заданиями.</div>`;
  h += `<h2>Что стоит закрепить и как</h2>`;
  if (!gaps.length) h += `<div class="card">По проверенным заданиям затруднений не выявлено.</div>`;
  for (const a of gaps) {
    h += `<div class="card"><h3 style="margin-top:0">${esc(a.name)} <span class="pill ${cls(a.status)}">${esc(a.status)}</span></h3><p class="mu sm">${esc(a.about || '')}</p>`;
    for (const g of a.gaps) h += `<div class="ev"><div class="q">Навык: ${esc(g.skill)}</div><div style="margin-top:6px"><b>Что делать дома.</b> ${esc(g.advice)}</div></div>`;
    h += `</div>`;
  }
  if (R.plan.length) {
    h += `<h2>План на две недели</h2><div class="card">${R.plan.map(p => `<p><b>${p.n}. ${esc(p.area)}.</b> ${esc(p.text)}</p>`).join('')}<p class="mu sm">Занимайтесь по 10–15 минут в день, начиная с первого пункта. Через две-три недели предложите ребёнку похожие задания на другом материале и сравните результат. Задания ищите в рабочих тетрадях по русскому языку для 4 класса.</p></div>`;
  }
  if (R.notChecked.length) h += `<h2>Что пока нельзя заключить</h2><div class="card"><ul>${R.notChecked.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
  if (R.recommendations) h += `<h2>Рекомендации педагога</h2><div class="card">${nl(R.recommendations)}</div>`;
  // письменная часть
  const ext = R.extended; const reviewed = ext.filter(e => e.state === 'reviewed'), waiting = ext.filter(e => e.state === 'waiting');
  h += `<h2>Письменная часть</h2><div class="card">`;
  if (!R.anyAnswered) h += `<p>Ребёнок не выполнял письменную часть. Это не влияет на карту навыков. Разбор письменных работ педагогом — дополнительная услуга.</p>`;
  else {
    if (waiting.length) h += `<p>Выполнено письменных заданий: ${R.extended.filter(e => e.answered).length}. Разбор педагогом ещё не получен: <span class="pill warn">ждёт разбора</span></p>`;
    for (const e of reviewed) h += `<div class="ev"><div class="q">${esc(e.skill)}</div><div class="stm">${esc(e.instruction)}</div><div><span class="mu sm">Ответ ребёнка:</span> ${esc(e.child)}</div><div class="sm" style="margin-top:6px"><span class="pill ok">${e.score} из ${e.max}</span> ${esc(e.comment)}</div></div>`;
  }
  h += `</div><h2>Ответы по заданиям</h2><p class="mu sm">Что именно отвечал ребёнок. Если ответ не совпал с ожидаемым, показано, что ожидалось.</p>`;
  for (const a of R.areas) {
    h += `<h3>${esc(a.name)}</h3>`;
    for (const e of a.evidence) {
      const bad = e.help !== '?' && e.score < e.max;
      h += `<div class="ev"><div class="q">${esc(e.skill)}</div><div class="stm">${esc(e.instruction)}${e.stem ? ' · ' + esc(e.stem) : ''}</div>
      <div><span class="mu sm">Ответ ребёнка:</span> ${esc(e.child)}</div>${bad && e.expected ? `<div><span class="mu sm">Ожидалось:</span> ${esc(e.expected)}</div>` : ''}
      <div class="sm" style="margin-top:6px">${e.help === '?' ? '<span class="pill mu">не проверялось</span>' : `<span class="pill ${bad ? 'warn' : 'ok'}">${e.score} из ${e.max}</span>`}</div></div>`;
    }
  }
  if (R.conditions) h += `<h2>Условия прохождения</h2><div class="card">${esc(R.conditions)}</div>`;
  h += `<h2>Ограничения</h2><div class="card"><ul>${R.limits.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
  <h2>Паспорт диагностики</h2><div class="card sm mu">Код ${esc(R.code)}, версия ${esc(R.version)}. Дата: ${date}.</div>
  <p class="noprint"><button class="btn" onclick="window.print()">Сохранить как PDF или распечатать</button></p>`;
  app.innerHTML = h;
}).catch(() => { app.innerHTML = '<div class="card"><h1>Отчёт не найден</h1><p>Ссылка неверна или отчёт ещё не готов. Напишите педагогу.</p></div>'; });
