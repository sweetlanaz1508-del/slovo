// Входящий звонок ученика (баннер у учителя) и блок «Звонок ученика» в карточке.

export function createCallsUi(ctx) {
  const { api, esc, toast, openRoom, state } = ctx;
  let timer = null;
  let shown = new Set();
  let audio = null;

  function beep() {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const o = audio.createOscillator(); const g = audio.createGain();
      o.type = 'sine'; o.frequency.value = 880; g.gain.value = 0.06;
      o.connect(g); g.connect(audio.destination); o.start(); o.stop(audio.currentTime + 0.25);
    } catch { /* звук необязателен */ }
  }

  function host() {
    let el = document.getElementById('call-banners');
    if (!el) { el = document.createElement('div'); el.id = 'call-banners'; el.setAttribute('role', 'alert'); document.body.append(el); }
    return el;
  }

  async function tick() {
    let list = [];
    try { list = await api('/api/calls/ringing'); } catch { return; }
    const box = host();
    const ids = new Set(list.map((c) => c.id));
    if (list.some((c) => !shown.has(c.id))) beep();
    shown = ids;
    box.innerHTML = list.map((c) => `
      <div class="call-banner" data-id="${c.id}">
        <span class="call-bell" aria-hidden="true">🔔</span>
        <div><b>${esc(c.studentName)}</b> звонит${c.grade ? ` · ${c.grade} кл.` : ''}<br><small>${c.hasTelemost ? 'Телемост' : 'видео платформы'}</small></div>
        <button class="btn sm primary" data-answer="${c.id}">Ответить</button>
        <button class="btn sm" data-dismiss="${c.id}">Не сейчас</button>
      </div>`).join('');
    box.querySelectorAll('[data-answer]').forEach((b) => {
      b.onclick = async () => {
        b.disabled = true;
        // окно открываем сразу по клику, иначе браузер заблокирует всплывающее окно
        const win = list.find((c) => c.id === b.dataset.answer)?.meetingUrl ? window.open('about:blank', '_blank') : null;
        try {
          const r = await api(`/api/calls/${b.dataset.answer}/answer`, { method: 'POST', body: {} });
          if (win && r.meetingUrl) win.location.href = r.meetingUrl; else win?.close();
          await tick();
          state.autoVideo = r.mode === 'builtin';
          openRoom(r.lessonId); // доска со смоделированным уроком открывается сразу
        } catch (e) { win?.close(); toast(e.message); b.disabled = false; }
      };
    });
    box.querySelectorAll('[data-dismiss]').forEach((b) => {
      b.onclick = async () => { await api(`/api/calls/${b.dataset.dismiss}/dismiss`, { method: 'POST' }).catch(() => {}); tick(); };
    });
  }

  function start() { if (!timer) { tick(); timer = setInterval(tick, 4000); } }

  async function renderCallBox(studentId, el) {
    const link = await api(`/api/students/${studentId}/call-link`).catch(() => null);
    const full = link ? `${(window.SLOVO_BASE || location.origin)}${link.path}` : '';
    el.innerHTML = `
      <div class="card mt" id="call-card">
        <h3>Звонок ученика</h3>
        ${link ? `
          <p class="small">Отправьте эту ссылку один раз. Ученик открывает её, видит только звонок и нажимает на него — регистрация не нужна.</p>
          <div class="form-row"><input class="input" readonly id="cl-url" value="${esc(full)}" /><button class="btn" id="cl-copy">Копировать</button></div>
          <p class="small" style="margin-top:6px">Адрес «${esc((window.SLOVO_BASE || location.origin))}» должен открываться у ученика (не localhost) — см. инструкцию.</p>` : '<p class="small">Личная ссылка ещё не создана.</p>'}
        <div class="field" style="margin-top:10px"><label>Постоянная ссылка Яндекс Телемоста (необязательно)</label>
          <input class="input" id="cl-meet" placeholder="https://telemost.yandex.ru/j/…" value="${esc(link?.meetingUrl || '')}" />
          <p class="small" style="margin:6px 0 0">Если указана — после ответа ученик попадёт в ваш Телемост. Если пусто — видео платформы.</p></div>
        <div class="modal-actions" style="justify-content:flex-start">
          <button class="btn primary" id="cl-save">${link ? 'Сохранить' : 'Создать ссылку'}</button>
          ${link ? '<button class="btn danger" id="cl-new">Сменить ссылку</button>' : ''}
        </div>
      </div>`;
    const save = async (extra = {}) => {
      try { await api(`/api/students/${studentId}/call-link`, { method: 'PUT', body: { meetingUrl: el.querySelector('#cl-meet').value, ...extra } }); toast('Сохранено'); renderCallBox(studentId, el); }
      catch (e) { toast(e.message); }
    };
    el.querySelector('#cl-save').onclick = () => save();
    const nb = el.querySelector('#cl-new');
    if (nb) nb.onclick = () => { if (confirm('Старая ссылка перестанет работать. Продолжить?')) save({ regenerate: true }); };
    const cp = el.querySelector('#cl-copy');
    if (cp) cp.onclick = async () => { try { await navigator.clipboard.writeText(full); toast('Ссылка скопирована'); } catch { el.querySelector('#cl-url').select(); } };
  }

  return { start, renderCallBox };
}
