// Расписание: неделя, серии, переносы, напоминания, экспорт в календарь.

export function createScheduleViews(ctx) {
  const { api, esc, view, modal, toast, pill, emptyState, fmtDate, fmtTime, toLocalInput, state, navigate, openLessonDialog } = ctx;

  const WEEKDAYS = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];

  function startOfWeekIso(anchor) {
    const base = anchor ? new Date(anchor) : new Date();
    const shift = (base.getDay() + 6) % 7;
    const monday = new Date(base);
    monday.setDate(base.getDate() - shift);
    monday.setHours(0, 0, 0, 0);
    return monday.toISOString();
  }

  async function renderCalendar() {
    if (!state.calendar) state.calendar = { anchor: new Date().toISOString(), tab: 'week' };
    const [week, reminders] = await Promise.all([
      api(`/api/schedule/week?anchor=${encodeURIComponent(state.calendar.anchor)}`),
      api('/api/reminders'),
    ]);
    if (!state.students.length) state.students = await api('/api/students');

    const todayKey = new Date().toISOString().slice(0, 10);
    const from = new Date(week.from);
    const to = new Date(week.to);
    const rangeLabel = `${from.getDate()}.${String(from.getMonth() + 1).padStart(2, '0')} — ${to.getDate()}.${String(to.getMonth() + 1).padStart(2, '0')}`;

    view.innerHTML = `
      <div class="page-head">
        <div>
          <h1 class="page-title">Расписание</h1>
          <p class="page-sub">${rangeLabel} · занятий: ${week.totalLessons} · часов: ${(week.totalMinutes / 60).toFixed(1)}</p>
        </div>
        <div class="toolbar" style="margin:0">
          <button class="btn" id="cal-prev">‹</button>
          <button class="btn" id="cal-today">Эта неделя</button>
          <button class="btn" id="cal-next">›</button>
          <button class="btn" id="cal-series">Серия занятий</button>
          <button class="btn primary" id="cal-add">Занятие</button>
        </div>
      </div>

      <div class="week" id="week"></div>

      <div class="grid two mt">
        <div class="card">
          <h3>Напоминания</h3>
          <div id="reminders"></div>
          <button class="btn sm mt" id="rem-ensure">Подготовить напоминания на 3 недели</button>
        </div>
        <div class="card">
          <h3>Календарь наружу</h3>
          <p class="small">Файл .ics открывается в календаре iPhone, iPad, «Google Календаре» и Outlook. Это не публикация в интернете — файл скачивается на устройство.</p>
          <a class="btn mt" href="/api/schedule/ics" download>Скачать .ics</a>
        </div>
      </div>
    `;

    const weekBox = view.querySelector('#week');
    weekBox.innerHTML = week.days
      .map((day) => {
        const date = new Date(`${day.date}T00:00:00`);
        return `<div class="week-day ${day.date === todayKey ? 'today' : ''}">
          <div class="week-day-name">${WEEKDAYS[date.getDay()]}</div>
          <div class="week-day-num">${date.getDate()}</div>
          ${day.lessons.length
            ? day.lessons
                .map(
                  (l) => `<div class="week-slot ${l.status === 'cancelled' ? 'cancelled' : l.status === 'done' ? 'done' : ''}" data-lesson="${l.id}">
                    ${esc(fmtTime(l.startsAt))} ${esc((l.studentName || 'без ученика').split(' ')[0])}
                  </div>`,
                )
                .join('')
            : '<div class="small">—</div>'}
        </div>`;
      })
      .join('');

    weekBox.querySelectorAll('[data-lesson]').forEach((el) => {
      el.onclick = async () => {
        const lessons = await api('/api/lessons');
        const lesson = lessons.find((l) => l.id === el.dataset.lesson);
        if (lesson) openLessonDialog(lesson);
      };
    });

    view.querySelector('#cal-prev').onclick = () => {
      const d = new Date(state.calendar.anchor);
      d.setDate(d.getDate() - 7);
      state.calendar.anchor = d.toISOString();
      renderCalendar();
    };
    view.querySelector('#cal-next').onclick = () => {
      const d = new Date(state.calendar.anchor);
      d.setDate(d.getDate() + 7);
      state.calendar.anchor = d.toISOString();
      renderCalendar();
    };
    view.querySelector('#cal-today').onclick = () => {
      state.calendar.anchor = new Date().toISOString();
      renderCalendar();
    };
    view.querySelector('#cal-add').onclick = () => openLessonDialog();
    view.querySelector('#cal-series').onclick = () => openSeriesDialog();

    const remBox = view.querySelector('#reminders');
    remBox.innerHTML = reminders.length
      ? `<div class="list">${reminders
          .map(
            (r) => `<div class="row">
              <div class="row-main">
                <div class="row-title">${esc(r.text || r.lessonTopic || 'Занятие')}</div>
                <div class="row-sub">${esc(fmtDate(r.dueAt))}${r.studentName ? ` · ${esc(r.studentName)}` : ''}</div>
              </div>
              <div class="row-actions">
                <button class="btn sm" data-snooze="${r.id}">+15 мин</button>
                <button class="btn sm" data-done="${r.id}">Готово</button>
              </div>
            </div>`,
          )
          .join('')}</div>`
      : emptyState('Напоминаний нет.');

    remBox.querySelectorAll('[data-done]').forEach((btn) => {
      btn.onclick = async () => {
        await api(`/api/reminders/${btn.dataset.done}/done`, { method: 'POST' });
        renderCalendar();
      };
    });
    remBox.querySelectorAll('[data-snooze]').forEach((btn) => {
      btn.onclick = async () => {
        await api(`/api/reminders/${btn.dataset.snooze}/snooze`, { method: 'POST', body: { minutes: 15 } });
        toast('Отложено на 15 минут');
        renderCalendar();
      };
    });
    view.querySelector('#rem-ensure').onclick = async () => {
      const res = await api('/api/reminders/ensure', { method: 'POST' });
      toast(`Добавлено напоминаний: ${res.created}`);
      renderCalendar();
    };
  }

  function openSeriesDialog() {
    const html = `
      <div class="field"><label>Ученик</label>
        <select class="select" id="ser-student">
          <option value="">Без ученика</option>
          ${state.students.map((s) => `<option value="${s.id}">${esc(s.fullName)} (${s.grade} класс)</option>`).join('')}
        </select>
      </div>
      <div class="form-row">
        <div class="field"><label>Первое занятие</label><input class="input" type="datetime-local" id="ser-start" value="${toLocalInput()}" /></div>
        <div class="field"><label>Длительность, мин</label><input class="input" type="number" id="ser-dur" value="60" min="15" max="240" step="5" /></div>
      </div>
      <div class="field"><label>Дни недели</label>
        <div class="toolbar" style="margin:0">
          ${[1, 2, 3, 4, 5, 6, 0]
            .map((d) => `<label class="btn sm" style="gap:6px"><input type="checkbox" data-day="${d}" ${d === new Date().getDay() ? 'checked' : ''} style="width:18px;height:18px;accent-color:#7c4dff" />${WEEKDAYS[d]}</label>`)
            .join('')}
        </div>
      </div>
      <div class="form-row">
        <div class="field"><label>Сколько недель</label><input class="input" type="number" id="ser-weeks" value="8" min="1" max="52" /></div>
        <div class="field"><label>Напомнить за, мин</label><input class="input" type="number" id="ser-remind" value="30" min="5" max="1440" /></div>
      </div>
      <div class="field"><label>Тема</label><input class="input" id="ser-topic" /></div>
      <div class="field"><label>Ссылка на встречу</label><input class="input" id="ser-url" inputmode="url" placeholder="https://telemost.yandex.ru/…" /></div>
      <p class="small" id="ser-preview">Выберите дни — покажу, сколько занятий получится.</p>
      <div class="modal-actions">
        <button class="btn" id="ser-cancel">Отмена</button>
        <button class="btn primary" id="ser-save">Создать серию</button>
      </div>
    `;
    modal('Серия занятий', html, (dialog, close) => {
      const collect = () => ({
        startsAt: dialog.querySelector('#ser-start').value ? new Date(dialog.querySelector('#ser-start').value).toISOString() : null,
        weekdays: [...dialog.querySelectorAll('[data-day]')].filter((c) => c.checked).map((c) => Number(c.dataset.day)),
        weeks: Number(dialog.querySelector('#ser-weeks').value) || 8,
      });
      const preview = async () => {
        const body = collect();
        if (!body.startsAt || !body.weekdays.length) {
          dialog.querySelector('#ser-preview').textContent = 'Выберите дни недели.';
          return;
        }
        try {
          const dates = await api('/api/schedule/preview', { method: 'POST', body });
          dialog.querySelector('#ser-preview').textContent = `Получится ${dates.length} занятий: ${dates[0] ? fmtDate(dates[0], false) : ''} … ${dates.length ? fmtDate(dates[dates.length - 1], false) : ''}`;
        } catch {
          dialog.querySelector('#ser-preview').textContent = 'Не удалось рассчитать.';
        }
      };
      dialog.querySelectorAll('[data-day]').forEach((cb) => (cb.onchange = preview));
      dialog.querySelector('#ser-weeks').oninput = preview;
      dialog.querySelector('#ser-start').onchange = preview;
      preview();

      dialog.querySelector('#ser-cancel').onclick = close;
      dialog.querySelector('#ser-save').onclick = async () => {
        const body = collect();
        if (!body.startsAt) return toast('Укажите дату первого занятия');
        if (!body.weekdays.length) return toast('Выберите хотя бы один день');
        body.studentId = dialog.querySelector('#ser-student').value || null;
        body.durationMin = Number(dialog.querySelector('#ser-dur').value) || 60;
        body.topic = dialog.querySelector('#ser-topic').value.trim();
        body.meetingUrl = dialog.querySelector('#ser-url').value.trim();
        body.remindMinutes = Number(dialog.querySelector('#ser-remind').value) || 0;
        try {
          const res = await api('/api/schedule/series', { method: 'POST', body });
          close();
          toast(`Создано занятий: ${res.count}`);
          renderCalendar();
        } catch (e) {
          toast(e.message);
        }
      };
    });
  }

  return { renderCalendar };
}
