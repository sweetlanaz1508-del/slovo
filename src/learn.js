// Самообучение учителя: выбирает только форму показа уже проверенного правила; содержание и проверка ответов не меняются.
import { getDb } from './db.js';
import { badRequest } from './util.js';
import { ERROR_KINDS } from './socratic.js';
import { STYLES, chooseStyle, contextKey } from './policy.js';

const statsFor = (ctx) => {
  const rows = getDb().prepare('SELECT style, trials, wins FROM style_stats WHERE context = ?').all(ctx);
  const o = {}; rows.forEach((r) => { o[r.style] = { trials: r.trials, wins: r.wins }; });
  return { [ctx]: o };
};

export function pickStyle(studentId, errorKind) {
  const g = getDb().prepare('SELECT grade FROM students WHERE id = ?').get(studentId);
  if (!g) throw badRequest('Ученик не найден');
  const context = contextKey(g.grade, ERROR_KINDS.includes(errorKind) ? errorKind : 'unclassified');
  return { context, style: chooseStyle(statsFor(context), context, STYLES) };
}

export function recordStyleOutcome(context, style, success) {
  if (!STYLES.includes(style) || !/^[0-9-]+:[a-z_]+$/.test(String(context))) throw badRequest('Неверные данные');
  getDb().prepare('INSERT INTO style_stats (context, style, trials, wins) VALUES (?, ?, 1, ?) ON CONFLICT(context, style) DO UPDATE SET trials = trials + 1, wins = wins + excluded.wins')
    .run(context, style, success ? 1 : 0);
  return { ok: true };
}
