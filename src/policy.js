// Педагогический мозг: решения без нейросети. Чистые функции, состояние (счётчики) передаётся снаружи.
// Самообучение: выбор из одобренных стилей объяснения по данным (UCB1). Содержание и проверка ответов не меняются.
export const STYLES = ['rule', 'example', 'contrast', 'steps'];
export const MIN_TRIALS_BEFORE_EXPLOIT = 5;

export const ageBandOf = (grade) => { const g = Number(grade) || 5; return g <= 2 ? '1-2' : g <= 4 ? '3-4' : g <= 6 ? '5-6' : g <= 8 ? '7-8' : '9-11'; };
export const contextKey = (grade, errorKind) => `${ageBandOf(grade)}:${errorKind || 'unclassified'}`;

/** stats: { [key]: { [style]: { trials, wins } } } → выбранный стиль для контекста. */
export function chooseStyle(stats, key, allowed = STYLES) {
  const row = (stats && stats[key]) || {};
  const styles = allowed.filter((s) => STYLES.includes(s));
  if (!styles.length) return STYLES[0];
  // сначала каждый стиль пробуем минимум несколько раз: по кругу, меньше всего пробованный
  const trials = (s) => (row[s] ? row[s].trials : 0);
  const least = styles.reduce((a, b) => (trials(b) < trials(a) ? b : a));
  if (trials(least) < MIN_TRIALS_BEFORE_EXPLOIT) return least;
  const total = styles.reduce((n, s) => n + trials(s), 0);
  let best = styles[0]; let bestScore = -Infinity;
  for (const s of styles) {
    const r = row[s] || { trials: 0, wins: 0 };
    const score = r.wins / r.trials + Math.sqrt((2 * Math.log(total)) / r.trials);
    if (score > bestScore) { bestScore = score; best = s; }
  }
  return best;
}

/** Результат: после объяснения ребёнок на повторном задании ответил верно (success) или нет. Возвращает новые счётчики. */
export function recordOutcome(stats, key, style, success) {
  const next = JSON.parse(JSON.stringify(stats || {}));
  if (!STYLES.includes(style)) return next;
  next[key] ||= {}; next[key][style] ||= { trials: 0, wins: 0 };
  next[key][style].trials += 1; if (success) next[key][style].wins += 1;
  return next;
}

/** Подсказок нет. Лестница вопросов: 0 «что ты замечаешь?», 1 «на что опираешься, что общего?», 2 «как проверить?».
 *  Верный ответ и правило раскрываются только после ответа ребёнка. */
export const questionLevel = (failedAttempts) => Math.max(0, Math.min(2, Number(failedAttempts) || 0));
export const MAY_REVEAL_BEFORE_ANSWER = false;

/** Сигнал усталости: последние ответы заметно хуже предыдущих или стали намного медленнее. recent — от новых к старым: {correct, seconds}. */
export function fatigueSignal(recent) {
  const r = (recent || []).slice(0, 10);
  if (r.length < 8) return false;
  const last = r.slice(0, 4); const before = r.slice(4, 8);
  const acc = (a) => a.filter((x) => x.correct).length / a.length;
  const sec = (a) => a.reduce((n, x) => n + (Number(x.seconds) || 0), 0) / a.length;
  const worse = acc(before) >= 0.7 && acc(last) <= 0.25;
  const slower = sec(before) > 0 && sec(last) > sec(before) * 1.8 && acc(last) < acc(before);
  return worse || slower;
}
