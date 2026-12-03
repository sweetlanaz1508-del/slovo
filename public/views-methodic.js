/* Раздел «Методика»: источники и точные фрагменты.
   Правило: ИИ видит фрагмент только после трёх шагов, которые делает преподаватель:
   1) сверить текст с оригиналом, 2) подтвердить право использования источника, 3) утвердить. */

const SUBJECTS = { russian: 'Русский язык', literature: 'Литература', both: 'Оба предмета' };
const TYPES = { textbook: 'Учебник', workbook: 'Задачник', teacher_guide: 'Методическое пособие', collection: 'Сборник', reference: 'Справочник', other: 'Другое' };
const RIGHTS = { unknown: 'не определено', permitted: 'разрешено', limited: 'ограничено', prohibited: 'запрещено' };
const KINDS = { rule: 'Правило', exercise: 'Упражнение', methodology: 'Методика', example: 'Пример', reference: 'Справка', assessment: 'Проверочное', text_excerpt: 'Отрывок текста' };
const ROLES = { explain: 'объяснить', practice: 'потренировать', example: 'показать пример', assessment: 'проверить', methodology: 'для учителя', reference: 'справка' };
const REVIEW = { pending: ['ждёт утверждения', 'warn'], approved: ['утверждён', 'ok'], rejected: ['отклонён', 'danger'], archived: ['в архиве', 'muted'] };

export function createMethodicView(ctx) {
  const { api, esc, view, modal, toast, pill, emptyState } = ctx;
  const opts = (map, current) => Object.entries(map).map(([k, v]) => `<option value="${k}" ${current === k ? 'selected' : ''}>${esc(v)}</option>`).join('');

  // Каркас тем 4–11: названия тем и умения. Содержание уроков здесь не хранится.
  async function renderFrame(el, grade = 5) {
    const [pv, topics] = await Promise.all([api('/api/methodic/curriculum'), api(`/api/topics?grade=${grade}`)]);
    if (!pv.total) { el.innerHTML = `<h3>Каркас тем</h3><p class="small" style="margin:0">${esc(pv.note)}</p>`; return; }
    const bySection = {};
    topics.filter((t) => t.gradeMin === grade).forEach((t) => { (bySection[t.area || 'Без раздела'] ||= []).push(t.name); });
    el.innerHTML = `
      <h3>Каркас тем 4–11 классов</h3>
      <p class="small" style="margin:0 0 10px">${esc(pv.note)}</p>
      <div class="toolbar" style="margin:0 0 10px">
        ${[4, 5, 6, 7, 8, 9, 10, 11].map((g) => `<button class="btn sm ${g === grade ? 'primary' : ''}" data-fg="${g}">${g} кл. · ${pv.byGrade[g] ?? 0}</button>`).join('')}
        <button class="btn sm" id="fr-load" ${pv.missing ? '' : 'disabled'}>${pv.missing ? `Добавить недостающие темы (${pv.missing})` : 'Все темы загружены'}</button>
      </div>
      ${Object.keys(bySection).length ? Object.entries(bySection).map(([sec, names]) => `<div class="ai-label">${esc(sec)}</div><ul class="small" style="margin:4px 0 10px">${names.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>`).join('') : emptyState('Для этого класса тем пока нет. Нажмите «Добавить недостающие темы».')}`;
    el.querySelectorAll('[data-fg]').forEach((b) => { b.onclick = () => renderFrame(el, Number(b.dataset.fg)); });
    el.querySelector('#fr-load').onclick = async () => {
      try { const r = await api('/api/methodic/curriculum/load', { method: 'POST', body: {} }); toast(`Добавлено тем: ${r.topicsAdded}, умений: ${r.skillsAdded}`); renderFrame(el, grade); }
      catch (e) { toast(e.message); }
    };
  }

  async function renderMethodic() {
    const sources = await api('/api/methodic/sources');
    view.innerHTML = `
      <div class="page-head">
        <div>
          <h1 class="page-title">Методика</h1>
          <p class="page-sub">первоисточники и точные фрагменты — основа для уроков и подсказок ИИ</p>
        </div>
        <div class="toolbar" style="margin:0">
          <button class="btn" id="m-import">Загрузить пакет</button>
          <button class="btn primary" id="m-add">Добавить источник</button>
        </div>
      </div>
      <div class="card" id="m-frame"></div>
      <div class="card mt" id="m-packs"></div>
      <div class="card mt">
        <p class="small" style="margin:0 0 10px">ИИ берёт в урок только <b>утверждённые</b> фрагменты из источников с подтверждённым правом использования. Всё остальное для него не существует. Фрагмент хранится дословно, без пересказа.</p>
        <div id="m-list"></div>
      </div>`;
    renderFrame(view.querySelector('#m-frame'));
    renderPackages(view.querySelector('#m-packs'));
    const box = view.querySelector('#m-list');
    box.innerHTML = sources.length
      ? `<div class="list">${sources.map((s) => `
          <div class="row" data-src="${s.id}" style="cursor:pointer">
            <div class="row-main">
              <div class="row-title">${esc(s.title)}</div>
              <div class="row-sub">${esc(s.authors || 'автор не указан')}${s.publicationYear ? ` · ${s.publicationYear}` : ''} · ${s.gradeMin === s.gradeMax ? `${s.gradeMin} класс` : `${s.gradeMin}–${s.gradeMax} классы`} · ${esc(SUBJECTS[s.subject] || s.subject)}</div>
            </div>
            ${pill(`право: ${RIGHTS[s.rightsStatus] || s.rightsStatus}`, s.rightsStatus === 'permitted' ? 'ok' : 'warn')}
          </div>`).join('')}</div>`
      : emptyState('Источников пока нет. Добавьте учебник или пособие, затем вносите фрагменты, сверяя их с оригиналом.');
    box.querySelectorAll('[data-src]').forEach((el) => { el.onclick = () => renderSource(el.dataset.src); });
    view.querySelector('#m-add').onclick = () => openSourceDialog(null, renderMethodic);
    view.querySelector('#m-import').onclick = openImportDialog;
  }

  function openSourceDialog(src, done) {
    const html = `
      <div class="field"><label>Название</label><input class="input" id="x-title" value="${esc(src?.title || '')}" /></div>
      <div class="form-row">
        <div class="field"><label>Авторы / составители</label><input class="input" id="x-authors" value="${esc(src?.authors || '')}" /></div>
        <div class="field"><label>Год издания</label><input class="input" type="number" id="x-year" value="${esc(src?.publicationYear ?? '')}" /></div>
      </div>
      <div class="form-row">
        <div class="field"><label>Издательство</label><input class="input" id="x-pub" value="${esc(src?.publisher || '')}" /></div>
        <div class="field"><label>Место издания</label><input class="input" id="x-place" value="${esc(src?.publicationPlace || '')}" /></div>
      </div>
      <div class="form-row">
        <div class="field"><label>Тип</label><select class="select" id="x-type">${opts(TYPES, src?.type || 'textbook')}</select></div>
        <div class="field"><label>Предмет</label><select class="select" id="x-subj">${opts(SUBJECTS, src?.subject || 'russian')}</select></div>
      </div>
      <div class="form-row">
        <div class="field"><label>Класс от</label><input class="input" type="number" min="1" max="11" id="x-gmin" value="${esc(src?.gradeMin ?? 4)}" /></div>
        <div class="field"><label>Класс до</label><input class="input" type="number" min="1" max="11" id="x-gmax" value="${esc(src?.gradeMax ?? 4)}" /></div>
      </div>
      <div class="field"><label>Право использовать текст</label><select class="select" id="x-rights">${opts(RIGHTS, src?.rightsStatus || 'unknown')}</select></div>
      <div class="field"><label>Основание (обязательно, если «разрешено»)</label><input class="input" id="x-basis" value="${esc(src?.rightsBasis || '')}" placeholder="например: личный экземпляр, цитирование для занятий" />
        <p class="small" style="margin:6px 0 0">Это ваша отметка, а не юридическое заключение. Платформа ничего не определяет сама.</p></div>
      <div class="modal-actions"><button class="btn" id="x-cancel">Отмена</button><button class="btn primary" id="x-save">Сохранить</button></div>`;
    modal(src ? 'Источник' : 'Новый источник', html, (dialog, close) => {
      dialog.querySelector('#x-cancel').onclick = close;
      dialog.querySelector('#x-save').onclick = async () => {
        const g = (id) => dialog.querySelector(id).value.trim();
        const body = {
          title: g('#x-title'), authors: g('#x-authors'), publisher: g('#x-pub'), publicationPlace: g('#x-place'),
          publicationYear: g('#x-year') ? Number(g('#x-year')) : null,
          type: g('#x-type'), subject: g('#x-subj'), gradeMin: Number(g('#x-gmin')), gradeMax: Number(g('#x-gmax')),
          rightsStatus: g('#x-rights'), rightsBasis: g('#x-basis'),
        };
        try {
          if (src) await api(`/api/methodic/sources/${src.id}`, { method: 'PATCH', body });
          else await api('/api/methodic/sources', { method: 'POST', body });
          close(); toast('Сохранено'); done?.();
        } catch (e) { toast(e.message); }
      };
    });
  }

  async function renderSource(id) {
    const [src, frags] = await Promise.all([api(`/api/methodic/sources/${id}`), api(`/api/methodic/sources/${id}/fragments`)]);
    view.innerHTML = `
      <div class="page-head">
        <div>
          <button class="btn ghost sm" id="back">← Методика</button>
          <h1 class="page-title" style="margin-top:6px">${esc(src.title)}</h1>
          <p class="page-sub">${esc(src.authors || '')}${src.publicationYear ? ` · ${src.publicationYear}` : ''} · право: ${esc(RIGHTS[src.rightsStatus] || src.rightsStatus)}${src.rightsBasis ? ` (${esc(src.rightsBasis)})` : ''}</p>
        </div>
        <div class="toolbar" style="margin:0">
          <button class="btn" id="edit">Изменить источник</button>
          <button class="btn primary" id="add-frag">Добавить фрагмент</button>
        </div>
      </div>
      <div class="card"><div id="frags"></div></div>`;
    view.querySelector('#back').onclick = renderMethodic;
    view.querySelector('#edit').onclick = () => openSourceDialog(src, () => renderSource(id));
    view.querySelector('#add-frag').onclick = () => openFragmentDialog(src, null, () => renderSource(id));
    const box = view.querySelector('#frags');
    const list = Array.isArray(frags) ? frags : frags.items ?? [];
    box.innerHTML = list.length
      ? list.map((f) => {
        const [rt, rk] = REVIEW[f.reviewStatus] || [f.reviewStatus, 'muted'];
        const checked = f.transcriptionStatus === 'checked';
        return `
          <div class="frag" data-frag="${f.id}">
            <div class="row-title">${esc(f.title || KINDS[f.kind] || 'Фрагмент')} ${pill(rt, rk)} ${pill(checked ? 'текст сверен' : 'текст не сверен', checked ? 'ok' : 'warn')}</div>
            <div class="row-sub">${esc(KINDS[f.kind] || f.kind)} · ${esc(ROLES[f.role] || f.role)}${f.topic ? ` · ${esc(f.topic)}` : ''}${f.paragraphRef ? ` · ${esc(f.paragraphRef)}` : ''}${f.pageStart ? ` · с. ${f.pageStart}${f.pageEnd && f.pageEnd !== f.pageStart ? `–${f.pageEnd}` : ''}` : ''}</div>
            <blockquote class="source-quote">${esc(f.content)}</blockquote>
            <div class="toolbar" style="margin:6px 0 14px">
              ${!checked && f.reviewStatus !== 'archived' ? '<button class="btn sm" data-act="verify">Я сверила с оригиналом</button>' : ''}
              ${checked && f.reviewStatus !== 'approved' && f.reviewStatus !== 'archived' ? '<button class="btn sm primary" data-act="approve">Утвердить для уроков</button>' : ''}
              ${f.reviewStatus === 'pending' ? '<button class="btn sm" data-act="reject">Отклонить</button>' : ''}
              ${f.reviewStatus !== 'archived' ? '<button class="btn sm" data-act="edit">Изменить</button><button class="btn sm" data-act="archive">В архив</button>' : ''}
            </div>
          </div>`;
      }).join('')
      : emptyState('Фрагментов нет. Вставьте точный текст правила или упражнения и укажите страницу.');
    box.querySelectorAll('[data-frag]').forEach((el) => {
      const fid = el.dataset.frag;
      const f = list.find((x) => x.id === fid);
      el.querySelectorAll('[data-act]').forEach((b) => {
        b.onclick = async () => {
          const act = b.dataset.act;
          try {
            if (act === 'edit') return openFragmentDialog(src, f, () => renderSource(id));
            const body = act === 'verify' ? { exactTextChecked: true } : {};
            await api(`/api/methodic/fragments/${fid}/${act}`, { method: 'POST', body });
            toast({ verify: 'Отмечено: текст сверен', approve: 'Утверждено', reject: 'Отклонено', archive: 'В архиве' }[act]);
            renderSource(id);
          } catch (e) { toast(e.message); }
        };
      });
    });
  }

  function openFragmentDialog(src, frag, done) {
    const subj = src.subject === 'both' ? (frag?.subject || 'russian') : src.subject;
    const html = `
      <div class="field"><label>Заголовок (необязательно)</label><input class="input" id="f-title" value="${esc(frag?.title || '')}" /></div>
      <div class="form-row">
        <div class="field"><label>Вид</label><select class="select" id="f-kind">${opts(KINDS, frag?.kind || 'rule')}</select></div>
        <div class="field"><label>Для чего на уроке</label><select class="select" id="f-role">${opts(ROLES, frag?.role || 'explain')}</select></div>
      </div>
      <div class="field"><label>Точный текст — без пересказа</label><textarea class="textarea" id="f-content" rows="6">${esc(frag?.content || '')}</textarea>
        <p class="small" style="margin:6px 0 0">Если вы измените текст, отметка «сверено» и утверждение сбросятся.</p></div>
      <div class="form-row">
        <div class="field"><label>Тема</label><input class="input" id="f-topic" value="${esc(frag?.topic || '')}" /></div>
        <div class="field"><label>Параграф / номер упражнения</label><input class="input" id="f-ref" value="${esc(frag?.paragraphRef || frag?.exerciseRef || '')}" /></div>
      </div>
      <div class="form-row">
        <div class="field"><label>Страница с</label><input class="input" type="number" min="1" id="f-p1" value="${esc(frag?.pageStart ?? '')}" /></div>
        <div class="field"><label>по</label><input class="input" type="number" min="1" id="f-p2" value="${esc(frag?.pageEnd ?? '')}" /></div>
      </div>
      <div class="modal-actions"><button class="btn" id="f-cancel">Отмена</button><button class="btn primary" id="f-save">Сохранить</button></div>`;
    modal(frag ? 'Фрагмент' : 'Новый фрагмент', html, (dialog, close) => {
      dialog.querySelector('#f-cancel').onclick = close;
      dialog.querySelector('#f-save').onclick = async () => {
        const g = (id) => dialog.querySelector(id).value.trim();
        const body = {
          title: g('#f-title'), kind: g('#f-kind'), role: g('#f-role'), content: dialog.querySelector('#f-content').value,
          topic: g('#f-topic'), subject: subj, gradeMin: src.gradeMin, gradeMax: src.gradeMax,
          paragraphRef: g('#f-ref'),
          pageStart: g('#f-p1') ? Number(g('#f-p1')) : null, pageEnd: g('#f-p2') ? Number(g('#f-p2')) : null,
        };
        try {
          if (frag) await api(`/api/methodic/fragments/${frag.id}`, { method: 'PATCH', body });
          else await api(`/api/methodic/sources/${src.id}/fragments`, { method: 'POST', body });
          close(); toast('Сохранено'); done?.();
        } catch (e) { toast(e.message); }
      };
    });
  }

  async function renderPackages(el) {
    let list = [];
    try { list = await api('/api/methodic/packages'); } catch { list = []; }
    if (!list.length) { el.remove(); return; }
    el.innerHTML = `<h3 style="margin:0 0 6px">Готовые материалы SLOVO</h3>
      <p class="small" style="margin:0 0 10px">Авторские черновики методики. После загрузки они лежат во вкладке «Источники» со статусом «не проверено»: ИИ их не использует, пока вы не проверите и не утвердите каждый фрагмент.</p>
      <div class="list">${list.map((p) => `<div class="row"><div class="row-main"><div class="row-title">${esc(p.title)}</div><div class="row-sub">${p.fragments} фрагментов${p.gradeMin ? ` · ${p.gradeMin === p.gradeMax ? p.gradeMin : `${p.gradeMin}–${p.gradeMax}`} класс` : ''}</div></div>${p.already ? '<span class="badge">уже загружено</span>' : `<button class="btn" data-pk="${esc(p.name)}">Загрузить</button>`}</div>`).join('')}</div>`;
    el.querySelectorAll('[data-pk]').forEach((b) => { b.onclick = async () => {
      b.disabled = true;
      try { const r = await api(`/api/methodic/packages/${encodeURIComponent(b.dataset.pk)}/import`, { method: 'POST', body: {} }); toast(`Загружено фрагментов: ${r.importedCount}`); renderMethodic(); }
      catch (e) { toast(e.message); b.disabled = false; }
    }; });
  }

  function openImportDialog() {
    const html = `
      <p class="small">Вставьте пакет в формате JSON (источник и список фрагментов). Все фрагменты попадут как «не сверены» и «ждут утверждения»: утвердить их можете только вы.</p>
      <div class="field"><textarea class="textarea" id="i-json" rows="10" placeholder='{"schemaVersion":1,"source":{…},"fragments":[…]}'></textarea></div>
      <div id="i-out" class="small"></div>
      <div class="modal-actions"><button class="btn" id="i-cancel">Закрыть</button><button class="btn" id="i-prev">Проверить</button><button class="btn primary" id="i-go">Загрузить</button></div>`;
    modal('Загрузка пакета', html, (dialog, close) => {
      const out = dialog.querySelector('#i-out');
      const parse = () => { try { return JSON.parse(dialog.querySelector('#i-json').value); } catch { out.textContent = 'Это не JSON — проверьте скобки и кавычки.'; return null; } };
      dialog.querySelector('#i-cancel').onclick = close;
      dialog.querySelector('#i-prev').onclick = async () => {
        const body = parse(); if (!body) return;
        try { const r = await api('/api/methodic/import/preview', { method: 'POST', body }); out.textContent = JSON.stringify(r.summary ?? r, null, 1); } catch (e) { out.textContent = e.message; }
      };
      dialog.querySelector('#i-go').onclick = async () => {
        const body = parse(); if (!body) return;
        try { await api('/api/methodic/import', { method: 'POST', body }); close(); toast('Пакет загружен'); renderMethodic(); } catch (e) { out.textContent = e.message; }
      };
    });
  }

  return { renderMethodic };
}
