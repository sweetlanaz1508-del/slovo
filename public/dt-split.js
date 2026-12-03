// Дата и время по-русски: вместо американского «12/03/2026, 07:04 AM» — два поля «ДД.ММ.ГГГГ» и «ЧЧ:ММ» и кнопки «Сегодня / Завтра».
// Исходное поле datetime-local остаётся скрытым и хранит значение, поэтому остальной код платформы не меняется.
const p2 = (n) => String(n).padStart(2, '0');
const toIso = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
function maskDate(v) { const d = v.replace(/\D/g, '').slice(0, 8); return d.length > 4 ? `${d.slice(0, 2)}.${d.slice(2, 4)}.${d.slice(4)}` : d.length > 2 ? `${d.slice(0, 2)}.${d.slice(2)}` : d; }
function maskTime(v) { const d = v.replace(/\D/g, '').slice(0, 4); return d.length > 2 ? `${d.slice(0, 2)}:${d.slice(2)}` : d; }
function enhance(orig) {
  if (orig.dataset.split) return; orig.dataset.split = '1';
  const wrap = document.createElement('div'); wrap.className = 'dt-split';
  wrap.innerHTML = '<input class="input dt-d" inputmode="numeric" placeholder="ДД.ММ.ГГГГ" maxlength="10" aria-label="Дата"><input class="input dt-t" inputmode="numeric" placeholder="ЧЧ:ММ" maxlength="5" aria-label="Время"><span class="dt-q"><button type="button" class="btn sm ghost" data-q="0">Сегодня</button><button type="button" class="btn sm ghost" data-q="1">Завтра</button></span>';
  orig.style.display = 'none'; orig.after(wrap);
  const di = wrap.querySelector('.dt-d'); const ti = wrap.querySelector('.dt-t');
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(orig.value || '');
  if (m) { di.value = `${m[3]}.${m[2]}.${m[1]}`; ti.value = `${m[4]}:${m[5]}`; }
  const sync = () => {
    const dm = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(di.value); const tm = /^(\d{2}):(\d{2})$/.exec(ti.value || '00:00');
    let ok = !!(dm && tm);
    if (ok) { const d = new Date(+dm[3], +dm[2] - 1, +dm[1]); ok = d.getDate() === +dm[1] && d.getMonth() === +dm[2] - 1 && +tm[1] < 24 && +tm[2] < 60; }
    orig.value = ok ? `${dm[3]}-${dm[2]}-${dm[1]}T${tm[1]}:${tm[2]}` : '';
    di.setAttribute('aria-invalid', String(!!di.value && !ok && !!dm === false)); wrap.classList.toggle('bad', !!(di.value || ti.value) && !ok && di.value.length === 10 && ti.value.length >= 4);
    orig.dispatchEvent(new Event('change', { bubbles: true }));
  };
  di.addEventListener('input', () => { di.value = maskDate(di.value); sync(); });
  ti.addEventListener('input', () => { ti.value = maskTime(ti.value); sync(); });
  wrap.querySelectorAll('[data-q]').forEach((b) => b.addEventListener('click', () => {
    const d = new Date(); d.setDate(d.getDate() + Number(b.dataset.q)); const s = toIso(d);
    di.value = `${s.slice(8)}.${s.slice(5, 7)}.${s.slice(0, 4)}`; if (!ti.value) ti.value = '17:00'; sync();
  }));
}
const scan = (root = document) => root.querySelectorAll('input[type="datetime-local"]').forEach(enhance);
new MutationObserver(() => scan()).observe(document.documentElement, { childList: true, subtree: true });
scan();
