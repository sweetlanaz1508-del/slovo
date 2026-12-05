import { empty as mcEmpty } from './student-mascot.js';
// Кабинет ученика: «Мои темы», страница темы, прогресс, оформление.
// Без процентов, без сравнения с другими учениками, без школьных оценок.

export function createStudentCabinet({ esc, api, pill, state, repaint, fmtDateTime, fmtDate }) {
  const STATUS_PILL = { todo: ['Предстоит', 'muted', '○'], learning: ['Изучаем сейчас', 'warn', '▶'], review: ['Повторить', 'danger', '↻'], done: ['Освоено', 'ok', '✓'] };
  const statusPill = (s) => { const [t, k, i] = STATUS_PILL[s] || STATUS_PILL.todo; return `<span class="pill ${k}"><span aria-hidden="true">${i}</span> ${t}</span>`; };

  /* ---------- Мои темы: дорога ---------- */
  const STOP_ICON = { todo: '○', learning: '▶', review: '↻', done: '✓' };
  async function paintTopics(body) {
    if (state.topicKey) return paintTopic(body, state.topicKey);
    body.innerHTML = '<div class="sheet"><p class="small">Загружаем дорогу…</p></div>';
    let d;
    try { d = await api('/api/student/topics'); } catch (e) { body.innerHTML = `<div class="sheet"><p class="small">${esc(e.message)}</p></div>`; return; }
    const filter = state.topicFilter || 'all';
    const chips = [['all', 'Все', d.items.length], ['learning', 'Изучаем сейчас', d.counts.learning], ['review', 'Повторить', d.counts.review], ['todo', 'Впереди', d.counts.todo], ['done', 'Освоено', d.counts.done]];
    const list = d.items.filter((i) => filter === 'all' || i.status === filter);
    body.innerHTML = `
      <section class="w-hello"><h1>Моя дорога</h1><p>${esc(d.subject)}, ${d.grade} класс. Каждая остановка — тема. Нажми на любую, чтобы открыть её.</p></section>
      <div class="w-chips" role="group" aria-label="Показать темы">${chips.map(([k, t, n]) => `<button type="button" class="w-chip ${filter === k ? 'on' : ''}" data-f="${k}" aria-pressed="${filter === k}">${t} <b>${n}</b></button>`).join('')}</div>
      ${d.items.length ? d.sections.map((sec, si) => {
        const items = list.filter((i) => i.section === sec);
        return items.length ? `<section class="isle isle-${si % 5}"><h2>${esc(sec)}</h2><div class="road">${items.map((i) => `<button type="button" class="stop st-${i.status}" data-topic="${i.key}"><span class="stop-dot" aria-hidden="true">${STOP_ICON[i.status] || '○'}</span><span class="stop-name">${esc(i.name)}</span><span class="stop-st">${(STATUS_PILL[i.status] || STATUS_PILL.todo)[0]}</span></button>`).join('')}</div></section>` : '';
      }).join('') || `<div class="sheet">${mcEmpty('В этой группе пока пусто','Выбери другую вкладку выше.')}</div>` : `<div class="sheet">${mcEmpty('Твоя дорога скоро появится','Как только преподаватель откроет карту тем для твоего класса, здесь будут остановки.', 'sleep')}</div>`}`;
    body.querySelectorAll('[data-f]').forEach((b) => { b.onclick = () => { state.topicFilter = b.dataset.f; paintTopics(body); }; });
    body.querySelectorAll('[data-topic]').forEach((b) => { b.onclick = () => { state.topicKey = b.dataset.topic; paintTopics(body); window.scrollTo(0, 0); }; });
  }

  /* ---------- Страница темы ---------- */
  async function paintTopic(body, key) {
    body.innerHTML = '<div class="sheet"><p class="small">Открываем тему…</p></div>';
    let t;
    try { t = await api(`/api/student/topics/${encodeURIComponent(key)}`); } catch (e) { state.topicKey = null; body.innerHTML = `<div class="sheet"><p class="small">${esc(e.message)}</p></div>`; return; }
    body.innerHTML = `
      <button type="button" class="w-back" id="tp-back">← К дороге</button>
      <div class="sheet">
        <div class="small">${esc(t.section)} · ${t.grade} класс</div>
        <h2 style="margin:4px 0 8px">${esc(t.name)}</h2>
        <p style="margin:0 0 6px">${statusPill(t.status)}</p>
        <p class="small" style="margin:0">${esc(t.reason)}</p>
        ${t.gate ? `<p class="small" style="margin:6px 0 0"><b>${t.pct}%</b> · ${esc(t.gate)}</p>` : ''}
      </div>
      <div class="sheet"><h3 style="margin-top:0">Что нужно уметь</h3>
        <div class="list">${t.skills.map((s) => `<div class="row"><div class="row-main"><div class="row-title">${esc(s.name)}</div></div>${s.level ? pill(s.levelText, s.level === 'sure' ? 'ok' : s.level === 'hint' ? 'warn' : 'danger') : pill(s.levelText, 'muted')}</div>`).join('')}</div>
      </div>
      <div class="sheet"><h3 style="margin-top:0">Объяснения и материалы</h3>
        ${t.materials.length ? `<div class="list">${t.materials.map((m) => `<details class="row" style="display:block"><summary class="row-title" style="cursor:pointer">${esc(m.title)}</summary>${m.body ? `<div class="step-text" style="white-space:pre-wrap;margin-top:8px">${esc(m.body)}</div>` : ''}${m.url ? `<p style="margin:8px 0 0"><a class="btn sm" href="${esc(m.url)}" target="_blank" rel="noopener noreferrer">Открыть</a></p>` : ''}</details>`).join('')}</div>` : '<p class="small" style="margin:0">Преподаватель пока не открыл материалы по этой теме. Объяснение будет на занятии.</p>'}
      </div>
      <div class="sheet"><h3 style="margin-top:0">Упражнения и задания</h3>
        ${t.assignments.length ? `<div class="list">${t.assignments.map((a) => `<div class="row" data-task="${a.id}" style="cursor:pointer"><div class="row-main"><div class="row-title">${esc(a.title)}</div><div class="row-sub">${a.dueAt ? `срок ${esc(fmtDateTime(a.dueAt))}` : 'без срока'}</div></div>${pill(a.status === 'returned' ? 'на доработку' : a.status === 'checked' ? 'проверено' : a.status === 'submitted' ? 'сдано' : 'к выполнению', a.status === 'checked' ? 'ok' : a.status === 'returned' ? 'danger' : '')}</div>`).join('')}</div>` : '<p class="small" style="margin:0">Заданий по этой теме пока нет.</p>'}
      </div>
      ${t.lessons.length ? `<div class="sheet"><h3 style="margin-top:0">Занятия по теме</h3><div class="list">${t.lessons.map((l) => `<div class="row"><div class="row-main"><div class="row-title">${esc(fmtDateTime(l.startsAt))}</div></div>${pill(l.status === 'done' ? 'проведено' : 'впереди', l.status === 'done' ? 'ok' : '')}</div>`).join('')}</div></div>` : ''}`;
    body.querySelector('#tp-back').onclick = () => { state.topicKey = null; paintTopics(body); };
    body.querySelectorAll('[data-task]').forEach((el) => { el.onclick = () => { state.tab = 'tasks'; state.assignment = el.dataset.task; repaint(); }; });
  }

  /* ---------- Прогресс ---------- */
  const starCount = (p) => (p.lessons || 0) + (p.checked || 0);
  async function paintProgress(body) {
    body.innerHTML = '<div class="sheet"><p class="small">Считаем твой путь…</p></div>';
    let p;
    try { p = await api('/api/student/progress'); } catch (e) { body.innerHTML = `<div class="sheet"><p class="small">${esc(e.message)}</p></div>`; return; }
    const groups = [['sure', 'Делаю уверенно', 'ok'], ['hint', 'Получается с подсказкой', 'warn'], ['gap', 'Пока осваиваю', 'danger']];
    const n = starCount(p); const shown = Math.min(n, 40);
    body.innerHTML = `
      <section class="w-hello"><h1>Мои результаты</h1><p>${esc(p.note)}</p></section>
      <div class="sheet jar"><h2>Копилка звёзд</h2>
        <p class="small">Звезда за каждое проведённое занятие и каждое проверенное задание.</p>
        <div class="stars" aria-label="Звёзд: ${n}">${n ? '<i>★</i>'.repeat(shown) + (n > shown ? `<b>+${n - shown}</b>` : '') : '<span class="small">Первая звезда появится после первого занятия или проверенного задания.</span>'}</div>
        <div class="prog-big"><div><b>${p.topics.done}</b><span>тем освоено из ${p.totalTopics}</span></div><div><b>${p.lessons}</b><span>занятий проведено</span></div><div><b>${p.checked}</b><span>заданий проверено</span></div></div>
        <div class="prog-bar" role="img" aria-label="Темы: освоено ${p.topics.done}, изучаем ${p.topics.learning}, повторить ${p.topics.review}, впереди ${p.topics.todo}">${['done', 'learning', 'review', 'todo'].map((k) => `<i class="pb-${k}" style="flex:${Math.max(p.topics[k], 0)}"></i>`).join('')}</div>
      </div>
      <div class="sheet"><h2>Наклейки</h2>
        <div class="badges stickers">${p.badges.map((b, i) => `<div class="badge ${b.earned ? 'on' : ''}" style="--tilt:${(i % 5 - 2) * 2}deg"><span aria-hidden="true">${b.earned ? '★' : '☆'}</span><b>${esc(b.title)}</b><small>${b.earned ? 'получено' : esc(b.hint)}</small></div>`).join('')}</div>
      </div>
      <div class="sheet"><h2>Мои умения</h2>
        ${p.skills.length ? groups.map(([k, t, c]) => { const items = p.skills.filter((s) => s.level === k); return items.length ? `<div class="ai-label" style="margin-top:10px">${t}</div><div class="bubbles">${items.map((s) => `<span class="bubble ${c}">${esc(s.name)}</span>`).join('')}</div>` : ''; }).join('') : mcEmpty('Здесь появятся твои умения','После первых занятий и заданий я покажу, что у тебя уже получается.')}
      </div>
      ${p.recent.length ? `<div class="sheet"><h2>Недавно проверено</h2><div class="list">${p.recent.map((r) => `<div class="row"><div class="row-main"><div class="row-title">${esc(r.title)}</div><div class="row-sub">${esc(fmtDate(r.at))}</div></div></div>`).join('')}</div></div>` : ''}`;
  }
  async function homeStars(box) {
    try {
      const p = await api('/api/student/progress'); const n = starCount(p); const got = p.badges.filter((b) => b.earned);
      box.innerHTML = `<div class="ts-n">${n}<i>★</i></div><div class="ts-row">${got.slice(0, 4).map((b) => `<span class="ts-st" title="${esc(b.title)}">★</span>`).join('') || '<small>Наклейки появятся с первыми успехами</small>'}</div>`;
    } catch { box.innerHTML = ''; }
  }
  async function homeRoad(box) {
    try {
      const d = await api('/api/student/topics');
      const cur = d.items.find((i) => i.status === 'learning') || d.items.find((i) => i.status === 'review') || d.items.find((i) => i.status === 'todo');
      if (!d.items.length) { box.innerHTML = `<div class="tr-empty">${mcEmpty('Дорога скоро появится','Преподаватель откроет карту тем.')}</div>`; return; }
      box.innerHTML = `<div class="tr-dots">${d.items.slice(0, 12).map((i) => `<i class="st-${i.status}"></i>`).join('')}</div>${cur ? `<div class="tr-now"><small>${cur.status === 'review' ? 'Пора повторить' : cur.status === 'learning' ? 'Изучаем сейчас' : 'Дальше'}</small><b>${esc(cur.name)}</b></div>` : '<div class="tr-now"><b>Все темы пройдены</b></div>'}`;
    } catch { box.innerHTML = ''; }
  }

  /* ---------- Оформление ---------- */
  const WALLS = { space: 'Космос', sea: 'Море', mountains: 'Горы', city: 'Город вечером', aurora: 'Северное сияние', garden: 'Сад', candy: 'Конфетти', books: 'Книжный мир', dawn: 'Рассвет', forest: 'Лес', night: 'Ночь', waves: 'Волны', dots: 'Точки', paper: 'Бумага', grid: 'Клетка', plain: 'Без рисунка' };
  const ACCENTS = { lilac: ['Фиалка', 'linear-gradient(135deg,#9660ff,#6070ff)'], peach: ['Персик', 'linear-gradient(135deg,#ffa06e,#ff6ea0)'], mint: ['Мята', 'linear-gradient(135deg,#78e8b8,#60aaff)'], azure: ['Лазурь', 'linear-gradient(135deg,#18e0d0,#7c5cff)'] };
  const accent = () => { try { return localStorage.getItem('slovo-accent') || 'lilac'; } catch { return 'lilac'; } };
  const THEMES = { auto: 'Как на устройстве', light: 'Светлая', dark: 'Тёмная' };

  function applyPrefs(prefs) {
    const root = document.documentElement;
    const dark = prefs.theme === 'dark' || (prefs.theme === 'auto' && window.matchMedia?.('(prefers-color-scheme: dark)').matches);
    root.setAttribute('data-scheme', dark ? 'dark' : 'light');
    root.setAttribute('data-wall', prefs.wallpaper || 'plain');
    root.setAttribute('data-accent', accent());
    root.setAttribute('data-tone', prefs.theme === 'light' ? 'light' : 'dark');
    if (prefs.wallpaper === 'custom' && prefs.image) root.style.setProperty('--wall-img', `url(${prefs.image})`); else root.style.removeProperty('--wall-img');
  }
  async function loadPrefs() {
    try { const p = await api('/api/student/prefs'); state.prefs = p; applyPrefs(p); } catch { /* оформление не критично */ }
  }
  async function paintLook(body) {
    if (!state.prefs) await loadPrefs();
    const p = state.prefs || { theme: 'auto', wallpaper: 'plain' };
    body.innerHTML = `
      <div class="sheet"><h3 style="margin-top:0">Оформление</h3>
        <p class="small" style="margin:0 0 12px">Выбери, как выглядит твой кабинет. Выбор сохраняется в твоём аккаунте и будет на любом устройстве.</p>
        <div class="ai-label">Тема</div>
        <div class="topic-chips" role="radiogroup" aria-label="Тема оформления">${Object.entries(THEMES).map(([k, t]) => `<button type="button" role="radio" aria-checked="${p.theme === k}" class="topic-chip ${p.theme === k ? 'on' : ''}" data-theme-pick="${k}">${t}</button>`).join('')}</div>
        <div class="ai-label" style="margin-top:14px">Цвет</div>
        <div class="topic-chips acc-chips" role="radiogroup" aria-label="Цвет интерфейса">${Object.entries(ACCENTS).map(([k, [t, c]]) => `<button type="button" role="radio" aria-checked="${accent() === k}" class="topic-chip ${accent() === k ? 'on' : ''}" data-acc="${k}"><i style="background:${c}"></i>${t}</button>`).join('')}</div>
        <div class="ai-label" style="margin-top:14px">Обои</div>
        <div class="own-pic mt"><label class="btn sm" for="own-pic">${p.image ? 'Заменить свою картинку' : 'Загрузить свою картинку'}</label><input id="own-pic" type="file" accept="image/png,image/jpeg,image/webp" hidden>
          ${p.image ? `<img class="own-prev" src="${p.image}" alt="Ваша картинка"><button type="button" class="btn sm ${p.wallpaper === 'custom' ? 'primary' : ''}" id="own-use">${p.wallpaper === 'custom' ? 'Картинка включена' : 'Поставить на фон'}</button><button type="button" class="btn sm" id="own-del">Убрать</button>` : '<span class="small">Фото или рисунок станут фоном кабинета. Видите его только вы.</span>'}</div>
        <div class="wall-grid" role="radiogroup" aria-label="Обои">${Object.entries(WALLS).filter(([k]) => k !== 'custom').map(([k, t]) => `<button type="button" role="radio" aria-checked="${p.wallpaper === k}" class="wall-tile ${p.wallpaper === k ? 'on' : ''}" data-wall-pick="${k}"><span class="wall-prev" data-wall="${k}"></span><span>${t}</span></button>`).join('')}</div>
      </div>`;
    const save = async (patch) => {
      try { state.prefs = await api('/api/student/prefs', { method: 'PUT', body: patch }); applyPrefs(state.prefs); paintLook(body); } catch (e) { alert(e.message); }
    };
    body.querySelectorAll('[data-acc]').forEach((b) => { b.onclick = () => { try { localStorage.setItem('slovo-accent', b.dataset.acc); } catch { /* ok */ } document.documentElement.setAttribute('data-accent', b.dataset.acc); paintLook(body); }; });
    body.querySelectorAll('[data-theme-pick]').forEach((b) => { b.onclick = () => save({ theme: b.dataset.themePick }); });
    body.querySelector('#own-pic')?.addEventListener('change', (e) => {
      const file = e.target.files[0]; if (!file) return;
      const img = new Image(); const url = URL.createObjectURL(file);
      img.onload = () => {
        const k = Math.min(1, 1600 / Math.max(img.width, img.height));
        const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        let q = 0.82; let data = c.toDataURL('image/jpeg', q);
        while (data.length > 1_300_000 && q > 0.35) { q -= 0.1; data = c.toDataURL('image/jpeg', q); }
        save({ image: data, wallpaper: 'custom' });
      };
      img.onerror = () => alert('Не удалось открыть картинку');
      img.src = url;
    });
    body.querySelector('#own-use')?.addEventListener('click', () => save({ wallpaper: 'custom' }));
    body.querySelector('#own-del')?.addEventListener('click', () => save({ image: '', wallpaper: 'plain' }));
    body.querySelectorAll('[data-wall-pick]').forEach((b) => { b.onclick = () => save({ wallpaper: b.dataset.wallPick }); });
  }

  /* ---------- Главная: время до урока и уведомления ---------- */
  function until(iso) {
    const ms = new Date(iso).getTime() - Date.now();
    if (ms <= 0) return 'урок уже идёт или скоро начнётся';
    const m = Math.round(ms / 60000);
    if (m < 60) return `через ${m} мин`;
    const h = Math.floor(m / 60);
    if (h < 24) return `через ${h} ч ${m % 60} мин`;
    const d = Math.floor(h / 24);
    return `через ${d} дн ${h % 24} ч`;
  }
  function untilShort(iso) {
    const ms = new Date(iso).getTime() - Date.now();
    if (ms <= 0) return 'сейчас';
    const m = Math.round(ms / 60000);
    if (m < 60) return `${m} мин`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h} ч ${m % 60} мин`;
    return `${Math.floor(h / 24)} дн ${h % 24} ч`;
  }
  async function homeNotices(box) {
    try {
      const n = await api('/api/student/notices');
      box.innerHTML = n.length ? `<ul class="notice-list">${n.map((x) => `<li class="notice ${x.kind}">${esc(x.text)}</li>`).join('')}</ul>` : '<p class="small" style="margin:0">Новых уведомлений нет.</p>';
    } catch { box.innerHTML = ''; }
  }

  return { paintTopics, paintProgress, paintLook, loadPrefs, until, untilShort, homeNotices, homeRoad, homeStars, applyPrefs };
}
