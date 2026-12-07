// Автопроверка ответов и правила статусов навыков. Чистые функции — их легко тестировать.
export const norm = s => String(s ?? '').toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
export const normSentence = s => norm(s).replace(/[«»"!?]/g, '').replace(/\.+$/, '').replace(/\s*,\s*/g, ', ').trim();

export function partsOf(item) {
  if (item.format === 'fill') {
    const s = item.stem || '';
    return (s.includes(' / ') ? s.split(' / ') : s.split(',')).map(x => x.trim()).filter(Boolean);
  }
  if (item.format === 'short' && item.key && typeof item.key === 'object' && !Array.isArray(item.key)) return Object.keys(item.key);
  return [];
}
export function statementsOf(item) {
  return (item.stem || '').split(/\s+(?=\d\.\s)/).map(x => x.trim()).filter(Boolean);
}
// тип поля ввода для ребёнка
export function inputKind(item) {
  if (!item.autoCheck) return 'textarea';
  if (item.format === 'choice') return 'choice';
  if (item.format === 'multi') return 'multi';
  if (item.format === 'order') return 'order';
  if (item.format === 'fill') return 'fill';
  if (item.format === 'short') return item.key && typeof item.key === 'object' ? 'fields' : 'line';
  return 'textarea';
}
export function maxOf(item) {
  if (!item.autoCheck) return (item.rubric || []).reduce((s, c) => s + Math.max(...Object.keys(c.levels).map(Number)), 0);
  const k = item.key;
  if (item.format === 'choice') return 1;
  if (Array.isArray(k)) return k.length;
  if (k && typeof k === 'object') return Object.keys(k).length;
  return 1;
}
// Возвращает {score,max} либо null, если задание проверяет эксперт или ответа нет
export function autoScore(item, ans) {
  if (!item.autoCheck) return null;
  const max = maxOf(item);
  if (!ans || ans.skip) return { score: 0, max, skipped: !!(ans && ans.skip) };
  const v = ans.v, k = item.key;
  let score = 0;
  switch (inputKind(item)) {
    case 'choice': score = norm(v) === norm(k) ? 1 : 0; break;
    case 'multi': {
      const sel = new Set((v || []).map(norm)), key = new Set(k.map(norm));
      let right = 0, wrong = 0; sel.forEach(x => key.has(x) ? right++ : wrong++);
      score = Math.max(0, right - wrong); break;
    }
    case 'order': score = k.reduce((s, x, i) => s + (norm((v || [])[i]) === norm(x) ? 1 : 0), 0); break;
    case 'fill': score = k.reduce((s, x, i) => s + (norm((v || [])[i]) === norm(x) ? 1 : 0), 0); break;
    case 'fields': score = Object.keys(k).reduce((s, f) => s + (norm((v || {})[f]) === norm(k[f]) ? 1 : 0), 0); break;
    case 'line': score = normSentence(v) === normSentence(k) ? 1 : 0; break;
  }
  return { score, max };
}
export function rubricScore(item, levels) {
  // levels: массив выбранных баллов по критериям (в порядке рубрики)
  const rb = item.rubric || [];
  const score = rb.reduce((s, _, i) => s + (Number(levels?.[i]) || 0), 0);
  return { score, max: maxOf(item) };
}

export const STATUS = {
  indep: 'демонстрирует самостоятельно',
  support: 'демонстрирует с незначительной поддержкой',
  unstable: 'пока нестабильно',
  notShown: 'не продемонстрировано в этой процедуре',
  noData: 'недостаточно данных',
  notChecked: 'не проверено / не изучалось',
};
// Рабочие критерии (проект, требуют утверждения экспертом до пилота):
//  • проверенные задания — те, у которых код помощи не «?»;
//  • нет проверенных → «не проверено»; меньше 3 → «недостаточно данных»;
//  • доля баллов ≥ 0,8 и не больше одного неверного задания → «самостоятельно»; с кодом П → «с поддержкой»;
//  • ≥ 0,8, но неверных заданий два и более → «нестабильно» (чтобы высокий общий балл не скрывал пробелы);
//  • 0,5–0,79 → «нестабильно»; < 0,5 → «не продемонстрировано».
export function areaStatus(rows) {
  const scored = rows.filter(r => r.help !== '?');
  if (!scored.length) return STATUS.notChecked;
  if (scored.length < 3) return STATUS.noData;
  const max = scored.reduce((s, r) => s + r.max, 0);
  const got = scored.reduce((s, r) => s + (r.help === 'Н' ? 0 : r.score), 0);
  const f = max ? got / max : 0;
  const wrong = scored.filter(r => r.help === 'Н' || r.score < r.max).length;
  if (f >= 0.8 && wrong <= 1) return scored.some(r => r.help === 'П') ? STATUS.support : STATUS.indep;
  if (f >= 0.8) return STATUS.unstable;
  if (f >= 0.5) return STATUS.unstable;
  return STATUS.notShown;
}
