// Оценка объяснения правила своими словами. Без нейросети: сравниваем понятия ребёнка с понятиями правила из базы.
// Ответ не раскрывает недостающие понятия: он называет только то, что ребёнок сказал сам, и задаёт вопрос.
const norm = (s) => String(s ?? '').toLowerCase().replace(/ё/g, 'е');
const STOP = new Set(['который', 'которые', 'которая', 'которых', 'бывает', 'бывают', 'слово', 'слова', 'словах', 'пишется', 'пишут', 'писать', 'правило', 'правила', 'также', 'когда', 'после', 'перед', 'этого', 'этот', 'эти', 'если', 'тогда', 'можно', 'нужно', 'надо', 'только', 'более', 'всегда', 'иногда', 'например', 'такой', 'такие', 'между', 'через', 'очень', 'буква', 'буквы', 'букву', 'букв']);
export const stem = (w) => (w.length >= 6 ? w.slice(0, 5) : w.length === 5 ? w.slice(0, 4) : w);
const toks = (s) => norm(s).split(/[^а-я0-9-]+/).filter((w) => w.length >= 4 && !STOP.has(w));

export function assessExplanation(text, rules = [], topic = '') {
  const t = String(text ?? '').trim().slice(0, 600);
  const all = norm(t).split(/[^а-я0-9-]+/).filter(Boolean);
  if (all.length < 3) return { level: 'short', matched: [], reply: 'Скажи целым предложением, своими словами: от чего зависит выбор?' };
  const ruleStems = new Map(); // основа → слово из правила
  for (const r of rules.slice(0, 3)) for (const w of toks(`${r.title || ''} ${r.text || ''}`)) ruleStems.set(stem(w), w);
  for (const w of toks(topic)) ruleStems.set(stem(w), w);
  const matched = []; const seen = new Set();
  for (const w of toks(t)) { const s = stem(w); if (ruleStems.has(s) && !seen.has(s)) { seen.add(s); matched.push(w); } }
  const q = matched.slice(0, 3).map((w) => `«${w}»`).join(', ');
  if (!ruleStems.size) return { level: 'unknown', matched: [], reply: 'Спасибо, что объяснил(а). Проверь себя: придумай своё слово, где это правило работает.' };
  if (matched.length >= 3) return { level: 'good', matched, reply: `Хорошее объяснение: ты опираешься на ${q}. Проверь себя: придумай своё слово, где это правило работает.` };
  if (matched.length >= 1) return { level: 'partial', matched, reply: `Ты назвал(а) ${q}. Это часть мысли. А от чего ещё зависит выбор? Что именно ты проверяешь в слове?` };
  return { level: 'off', matched: [], reply: 'Пока я не вижу связи с правилом этой темы. Перечитай задание: что ты проверяешь, когда выбираешь? Скажи иначе.' };
}
