// Интерактивные элементы заданий. Всё без библиотек, работает пальцем, пером и мышью.
// Каждый виджет получает: it (задание), cur (текущий ответ ребёнка: cur.v), root (элемент на странице).
// Формат ответов тот же, что и раньше: проверка и отчёт от формы показа не зависят.
const W = {};
const E = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- перетаскивание «фишки → цель», с запасным вариантом «нажал, потом нажал»
W.dragChips = (root, chipSel, targetSel, onDrop, onTap) => {
  root.querySelectorAll(chipSel).forEach(chip => {
    chip.style.touchAction = 'none';
    chip.addEventListener('pointerdown', e => {
      if (e.button) return;
      const sx = e.clientX, sy = e.clientY; let ghost = null, over = null;
      const move = ev => {
        if (!ghost && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 8) {
          ghost = chip.cloneNode(true); ghost.classList.add('ghost');
          ghost.style.cssText = `position:fixed;z-index:50;pointer-events:none;width:${chip.offsetWidth}px;left:0;top:0`;
          document.body.appendChild(ghost); chip.classList.add('lift');
        }
        if (!ghost) return;
        ghost.style.transform = `translate(${ev.clientX - ghost.offsetWidth / 2}px,${ev.clientY - ghost.offsetHeight / 2}px)`;
        const t = document.elementFromPoint(ev.clientX, ev.clientY)?.closest(targetSel);
        if (t !== over) { over?.classList.remove('over'); over = t && root.contains(t) ? t : null; over?.classList.add('over'); }
        ev.preventDefault();
      };
      const up = ev => {
        window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
        over?.classList.remove('over'); chip.classList.remove('lift');
        if (ghost) { ghost.remove(); if (over && ev.type === 'pointerup') onDrop(chip, over); }
        else if (ev.type === 'pointerup') onTap && onTap(chip);
      };
      window.addEventListener('pointermove', move, { passive: false }); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    });
    chip.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onTap && onTap(chip); } });
  });
};

// ---------- 1. Вставь букву прямо в слово
W.gaps = {
  html(it, prev) {
    const parts = it.parts.map((p, i) => {
      const m = p.match(/_+/);
      const val = prev?.[i] || '';
      if (!m) return `<div class="gw"><span>${E(p)}</span></div>`;
      const a = p.slice(0, m.index), b = p.slice(m.index + m[0].length);
      return `<div class="gw"><span class="gl">${E(a)}</span><button type="button" class="slot ${val ? 'full' : ''}" data-i="${i}" aria-label="Пропуск ${i + 1}">${E(val)}</button><span class="gl">${E(b)}</span></div>`;
    }).join('');
    return `<p class="hint" style="margin-top:0">Нажми на пропуск, потом на букву внизу. Букву можно и перетащить на пропуск.</p>
      <div class="gaps">${parts}</div>
      <div class="tray" role="group" aria-label="Буквы">${it.tray.map(t => `<button type="button" class="chip" data-t="${E(t)}">${E(t)}</button>`).join('')}</div>`;
  },
  bind(it, cur, root) {
    const slots = [...root.querySelectorAll('.slot')];
    cur.v = (cur.v && cur.v.length ? cur.v : it.parts.map(() => ''));
    let act = Math.max(0, slots.findIndex(s => !s.textContent));
    const mark = () => slots.forEach((s, k) => s.classList.toggle('act', k === act));
    const put = (ch, k) => { const s = slots[k]; s.textContent = ch; s.classList.toggle('full', !!ch); cur.v[+s.dataset.i] = ch; };
    const nextEmpty = from => { const n = slots.findIndex((s, k) => k > from && !s.textContent); return n >= 0 ? n : (slots.findIndex(s => !s.textContent) >= 0 ? slots.findIndex(s => !s.textContent) : from); };
    slots.forEach((s, k) => s.onclick = () => { if (s.textContent) put('', k); act = k; mark(); });
    W.dragChips(root, '.chip', '.slot',
      (chip, slot) => { const k = slots.indexOf(slot); put(chip.dataset.t, k); act = nextEmpty(k); mark(); },
      chip => { put(chip.dataset.t, act); act = nextEmpty(act); mark(); });
    // физическая клавиатура: если буква есть в панели
    root.onkeydown = e => { if (e.target.closest('textarea,input')) return; const t = it.tray.find(x => x === e.key.toLowerCase()); if (t) { put(t, act); act = nextEmpty(act); mark(); } };
    mark();
  },
};

// ---------- 2. Разложи по группам (перетаскивание или «нажми — нажми»)
W.classify = {
  html(it, prev) {
    return `<p class="hint" style="margin-top:0">Перетащи ответ к нужному слову. Можно просто нажать на ответ, а потом на слово.</p>
      <div class="cl-tray">${it.choices.map(c => `<button type="button" class="chip" data-c="${E(c)}">${E(c)}</button>`).join('')}</div>
      <div class="cl-rows">${it.parts.map((p, i) => `<div class="cl-row" data-i="${i}" tabindex="0"><span class="cl-w">${E(p)}</span><span class="cl-a ${prev?.[i] ? 'full' : ''}">${E(prev?.[i] || 'сюда')}</span></div>`).join('')}</div>`;
  },
  bind(it, cur, root) {
    cur.v = cur.v && cur.v.length ? cur.v : it.parts.map(() => '');
    let picked = null;
    const rows = [...root.querySelectorAll('.cl-row')];
    const set = (row, val) => { const i = +row.dataset.i; cur.v[i] = val; const a = row.querySelector('.cl-a'); a.textContent = val || 'сюда'; a.classList.toggle('full', !!val); };
    W.dragChips(root, '.chip', '.cl-row',
      (chip, row) => { set(row, chip.dataset.c); picked?.classList.remove('sel'); picked = null; },
      chip => { if (picked === chip) { chip.classList.remove('sel'); picked = null; } else { picked?.classList.remove('sel'); picked = chip; chip.classList.add('sel'); } });
    rows.forEach(r => {
      const go = () => { if (picked) { set(r, picked.dataset.c); picked.classList.remove('sel'); picked = null; } else if (cur.v[+r.dataset.i]) set(r, ''); };
      r.onclick = go; r.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
    });
  },
};

// ---------- 3. Расставь по порядку (перетаскивание карточек)
W.sort = {
  html(it, prev) {
    const order = Array.isArray(prev) && prev.length === it.statements.length ? prev : it.statements.map(s => s.match(/^(\d)\./)[1]);
    const txt = Object.fromEntries(it.statements.map(s => [s.match(/^(\d)\./)[1], s.replace(/^\d\.\s*/, '')]));
    return `<p class="hint" style="margin-top:0">Перетаскивай карточки вверх и вниз. Можно пользоваться стрелками.</p>
      <div class="sort" id="sortl">${order.map(n => `<div class="sc" data-n="${n}"><span class="grip" aria-hidden="true">⋮⋮</span><span class="sc-t">${E(txt[n])}</span><span class="arr"><button type="button" data-up aria-label="Выше">▲</button><button type="button" data-dn aria-label="Ниже">▼</button></span></div>`).join('')}</div>
      <p><button type="button" class="skip" id="srt-ok">Порядок уже правильный</button></p>`;
  },
  bind(it, cur, root) {
    const L = root.querySelector('#sortl');
    const read = () => { cur.v = [...L.children].map(c => c.dataset.n); L.querySelectorAll('.sc').forEach((c, k) => c.dataset.k = k + 1); };
    if (!Array.isArray(cur.v) || cur.v.length !== it.statements.length) cur.v = null; else read();
    const touched = () => { read(); };
    L.querySelectorAll('.sc').forEach(c => {
      c.style.touchAction = 'none';
      c.querySelector('[data-up]').onclick = () => { if (c.previousElementSibling) { L.insertBefore(c, c.previousElementSibling); touched(); } };
      c.querySelector('[data-dn]').onclick = () => { if (c.nextElementSibling) { L.insertBefore(c.nextElementSibling, c); touched(); } };
      c.addEventListener('pointerdown', e => {
        if (e.target.closest('button') || e.button) return;
        const sy = e.clientY; let drag = false;
        const move = ev => {
          if (!drag && Math.abs(ev.clientY - sy) > 8) { drag = true; c.classList.add('lift'); }
          if (!drag) return; ev.preventDefault();
          const sib = [...L.children].filter(x => x !== c);
          const next = sib.find(x => ev.clientY < x.getBoundingClientRect().top + x.offsetHeight / 2);
          L.insertBefore(c, next || null);
        };
        const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); c.classList.remove('lift'); if (drag) touched(); };
        window.addEventListener('pointermove', move, { passive: false }); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
      });
    });
    root.querySelector('#srt-ok').onclick = () => { touched(); root.querySelector('#srt-ok').textContent = 'Порядок принят, можно нажимать «Дальше»'; };
  },
};

// ---------- 4. Выдели корень: нажми на первую и на последнюю букву
W.root = {
  html(it, prev) {
    return `<p class="hint" style="margin-top:0">Нажми на первую букву корня, потом на последнюю. Нажмёшь ещё раз, выбор начнётся заново.</p>
      <div class="rt-rows">${it.parts.map((p, i) => `<div class="rt-row" data-i="${i}">${[...p].map((ch, k) => `<button type="button" class="lt" data-k="${k}">${E(ch)}</button>`).join('')}</div>`).join('')}</div>`;
  },
  bind(it, cur, root) {
    cur.v = cur.v && cur.v.length ? cur.v : it.parts.map(() => '');
    const state = it.parts.map(() => ({ a: null, b: null }));
    root.querySelectorAll('.rt-row').forEach(row => {
      const i = +row.dataset.i, w = [...it.parts[i]], btns = [...row.querySelectorAll('.lt')];
      const prevWord = cur.v[i];
      if (prevWord) { const s = it.parts[i].toLowerCase().indexOf(prevWord.toLowerCase()); if (s >= 0) { state[i].a = s; state[i].b = s + prevWord.length - 1; } }
      const paint = () => {
        const { a, b } = state[i]; const lo = a == null ? -1 : Math.min(a, b ?? a), hi = a == null ? -1 : Math.max(a, b ?? a);
        btns.forEach((x, k) => x.classList.toggle('on', k >= lo && k <= hi));
        cur.v[i] = a == null ? '' : w.slice(lo, hi + 1).join('');
      };
      btns.forEach((x, k) => x.onclick = () => { const s = state[i]; if (s.a == null || s.b != null) { s.a = k; s.b = null; } else s.b = k; paint(); });
      paint();
    });
  },
};

// ---------- 5. Исправь слово: оно уже написано, меняй буквы на месте
W.fixword = {
  html(it, prev) {
    return `<p class="hint" style="margin-top:0">В каждом слове есть ошибка. Нажми на слово и исправь его там же, переписывать не нужно.</p>
      <div class="fx">${it.parts.map((p, i) => `<input type="text" class="fxw" data-i="${i}" value="${E(prev?.[i] ?? p)}" autocomplete="off" autocapitalize="none" spellcheck="false" aria-label="Слово ${i + 1}">`).join('')}</div>`;
  },
  bind(it, cur, root) {
    const ins = [...root.querySelectorAll('.fxw')];
    const read = () => { cur.v = ins.map(x => x.value.trim()); };
    ins.forEach(x => x.oninput = read); read();
  },
};

// ---------- 6. Поставь запятые: нажимай между словами
W.commas = {
  html(it, prev) {
    const words = it.sentence.replace(/\.$/, '').split(' ');
    const on = new Set(); if (typeof prev === 'string') words.forEach((w, k) => { if (prev.split(' ')[k]?.endsWith(',')) on.add(k); });
    return `<p class="hint" style="margin-top:0">${E(it.hint || '')}</p>
      <div class="cm">${words.map((w, k) => `<span class="cw">${E(w)}</span>${k < words.length - 1 ? `<button type="button" class="cg ${on.has(k) ? 'on' : ''}" data-k="${k}" aria-label="Запятая после слова ${E(w)}">${on.has(k) ? ',' : ''}</button>` : ''}`).join('')}<span class="cw">.</span></div>`;
  },
  bind(it, cur, root) {
    const words = it.sentence.replace(/\.$/, '').split(' ');
    const gs = [...root.querySelectorAll('.cg')];
    const read = () => { cur.v = words.map((w, k) => w + (gs[k]?.classList.contains('on') ? ',' : '')).join(' ') + '.'; };
    gs.forEach(g => g.onclick = () => { g.classList.toggle('on'); g.textContent = g.classList.contains('on') ? ',' : ''; read(); });
    read();
  },
};

// ---------- 7. Найди подлежащее и сказуемое: выбери роль и нажми на слово
W.roles = {
  html(it, prev) {
    const words = it.sentence.replace(/[.!?]$/, '').split(' ');
    return `<p class="hint" style="margin-top:0">${E(it.hint || '')}</p>
      <div class="rl-tools"><button type="button" class="chip rl" data-r="подлежащее">подлежащее <i class="u1"></i></button><button type="button" class="chip rl" data-r="сказуемое">сказуемое <i class="u2"></i></button></div>
      <div class="rl-s">${words.map((w, k) => `<button type="button" class="rw" data-w="${E(w.toLowerCase())}" data-k="${k}">${E(w)}</button>`).join(' ')}</div>`;
  },
  bind(it, cur, root) {
    cur.v = cur.v && typeof cur.v === 'object' ? { ...cur.v } : {};
    let role = 'подлежащее';
    const tools = [...root.querySelectorAll('.rl')], words = [...root.querySelectorAll('.rw')];
    const paint = () => {
      tools.forEach(t => t.classList.toggle('sel', t.dataset.r === role));
      words.forEach(w => { w.classList.remove('r-подлежащее', 'r-сказуемое'); for (const r of ['подлежащее', 'сказуемое']) if (cur.v[r] === w.dataset.w) w.classList.add('r-' + r); });
    };
    tools.forEach(t => t.onclick = () => { role = t.dataset.r; paint(); });
    words.forEach(w => w.onclick = () => {
      const other = role === 'подлежащее' ? 'сказуемое' : 'подлежащее';
      if (cur.v[role] === w.dataset.w) delete cur.v[role]; else { cur.v[role] = w.dataset.w; if (cur.v[other] === w.dataset.w) delete cur.v[other]; }
      if (cur.v.подлежащее && !cur.v.сказуемое) role = 'сказуемое'; else if (cur.v.сказуемое && !cur.v.подлежащее) role = 'подлежащее';
      paint();
    });
    paint();
  },
};

// ---------- Доска: писать пальцем, пером или мышью
W.board = (host, initial, onChange) => {
  host.innerHTML = `<div class="bd-bar"><button type="button" class="chip sel" data-tool="pen">Ручка</button><button type="button" class="chip" data-tool="eraser">Ластик</button><button type="button" class="chip" data-act="undo">Отменить</button><button type="button" class="chip" data-act="clear">Стереть всё</button></div>
    <canvas class="bd" aria-label="Доска для письма от руки"></canvas>`;
  const cv = host.querySelector('canvas'), ctx = cv.getContext('2d');
  const strokes = []; let tool = 'pen', base = null, cur = null;
  const size = () => { const r = cv.getBoundingClientRect(); return { w: Math.max(300, Math.round(r.width)), h: Math.round(Math.max(300, r.width) * 0.6) }; };
  const resize = () => { const { w, h } = size(); const d = Math.min(2, window.devicePixelRatio || 1); cv.style.height = h + 'px'; cv.width = w * d; cv.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0); draw(); };
  const line = (s) => { ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = s.tool === 'eraser' ? '#fff' : '#0E1524'; ctx.lineWidth = s.tool === 'eraser' ? 26 : 3.2; ctx.beginPath(); s.p.forEach((q, k) => k ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1] + 0.01)); if (s.p.length === 1) ctx.lineTo(s.p[0][0] + 0.01, s.p[0][1]); ctx.stroke(); };
  const draw = () => {
    const { w, h } = size(); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#E3E8F2'; ctx.lineWidth = 1; for (let y = 50; y < h; y += 50) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    if (base) ctx.drawImage(base, 0, 0, w, h);
    strokes.forEach(line);
  };
  if (initial) { base = new Image(); base.onload = draw; base.src = initial; }
  const pt = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.style.touchAction = 'none';
  cv.addEventListener('pointerdown', e => { if (e.button) return; cv.setPointerCapture(e.pointerId); cur = { tool, p: [pt(e)] }; strokes.push(cur); line(cur); e.preventDefault(); });
  cv.addEventListener('pointermove', e => { if (!cur) return; const ev = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; (ev.length ? ev : [e]).forEach(x => cur.p.push(pt(x))); draw(); });
  const end = () => { if (cur) { cur = null; onChange(); } };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  host.querySelectorAll('[data-tool]').forEach(b => b.onclick = () => { tool = b.dataset.tool; host.querySelectorAll('[data-tool]').forEach(x => x.classList.toggle('sel', x === b)); });
  host.querySelector('[data-act=undo]').onclick = () => { strokes.pop(); draw(); onChange(); };
  host.querySelector('[data-act=clear]').onclick = () => { strokes.length = 0; base = null; draw(); onChange(); };
  new ResizeObserver(() => { if (cv.clientWidth) resize(); }).observe(cv);
  resize();
  return { has: () => strokes.length > 0 || !!base, png: () => { const { w, h } = size(); const o = document.createElement('canvas'); const k = Math.min(1, 900 / w); o.width = Math.round(w * k); o.height = Math.round(h * k); const c = o.getContext('2d'); c.drawImage(cv, 0, 0, o.width, o.height); return o.toDataURL('image/png'); } };
};

// ---------- Голос: запись, прослушивание, удаление
W.voice = (host, initial, onChange) => {
  const can = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
  let data = initial?.audio || null, secs = initial?.audioSecs || 0, rec = null, stream = null, tick = null, t0 = 0;
  const paint = (msg) => {
    host.innerHTML = !can ? '<p class="hint">На этом устройстве запись голоса недоступна. Можно написать или нарисовать ответ.</p>' :
      `<div class="vc">${data ? `<audio controls src="${data}"></audio><button type="button" class="btn" id="vdel">Удалить и записать заново</button>` :
        `<button type="button" class="btn pri" id="vrec">${rec ? 'Остановить запись' : '● Записать голос'}</button><span class="vt" id="vt" aria-live="polite">${rec ? '0:00' : ''}</span>`}</div>
      <p class="hint">${msg || 'Нажми кнопку и говори. Запись можно прослушать. Её услышит только педагог, который проверяет работу. До 3 минут.'}</p>`;
    host.querySelector('#vrec')?.addEventListener('click', toggle);
    host.querySelector('#vdel')?.addEventListener('click', () => { data = null; secs = 0; onChange(); paint(); });
  };
  const stop = () => { if (rec && rec.state !== 'inactive') rec.stop(); };
  const toggle = async () => {
    if (rec) return stop();
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { return paint('Микрофон не разрешён. Разреши доступ в браузере или напиши ответ.'); }
    const mt = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'].find(t => MediaRecorder.isTypeSupported(t));
    const chunks = []; rec = new MediaRecorder(stream, mt ? { mimeType: mt, audioBitsPerSecond: 32000 } : { audioBitsPerSecond: 32000 });
    rec.ondataavailable = e => e.data.size && chunks.push(e.data);
    rec.onstop = () => {
      clearInterval(tick); stream.getTracks().forEach(t => t.stop());
      const type = (rec.mimeType || mt || 'audio/webm'); rec = null; secs = Math.round((Date.now() - t0) / 1000);
      const fr = new FileReader(); fr.onload = () => { data = fr.result.replace(/^data:[^;,]*/, 'data:' + type.split(';')[0] + (type.includes('codecs') ? ';' + type.split(';')[1] : '')); onChange(); paint(); }; fr.readAsDataURL(new Blob(chunks, { type }));
    };
    t0 = Date.now(); rec.start(1000); paint();
    tick = setInterval(() => { const s = Math.round((Date.now() - t0) / 1000); const el = host.querySelector('#vt'); if (el) el.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); if (s >= 180) stop(); }, 500);
  };
  paint();
  return { get: () => ({ audio: data, audioSecs: secs }), recording: () => !!rec, stop };
};

// ---------- Письменное задание: напечатать, сказать голосом или написать от руки
W.write = {
  html(it, prev) {
    const o = prev && typeof prev === 'object' ? prev : { text: prev || '' };
    const tab = o.audio ? 'voice' : o.ink ? 'board' : 'type';
    return `${it.stem ? `<div class="stem">${E(it.stem)}</div>` : ''}
      <div class="tabs" role="tablist"><button type="button" class="chip ${tab === 'type' ? 'sel' : ''}" data-tab="type">⌨ Напечатать</button><button type="button" class="chip ${tab === 'voice' ? 'sel' : ''}" data-tab="voice">🎙 Сказать голосом</button><button type="button" class="chip ${tab === 'board' ? 'sel' : ''}" data-tab="board">✎ Написать от руки</button></div>
      <div data-pane="type" ${tab === 'type' ? '' : 'hidden'}><textarea data-t placeholder="Пиши здесь. Можно коротко.">${E(o.text || '')}</textarea></div>
      <div data-pane="voice" ${tab === 'voice' ? '' : 'hidden'}><div id="vh"></div></div>
      <div data-pane="board" ${tab === 'board' ? '' : 'hidden'}><div id="bh"></div></div>`;
  },
  bind(it, cur, root) {
    const o = cur.v && typeof cur.v === 'object' ? cur.v : { text: cur.v || '' };
    const ta = root.querySelector('[data-t]'); let board = null, boardInit = false;
    const voice = W.voice(root.querySelector('#vh'), o, () => {});
    const mount = () => { if (!boardInit) { boardInit = true; board = W.board(root.querySelector('#bh'), o.ink, () => {}); } };
    if (o.ink) mount();
    root.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => {
      root.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('sel', x === b));
      root.querySelectorAll('[data-pane]').forEach(p => p.hidden = p.dataset.pane !== b.dataset.tab);
      if (b.dataset.tab === 'board') mount();
    });
    cur.collect = () => {
      if (voice.recording()) voice.stop();
      const v = { text: ta.value };
      const a = voice.get(); if (a.audio) { v.audio = a.audio; v.audioSecs = a.audioSecs; }
      if (board && board.has()) v.ink = board.png();
      cur.v = (!v.audio && !v.ink) ? ta.value : v;
    };
    cur.collect();
  },
};

// ---------- Исправь текст на месте
W.fixtext = {
  html(it, prev) {
    return `<p class="hint" style="margin-top:0">${E(it.hint || '')}</p><textarea data-t style="min-height:150px" autocapitalize="sentences">${E(typeof prev === 'string' && prev ? prev : it.stem)}</textarea>`;
  },
  bind(it, cur, root) {
    const ta = root.querySelector('[data-t]'); cur.v = ta.value; ta.oninput = () => { cur.v = ta.value; };
  },
};
