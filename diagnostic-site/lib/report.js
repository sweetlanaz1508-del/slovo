import { areaStatus, STATUS } from './score.js';

const LIMITS = [
  'Это не стандартизированный и не психометрически валидированный тест. Результат описывает, что ребёнок сделал в этой процедуре и в указанных условиях.',
  'Сравнения с нормой для российских школьников нет; прогноз отметок и успешности в 5 классе по этим данным не делается.',
  'Проценты и баллы — описание выполненных заданий, а не «уровень знаний ребёнка».',
  'Одно прохождение и единичные ошибки не доказывают устойчивых особенностей. Темы, которые ещё не изучались, не считаются пробелами.',
  'Отчёт не содержит выводов о внимании, памяти, тревожности и других психологических особенностях. При вопросах о них нужна консультация профильного специалиста.',
];

export function answerText(item, ans) {
  if (!ans) return '— нет ответа';
  if (ans.skip) return 'ребёнок отметил: тема не изучалась / пропущено';
  const v = ans.v;
  if (item.format === 'choice') return (item.options.find(o => o.id === v) || {}).text || String(v);
  if (item.format === 'multi') return (v || []).map(id => (item.options.find(o => o.id === id) || {}).text || id).join('; ');
  if (Array.isArray(v)) return v.join(', ');
  if (v && typeof v === 'object') return Object.entries(v).map(([k, x]) => `${k}: ${x}`).join('; ');
  return String(v ?? '');
}
export function expectedText(item) {
  if (!item.autoCheck) return null;
  const k = item.key;
  if (item.format === 'choice') return (item.options.find(o => o.id === k) || {}).text;
  if (item.format === 'multi') return k.map(id => (item.options.find(o => o.id === id) || {}).text).join('; ');
  if (Array.isArray(k)) return k.join(', ');
  if (k && typeof k === 'object') return Object.entries(k).map(([a, b]) => `${a}: ${b}`).join('; ');
  return String(k);
}

export function buildReport(bank, order, answers, reviews) {
  const rev = Object.fromEntries(reviews.map(r => [r.item_id, r]));
  const ans = Object.fromEntries(answers.map(a => [a.item_id, JSON.parse(a.answer_json)]));
  const areas = bank.spec.map(sp => {
    const items = bank.items.filter(i => i.area === sp.area);
    const rows = items.map(i => {
      const r = rev[i.id];
      return { item: i, score: r ? r.score : 0, max: r ? r.max : 1, help: r ? r.help_code : '?', r };
    });
    const status = areaStatus(rows.map(x => ({ score: x.score, max: x.max, help: x.help })));
    return {
      area: sp.area, name: sp.name, status,
      evidence: rows.map(x => ({
        id: x.item.id, skill: x.item.skillName, instruction: x.item.instruction, stem: x.item.stem,
        child: answerText(x.item, ans[x.item.id]), expected: expectedText(x.item),
        score: x.score, max: x.max, help: x.help,
        errorType: x.r?.error_type || '', comment: x.r?.comment || '',
      })),
    };
  });
  return {
    code: bank.code, version: bank.version, status: bank.status, label: order.label,
    reviewedAt: order.reviewed_at, conditions: order.conditions || '', adultNote: order.adult_note || '',
    summary: order.expert_summary || '', recommendations: order.recommendations || '',
    areas,
    strengths: areas.filter(a => a.status === STATUS.indep || a.status === STATUS.support).map(a => a.name),
    attention: areas.filter(a => [STATUS.unstable, STATUS.notShown].includes(a.status)).map(a => a.name),
    notChecked: areas.filter(a => [STATUS.notChecked, STATUS.noData].includes(a.status)).map(a => `${a.name} — ${a.status}`),
    limits: LIMITS, disclaimer: bank.disclaimer,
  };
}
