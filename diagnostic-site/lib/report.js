import { areaStatus, STATUS } from './score.js';

const LIMITS = [
  'Диагностика разработана по международным стандартам проектирования тестов, но не является стандартизированным или психометрически валидированным тестом.',
  'Результат описывает, что ребёнок выполнил в этой процедуре и в указанных условиях. Сравнения с нормой для российских школьников нет, прогноз отметок и успешности в 5 классе по этим данным не делается.',
  'Баллы и доли — описание выполненных заданий, а не «уровень знаний ребёнка».',
  'Одно прохождение и единичные ошибки не доказывают устойчивых особенностей. Темы, которые ребёнок отметил как «ещё не проходили», не считаются пробелами.',
  'Отчёт не содержит выводов о внимании, памяти, тревожности и других психологических особенностях. При таких вопросах нужна консультация профильного специалиста.',
];

export function answerText(item, ans) {
  if (!ans) return '— нет ответа';
  if (ans.skip) return 'ребёнок отметил: тема не изучалась / пропущено';
  const v = ans.v;
  if (item.format === 'choice') return (item.options.find(o => o.id === v) || {}).text || String(v);
  if (item.format === 'multi') return (v || []).map(id => (item.options.find(o => o.id === id) || {}).text || id).join('; ');
  if (Array.isArray(v)) return v.join(', ');
  if (v && typeof v === 'object' && ('ink' in v || 'audio' in v || 'text' in v)) return [v.text, v.audio ? '[голосовая запись]' : '', v.ink ? '[запись от руки]' : ''].filter(Boolean).join(' ');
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
const list = a => a.join('; ');

export function buildReport(bank, recs, registry, order, answers, reviews) {
  const rev = Object.fromEntries(reviews.map(r => [r.item_id, r]));
  const ans = Object.fromEntries(answers.map(a => [a.item_id, JSON.parse(a.answer_json)]));
  const adm = order.goal === 'admission';
  const base = bank.items.filter(i => i.tier === 'base' && (i.module !== 'admission' || adm)), ext = bank.items.filter(i => i.tier === 'extended');
  const rowOf = i => { const r = rev[i.id]; return { item: i, score: r ? r.score : 0, max: r ? r.max : 1, help: r ? r.help_code : '?', r }; };

  const areas = bank.spec.map(sp => {
    const rows = base.filter(i => i.area === sp.area).map(rowOf);
    const status = areaStatus(rows.map(x => ({ score: x.score, max: x.max, help: x.help })));
    const scored = rows.filter(x => x.help !== '?');
    const max = scored.reduce((s, x) => s + x.max, 0), got = scored.reduce((s, x) => s + (x.help === 'Н' ? 0 : x.score), 0);
    const todo = rows.filter(x => x.help !== '?' && x.score < x.max);
    return {
      area: sp.area, name: sp.name, status, about: recs.areas[sp.area], frac: max ? got / max : null,
      gaps: todo.map(x => ({ id: x.item.id, skill: recs.items[x.item.id]?.gap || x.item.skillName, advice: recs.items[x.item.id]?.do || '' })),
      evidence: rows.map(x => ({
        id: x.item.id, skill: x.item.skillName, instruction: x.item.instruction, stem: x.item.stem,
        child: answerText(x.item, ans[x.item.id]), expected: expectedText(x.item),
        score: x.score, max: x.max, help: x.help,
        errorType: x.r?.error_type || '', comment: x.r?.comment || '',
      })),
    };
  });

  const extended = ext.map(i => {
    const a = ans[i.id], r = rev[i.id], reviewed = r && r.source === 'expert';
    return { id: i.id, skill: i.skillName, instruction: i.instruction, answered: !!a && !a.skip,
      child: a && !a.skip ? answerText(i, a) : '', state: !a || a.skip ? 'not-done' : reviewed ? 'reviewed' : 'waiting',
      score: reviewed ? r.score : null, max: reviewed ? r.max : null, comment: r?.comment || '' };
  });
  const anyAnswered = extended.some(e => e.answered);

  const strengths = areas.filter(a => a.status === STATUS.indep || a.status === STATUS.support).map(a => a.name);
  const attention = areas.filter(a => [STATUS.unstable, STATUS.notShown].includes(a.status)).sort((a, b) => (a.frac ?? 1) - (b.frac ?? 1));
  const notChecked = areas.filter(a => [STATUS.notChecked, STATUS.noData].includes(a.status)).map(a => `${a.name} — ${a.status}`);

  // автоматическое заключение, нейтральные формулировки; владелец может заменить своим текстом
  const auto = [];
  auto.push('В этой процедуре ребёнок выполнил автоматически проверяемые задания по шести областям русского языка начальной школы.');
  if (strengths.length) auto.push(`Самостоятельно и устойчиво получилось: ${list(strengths.map(s => s.toLowerCase()))}.`);
  if (attention.length) auto.push(`Стоит закрепить в первую очередь: ${list(attention.slice(0, 3).map(a => a.name.toLowerCase()))}.`);
  else if (!strengths.length) auto.push('Оценить сильные стороны и затруднения по этим данным пока нельзя.');
  if (notChecked.length) auto.push('По части областей данных недостаточно или темы не изучались; это не считается пробелом.');

  const plan = attention.slice(0, 3).map((a, i) => ({
    n: i + 1, area: a.name,
    text: a.gaps.length ? `${a.gaps.length} ${a.gaps.length === 1 ? 'навык' : 'навыка'} требует внимания: ${list(a.gaps.map(g => g.skill))}.` : 'Закрепить область в целом.',
  }));

  const sel = JSON.parse(order.schools || '[]');
  const readiness = !adm ? null : sel.map(id => {
    const sc = registry.schools.find(x => x.id === id); if (!sc) return null;
    const reqs = sc.requirements.map(q => {
      const rows = q.items.map(id2 => bank.items.find(i => i.id === id2)).filter(Boolean).map(rowOf);
      const scored = rows.filter(x => x.help !== '?');
      const max = scored.reduce((s, x) => s + x.max, 0), got = scored.reduce((s, x) => s + x.score, 0);
      const f = max ? got / max : null;
      const state = f === null ? 'not-checked' : f >= 0.8 ? 'ok' : f >= 0.5 ? 'unstable' : 'gap';
      const todo = rows.filter(x => x.help !== '?' && x.score < x.max);
      return { text: q.text, state, items: scored.length, of: rows.length, advice: todo.map(x => ({ skill: recs.items[x.item.id]?.gap || x.item.skillName, do: recs.items[x.item.id]?.do || '' })) };
    });
    const known = reqs.filter(q => q.state !== 'not-checked');
    return { id: sc.id, name: sc.name, entry: sc.entry, level: sc.level, checkedAt: sc.checkedAt, source: sc.source, format: sc.format, scoring: sc.scoring,
      notTested: sc.notTested, requirements: reqs,
      counts: { ok: reqs.filter(q => q.state === 'ok').length, unstable: reqs.filter(q => q.state === 'unstable').length, gap: reqs.filter(q => q.state === 'gap').length, notChecked: reqs.filter(q => q.state === 'not-checked').length, total: reqs.length },
      hasRequirements: sc.requirements.length > 0, checkedReqs: known.length };
  }).filter(Boolean);

  return {
    goal: order.goal, readiness, code: bank.code, version: bank.version, status: bank.status, label: order.label,
    reviewedAt: order.reviewed_at || order.submitted_at, conditions: order.conditions || '', adultNote: order.adult_note || '',
    summary: order.expert_summary || auto.join(' '), summaryByExpert: !!order.expert_summary,
    recommendations: order.recommendations || '',
    areas, strengths, attention: attention.map(a => a.name), notChecked, plan, extended, anyAnswered,
    limits: LIMITS, disclaimer: bank.disclaimer,
  };
}
