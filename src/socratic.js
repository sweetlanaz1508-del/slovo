// Запрограммированный разбор ошибки без нейросети: по ответу ребёнка и ключу определяем вид ошибки
// и задаём вопрос, который заставляет думать. Ответ и правило здесь не раскрываются никогда.
const norm = (s) => String(s ?? '').toLowerCase().replace(/ё/g, 'е').trim();
const letters = (s) => norm(s).replace(/[^a-zа-я0-9]/g, '');
const words = (s) => norm(s).split(/[^a-zа-я0-9-]+/).filter(Boolean);

function editDistance(a, b) {
  const m = a.length; const n = b.length; const d = Array.from({ length: m + 1 }, (_, i) => [i]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}

/** Вид ошибки: empty | form (регистр, знаки, ё) | spacing (слитно/раздельно) | letter (одна буква) | count (не хватает или лишние слова) | other. */
export function diagnose(key, answer) {
  const k = String(key ?? ''); const a = String(answer ?? '');
  if (!a.trim()) return 'empty';
  if (letters(k) === letters(a)) return letters(k) === letters(a) && (words(k).length !== words(a).length || words(k).join('') !== words(a).join('')) ? 'spacing' : 'form';
  if (words(k).length !== words(a).length) return 'count';
  if (letters(k).length >= 3 && editDistance(letters(k), letters(a)) === 1) return 'letter';
  return 'other';
}

// Вопросы по ступеням: 0 «что замечаешь», 1 «на что опираешься», 2 «как проверить». Ни один не содержит ответа.
const Q = {
  empty: ['Что в задании ты видишь в первую очередь?', 'С чего ты начнёшь, если разобьёшь задание на части?'],
  form: ['Перечитай свой ответ. Всё ли оформлено так, как просит задание: заглавные, знаки, точки?', 'Какие знаки или буквы в твоём ответе ты проверил(а) последними, а какие пропустил(а)?'],
  spacing: ['Посмотри, как ты записал(а) слова: слитно или раздельно. На что ты опираешься, выбирая?', 'Какой вопрос можно задать к этому слову, чтобы понять, одно оно или два?'],
  letter: ['Ты почти справился(лась). Найди в своём ответе слово, в котором ты сомневался(лась). Какая в нём часть слова вызывает вопрос?', 'Как проверить эту букву? Подумай, какое слово или форма могут помочь, и попробуй проверить.'],
  count: ['Сравни число слов в задании и в твоём ответе. Что ты замечаешь?', 'Все ли слова из задания ты учёл(а)? Ничего ли не потерял(а) и не добавил(а) лишнего?'],
  other: ['Что ты замечаешь в задании? О чём оно, что тут надо определить?', 'На какое правило ты опираешься, давая этот ответ? Что в слове или предложении тебя убедило?'],
};

export function questionFor(kind, level = 0, topic = '') {
  const list = Q[kind] || Q.other;
  const q = list[Math.max(0, Math.min(list.length - 1, Number(level) || 0))];
  // вторая ступень привязана к теме урока: напоминает, где искать опору, но правило не называет
  return level >= 1 && topic ? `Мы сейчас в теме «${topic}». ${q}` : q;
}
export const ERROR_KINDS = Object.keys(Q);
