// Страница звонка ученика. Регистрации нет: ссылка вида /call/<токен> — личная и постоянная.
const token = location.pathname.split('/')[2] || '';
const $ = (id) => document.getElementById(id);
const stage = $('stage'); const bell = $('bell'); const title = $('title'); const msg = $('msg'); const actions = $('actions');
let callId = null; let timer = null;

async function api(path, method = 'GET') {
  const r = await fetch(`/api/student/call/${encodeURIComponent(token)}${path}`, { method });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || 'Нет связи');
  return data;
}

function setIdle(name) {
  stage.classList.remove('calling');
  title.textContent = name ? `Привет, ${name}!` : 'Привет!';
  msg.textContent = 'Нажми на звонок, чтобы позвонить преподавателю';
  bell.disabled = false; actions.innerHTML = '';
}

function setCalling() {
  stage.classList.add('calling'); bell.disabled = true;
  msg.textContent = 'Звоним… подожди ответа';
  actions.innerHTML = '<button class="btn" id="cancel">Отменить</button>';
  $('cancel').onclick = async () => { clearInterval(timer); try { await api(`/cancel/${callId}`, 'POST'); } catch { /* уже закрыт */ } setIdle(window.__name); };
}

async function startBuiltin(lessonId) {
  stage.classList.remove('calling');
  const room = await fetch(`/api/student/lessons/${lessonId}/video-room`).then((r) => r.json());
  if (!room || room.error) throw new Error('Комната ещё не открыта');
  const [{ SlovoVideoCall }, cfg] = await Promise.all([import('/video-call.js'), fetch('/api/student/video/config').then((r) => r.json())]);
  await fetch(`/api/student/video/rooms/${room.id}/join`, { method: 'POST' });
  const call = new SlovoVideoCall({ role: 'student', roomId: room.id, iceServers: cfg.iceServers });
  document.body.classList.add('in-video'); msg.textContent = ''; actions.innerHTML = ''; msg.textContent = ''; actions.innerHTML = '';
  $('video').innerHTML = '<p id="vnote">Соединяюсь…</p><video class="remote" autoplay playsinline></video><button class="btn" id="stop">Выйти</button>';
  const rv = $('video').querySelector('video.remote');
  call.addEventListener('remote-track', (e) => { rv.srcObject = e.detail.streams[0]; $('vnote').textContent = ''; });
  call.addEventListener('remote-hangup', () => { $('vnote').textContent = 'Преподаватель завершил урок'; });
  call.addEventListener('error', (e) => { $('vnote').textContent = e.detail?.message || 'Ошибка видеосвязи'; });
  await call.start();
  const lv = document.createElement('video'); lv.className = 'local'; lv.muted = true; lv.autoplay = true; lv.playsInline = true; lv.srcObject = call.localStream; $('video').append(lv);
  $('stop').onclick = async () => { try { await call.stop(); } catch { /* закрыт */ } location.reload(); };
}

async function poll() {
  try {
    const s = await api(`/status/${callId}`);
    if (s.status === 'ringing') return;
    clearInterval(timer);
    if (s.status === 'answered' && s.mode === 'telemost' && s.meetingUrl) {
      title.textContent = 'Преподаватель ответил'; msg.textContent = 'Открываю видеозвонок…'; stage.classList.remove('calling');
      actions.innerHTML = `<a class="btn primary" href="${s.meetingUrl}">Войти в видеозвонок</a>`;
      location.href = s.meetingUrl;
    } else if (s.status === 'answered' && s.mode === 'builtin') {
      title.textContent = 'Преподаватель ответил'; msg.textContent = 'Разреши камеру и микрофон, когда браузер спросит';
      try { await startBuiltin(s.lessonId); } catch (e) { msg.textContent = e.message; actions.innerHTML = '<button class="btn primary" id="again">Попробовать ещё раз</button>'; $('again').onclick = () => startBuiltin(s.lessonId); }
    } else {
      setIdle(window.__name); msg.textContent = 'Преподаватель сейчас не ответил. Можно позвонить ещё раз.';
    }
  } catch (e) { msg.textContent = e.message; }
}

bell.onclick = async () => {
  bell.disabled = true;
  try { const r = await api('/ring', 'POST'); callId = r.callId; setCalling(); timer = setInterval(poll, 2000); }
  catch (e) { msg.textContent = e.message; bell.disabled = false; }
};

try { const info = await api(''); window.__name = info.name; setIdle(info.name); }
catch { title.textContent = 'Ссылка не работает'; msg.textContent = 'Попроси преподавателя прислать новую ссылку.'; stage.style.display = 'none'; }
