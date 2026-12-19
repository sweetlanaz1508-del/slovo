// Русский язык внутри программы: основа слова (алгоритм Snowball для русского), допуск опечаток, близкие по смыслу понятия.
// Нужен учителю, чтобы понимать слова ребёнка без нейросети.
const V = 'аеиоуыэюя';
const ends = (s) => s.split(' ').sort((a, b) => b.length - a.length);
const PG1 = ends('в вши вшись'); const PG2 = ends('ив ивши ившись ыв ывши ывшись');
const ADJ = ends('ее ие ые ое ими ыми ей ий ый ой ем им ым ом его ого ему ому их ых ую юю ая яя ою ею');
const PART1 = ends('ем нн вш ющ щ'); const PART2 = ends('ивш ывш ующ');
const REFL = ends('ся сь');
const VERB1 = ends('ла на ете йте ли й л ем н ло но ет ют ны ть ешь нно');
const VERB2 = ends('ила ыла ена ейте уйте ите или ыли ей уй ил ыл им ым ен ило ыло ено ят ует уют ит ыт ены ить ыть ишь ую ю');
const NOUN = ends('а ев ов ие ье е иями ями ами еи ии и ией ей ой ий й иям ям ием ем ам ом о у ах иях ях ы ь ию ью ю ия ья я');

function regions(w) {
  let rv = w.length; for (let i = 0; i < w.length; i++) if (V.includes(w[i])) { rv = i + 1; break; }
  const r1 = (from) => { for (let i = from + 1; i < w.length; i++) if (!V.includes(w[i]) && V.includes(w[i - 1])) return i + 1; return w.length; };
  const a = r1(0); const b = a >= w.length ? w.length : r1(a);
  return { rv, r2: b };
}
const cut = (w, list, from, needA) => {
  for (const e of list) if (w.endsWith(e) && w.length - e.length >= from) { const pre = w[w.length - e.length - 1]; if (needA && !(pre === 'а' || pre === 'я')) continue; return w.slice(0, w.length - e.length); }
  return null;
};
/** Основа слова: приближение, приближения, приближением → одна основа. */
export function stem(word) {
  let w = String(word || '').toLowerCase().replace(/ё/g, 'е');
  if (w.length < 3 || /[^а-я]/.test(w)) return w;
  const { rv, r2 } = regions(w);
  let r;
  if ((r = cut(w, PG1, rv, true)) !== null || (r = cut(w, PG2, rv, false)) !== null) w = r;
  else {
    w = cut(w, REFL, rv, false) ?? w;
    const adj = cut(w, ADJ, rv, false);
    if (adj !== null) { w = adj; w = cut(w, PART1, rv, true) ?? cut(w, PART2, rv, false) ?? w; }
    else w = cut(w, VERB1, rv, true) ?? cut(w, VERB2, rv, false) ?? cut(w, NOUN, rv, false) ?? w;
  }
  if (w.endsWith('и') && w.length - 1 >= rv) w = w.slice(0, -1);
  const d = cut(w, ['ость', 'ост'], r2, false); if (d !== null) w = d;
  if (w.endsWith('ейше') && w.length - 4 >= rv) w = w.slice(0, -4); else if (w.endsWith('ейш') && w.length - 3 >= rv) w = w.slice(0, -3);
  if (w.endsWith('нн')) w = w.slice(0, -1); else if (w.endsWith('ь')) w = w.slice(0, -1);
  return w;
}

export function distance(a, b) {
  const m = a.length; const n = b.length; const d = Array.from({ length: m + 1 }, (_, i) => [i]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}
/** Совпадают ли основы с допуском одной опечатки (для основ от 5 букв). */
export const sameStem = (a, b) => a === b || (Math.min(a.length, b.length) >= 5 && distance(a, b) <= 1);

// Близкие по смыслу понятия школьной грамматики: ребёнок говорит по-своему, правило написано по-учебному.
const CLUSTERS = [
  'проверочн однокоренн родственн проверит проверк проверя',
  'ударен ударн ударени ударяет',
  'окончан конец конц',
  'слитн вместе целиком',
  'раздельн отдельн порознь',
  'значен смысл означа обознача',
  'приближен близк подход приход',
  'неполнот неполн частичн неконц',
  'гласн',
  'согласн',
  'корен основ',
  'приставк',
  'суффикс',
  'запят знак пунктуац',
  'существительн предмет',
  'прилагательн признак',
  'глагол действи',
  'падеж вопрос',
  'склонени',
  'спряжени',
  'сомнен проверить',
];
const clusterOf = new Map();
CLUSTERS.forEach((c, i) => c.split(' ').forEach((s) => clusterOf.set(stem(s), i)));
/** Понятие слова: номер кластера, если слово входит в школьное понятие, иначе его основа. */
export function concept(word) {
  const s = stem(word); const c = clusterOf.get(s);
  if (c !== undefined) return `#${c}`;
  for (const [k, v] of clusterOf) if (k.length >= 5 && s.startsWith(k)) return `#${v}`;
  return s;
}
