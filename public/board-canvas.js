// Интерактивная доска: рисование пером, текст, рамки, заметки, страницы.
// Один модуль для преподавателя и ученика. Без внешних библиотек.
// Работает мышью, пальцем и стилусом (Pointer Events).

const COLORS = ['#1d2433', '#3b6ef6', '#1f8a5f', '#b3261e', '#b8860b', '#7c4dff'];
const NOTE_COLORS = ['#ffd76e', '#a8e6a1', '#bcd8ff', '#ffc2d1'];

export function mountBoard(root, options = {}) {
  const readOnly = Boolean(options.readOnly);
  let data = normalize(options.data);
  let page = data.index || 0;
  let tool = readOnly ? 'pan' : 'pen';
  let color = COLORS[0];
  let width = 3;
  let fontSize = 22;

  root.innerHTML = `
    <div class="board">
      <div class="board-toolbar">
        <div class="board-tools">
          ${readOnly ? '' : `
          <button class="board-tool" data-tool="pen" title="Перо">✎</button>
          <button class="board-tool" data-tool="erase" title="Ластик">⌫</button>
          <button class="board-tool" data-tool="text" title="Текст">T</button>
          <button class="board-tool" data-tool="rect" title="Рамка">▭</button>
          <button class="board-tool" data-tool="note" title="Заметка">◧</button>
          `}
          <button class="board-tool" data-tool="pan" title="Прокрутка">✥</button>
        </div>
        <div class="board-colors">
          ${COLORS.map((c) => `<button class="board-swatch" data-color="${c}" style="background:${c}"></button>`).join('')}
        </div>
        ${readOnly ? '' : `
        <div class="board-sizes">
          <button class="board-size" data-width="2">тонко</button>
          <button class="board-size" data-width="4">средне</button>
          <button class="board-size" data-width="8">толсто</button>
        </div>
        `}
        <div class="board-pages">
          <button class="board-nav" data-page="prev" title="Предыдущая">‹</button>
          <span class="board-page-label" id="board-page-label">1 / 1</span>
          <button class="board-nav" data-page="next" title="Следующая">›</button>
          ${readOnly ? '' : '<button class="board-nav" data-page="add" title="Новая страница">+</button>'}
        </div>
        ${readOnly ? '' : '<button class="board-nav" data-action="undo" title="Отменить">↶</button>'}
      </div>
      <div class="board-stage">
        <canvas id="board-canvas"></canvas>
        <textarea class="board-text-input hidden" id="board-text-input" placeholder="Текст…"></textarea>
      </div>
    </div>
  `;

  const canvas = root.querySelector('#board-canvas');
  const ctx = canvas.getContext('2d');
  const stage = root.querySelector('.board-stage');
  const textInput = root.querySelector('#board-text-input');
  const pageLabel = root.querySelector('#board-page-label');
  const undoStack = [];

  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let viewW = 0;
  let viewH = 0;
  let drawing = null;
  let pendingRect = null;
  let panStart = null;

  function normalize(input) {
    const src = input && typeof input === 'object' ? input : {};
    const pages = Array.isArray(src.pages) && src.pages.length ? src.pages : [{ title: 'Страница 1', items: [] }];
    return {
      pages: pages.map((p, i) => ({
        title: p?.title || `Страница ${i + 1}`,
        items: Array.isArray(p?.items) ? p.items : [],
      })),
      index: Math.min(Math.max(Number(src.index) || 0, 0), pages.length - 1),
    };
  }

  function currentPage() {
    return data.pages[page];
  }

  function resize() {
    const rect = stage.getBoundingClientRect();
    viewW = Math.max(1, Math.floor(rect.width));
    viewH = Math.max(1, Math.floor(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(viewW * dpr);
    canvas.height = Math.floor(viewH * dpr);
    canvas.style.width = `${viewW}px`;
    canvas.style.height = `${viewH}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paint();
  }

  function paint() {
    ctx.clearRect(0, 0, viewW, viewH);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, viewW, viewH);
    // лёгкая сетка, чтобы доска не выглядела пустой
    ctx.strokeStyle = '#f0eef7';
    ctx.lineWidth = 1;
    for (let x = 0; x < viewW; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, viewH);
      ctx.stroke();
    }
    for (let y = 0; y < viewH; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(viewW, y);
      ctx.stroke();
    }
    for (const item of currentPage().items) drawItem(item);
    if (drawing) drawItem(drawing);
    if (pendingRect) drawItem(pendingRect);
  }

  function drawItem(item) {
    if (!item) return;
    if (item.type === 'stroke') {
      ctx.strokeStyle = item.color;
      ctx.lineWidth = item.width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      item.points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
    } else if (item.type === 'text') {
      ctx.fillStyle = item.color;
      ctx.font = `500 ${item.size}px "Segoe UI", system-ui, sans-serif`;
      const lines = String(item.text).split('\n');
      lines.forEach((line, i) => ctx.fillText(line, item.x, item.y + i * item.size * 1.3));
    } else if (item.type === 'rect') {
      ctx.strokeStyle = item.color;
      ctx.lineWidth = 2;
      ctx.strokeRect(item.x, item.y, item.w, item.h);
    } else if (item.type === 'note') {
      const pad = 10;
      ctx.fillStyle = item.color;
      ctx.fillRect(item.x, item.y, 180, 110);
      ctx.fillStyle = '#2a2416';
      ctx.font = '500 15px "Segoe UI", system-ui, sans-serif';
      const words = String(item.text).split(/\s+/);
      let line = '';
      let y = item.y + 28;
      for (const word of words) {
        const test = line ? `${line} ${word}` : word;
        if (ctx.measureText(test).width > 160 && line) {
          ctx.fillText(line, item.x + pad, y);
          line = word;
          y += 20;
          if (y > item.y + 100) break;
        } else {
          line = test;
        }
      }
      if (line && y <= item.y + 100) ctx.fillText(line, item.x + pad, y);
    }
  }

  function point(event) {
    const rect = canvas.getBoundingClientRect();
    return [event.clientX - rect.left, event.clientY - rect.top];
  }

  function snapshot() {
    undoStack.push(JSON.stringify(currentPage().items));
    if (undoStack.length > 40) undoStack.shift();
  }

  function emitChange() {
    if (typeof options.onChange === 'function') options.onChange(getData());
  }

  function pushItem(item) {
    snapshot();
    currentPage().items.push(item);
    paint();
    emitChange();
  }

  /* ---------- Указатель ---------- */

  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== undefined && event.button !== 0) return;
    const [x, y] = point(event);
    canvas.setPointerCapture(event.pointerId);

    if (tool === 'pan') {
      panStart = { x: event.clientX, y: event.clientY };
      return;
    }
    if (readOnly) return;

    if (tool === 'pen' || tool === 'erase') {
      drawing = {
        type: 'stroke',
        color: tool === 'erase' ? '#ffffff' : color,
        width: tool === 'erase' ? Math.max(12, width * 4) : width,
        points: [[x, y]],
      };
      paint();
      return;
    }
    if (tool === 'rect') {
      pendingRect = { type: 'rect', x, y, w: 0, h: 0, color };
      return;
    }
    if (tool === 'text') {
      openTextInput(x, y);
      return;
    }
    if (tool === 'note') {
      openTextInput(x, y, 'note');
    }
  });

  canvas.addEventListener('pointermove', (event) => {
    if (panStart) return;
    if (drawing) {
      const [x, y] = point(event);
      const last = drawing.points[drawing.points.length - 1];
      if (Math.hypot(x - last[0], y - last[1]) < 1.2) return;
      drawing.points.push([x, y]);
      paint();
      return;
    }
    if (pendingRect) {
      const [x, y] = point(event);
      pendingRect.w = x - pendingRect.x;
      pendingRect.h = y - pendingRect.y;
      paint();
    }
  });

  const finish = (event) => {
    if (panStart) {
      panStart = null;
      return;
    }
    if (drawing) {
      const item = drawing;
      drawing = null;
      if (item.points.length > 1) {
        snapshot();
        currentPage().items.push(item);
        emitChange();
      }
      paint();
      return;
    }
    if (pendingRect) {
      const item = {
        type: 'rect',
        x: Math.min(pendingRect.x, pendingRect.x + pendingRect.w),
        y: Math.min(pendingRect.y, pendingRect.y + pendingRect.h),
        w: Math.abs(pendingRect.w),
        h: Math.abs(pendingRect.h),
        color: pendingRect.color,
      };
      pendingRect = null;
      if (item.w > 6 && item.h > 6) pushItem(item);
      else paint();
    }
    if (event && event.pointerId !== undefined && canvas.hasPointerCapture(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }
  };

  canvas.addEventListener('pointerup', finish);
  canvas.addEventListener('pointercancel', finish);
  canvas.addEventListener('pointerleave', (e) => {
    if (drawing && e.buttons === 0) finish(e);
  });

  /* ---------- Ввод текста ---------- */

  function openTextInput(x, y, kind = 'text') {
    textInput.classList.remove('hidden');
    textInput.style.left = `${x}px`;
    textInput.style.top = `${y}px`;
    if (kind === 'note') {
      textInput.dataset.kind = 'note';
      textInput.dataset.x = String(x);
      textInput.dataset.y = String(y);
    } else {
      textInput.dataset.kind = 'text';
      textInput.dataset.x = String(x);
      textInput.dataset.y = String(y);
    }
    textInput.value = '';
    textInput.style.fontSize = kind === 'note' ? '15px' : `${fontSize}px`;
    textInput.style.width = kind === 'note' ? '180px' : '260px';
    textInput.style.height = kind === 'note' ? '110px' : '44px';
    textInput.style.background = kind === 'note' ? NOTE_COLORS[0] : '#ffffff';
    textInput.focus();
  }

  function commitText() {
    const value = textInput.value.trim();
    const kind = textInput.dataset.kind;
    const x = Number(textInput.dataset.x) || 0;
    const y = Number(textInput.dataset.y) || 0;
    textInput.classList.add('hidden');
    textInput.value = '';
    if (!value) return;
    if (kind === 'note') {
      pushItem({ type: 'note', x, y, text: value, color: NOTE_COLORS[0] });
    } else {
      pushItem({ type: 'text', x, y: y + fontSize, size: fontSize, color, text: value });
    }
  }

  textInput.addEventListener('blur', commitText);
  textInput.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      textInput.value = '';
      textInput.classList.add('hidden');
    }
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      commitText();
    }
  });

  /* ---------- Панель ---------- */

  root.querySelectorAll('[data-tool]').forEach((btn) => {
    btn.onclick = () => {
      tool = btn.dataset.tool;
      root.querySelectorAll('[data-tool]').forEach((b) => b.classList.toggle('active', b === btn));
      canvas.style.cursor = tool === 'pan' ? 'grab' : tool === 'text' ? 'text' : 'crosshair';
    };
  });
  root.querySelectorAll('[data-color]').forEach((btn) => {
    btn.onclick = () => {
      color = btn.dataset.color;
      root.querySelectorAll('[data-color]').forEach((b) => b.classList.toggle('active', b === btn));
    };
  });
  root.querySelectorAll('[data-width]').forEach((btn) => {
    btn.onclick = () => {
      width = Number(btn.dataset.width) || 3;
      root.querySelectorAll('[data-width]').forEach((b) => b.classList.toggle('active', b === btn));
    };
  });
  root.querySelectorAll('[data-page]').forEach((btn) => {
    btn.onclick = () => {
      const action = btn.dataset.page;
      if (action === 'prev' && page > 0) page -= 1;
      if (action === 'next' && page < data.pages.length - 1) page += 1;
      if (action === 'add' && !readOnly) {
        data.pages.push({ title: `Страница ${data.pages.length + 1}`, items: [] });
        page = data.pages.length - 1;
        emitChange();
      }
      updateLabel();
      paint();
    };
  });
  const undoBtn = root.querySelector('[data-action="undo"]');
  if (undoBtn) {
    undoBtn.onclick = () => {
      const prev = undoStack.pop();
      if (!prev) return;
      currentPage().items = JSON.parse(prev);
      paint();
      emitChange();
    };
  }

  function updateLabel() {
    pageLabel.textContent = `${page + 1} / ${data.pages.length}`;
  }

  /* ---------- API модуля ---------- */

  function getData() {
    return { pages: data.pages, index: page };
  }

  function setData(next) {
    data = normalize(next);
    page = data.index;
    undoStack.length = 0;
    updateLabel();
    paint();
  }

  if (!readOnly) {
    root.querySelector('[data-tool="pen"]').classList.add('active');
    root.querySelector(`[data-color="${COLORS[0]}"]`).classList.add('active');
    root.querySelector('[data-width="4"]').classList.add('active');
  } else {
    root.querySelector('[data-tool="pan"]').classList.add('active');
  }
  canvas.style.cursor = readOnly ? 'grab' : 'crosshair';
  updateLabel();

  const observer = new ResizeObserver(() => resize());
  observer.observe(stage);
  resize();

  return {
    getData,
    setData,
    destroy() {
      observer.disconnect();
      root.innerHTML = '';
    },
  };
}
