// Помощник проверки работ: готовит ЧЕРНОВИК оценки и комментария по правилам, без нейросети.
// Ничего не записывает и ученику не показывает: преподаватель смотрит, правит и сама нажимает «Проверено».
// Ответы-ключи в комментарий не попадают: только вопросы, которые наводят на проверку.
import { diagnose, questionFor } from './socratic.js';

const EXPLAIN = {
  form: 'Ответ почти совпадает с ключом, различие в регистре, знаках или «ё». Проверь: возможно, это можно засчитать.',
  spacing: 'Буквы те же, но слитно/раздельно записано иначе.',
  letter: 'Отличается одна буква.',
  count: 'Число слов не совпадает с ключом.',
  empty: 'Ответа нет.',
  other: 'Ответ отличается от ключа.',
};

export function reviewDraft(sub) {
  const answers = Array.isArray(sub?.answers) ? sub.answers : [];
  const keyed = answers.filter((a) => a.answerKey && a.autoCorrect !== null);
  const manual = answers.length - keyed.length + (sub?.text || sub?.files?.length ? 1 : 0);
  if (!keyed.length) {
    return { source: 'правила', hasDraft: false, note: 'В этой работе нет ответов, которые можно сверить по ключу. Проверяет преподаватель.' };
  }
  const items = [];
  let earned = 0; let max = 0; let right = 0;
  answers.forEach((a, i) => {
    if (!a.answerKey || a.autoCorrect === null) return;
    const pts = a.maxPoints ?? 1; max += pts;
    if (a.autoCorrect) { earned += a.points ?? pts; right += 1; return; }
    const kind = diagnose(a.answerKey, a.answer);
    items.push({ n: i + 1, kind, why: EXPLAIN[kind] || EXPLAIN.other, maybeRight: kind === 'form', question: questionFor(kind, 0) });
  });
  const wrong = items.length;
  const score = sub.maxScore && max ? Math.round((earned / max) * sub.maxScore) : null;
  const nums = items.map((x) => x.n).join(', ');
  const uniq = [...new Set(items.filter((x) => !x.maybeRight).map((x) => x.question))].slice(0, 2);
  const comment = wrong
    ? `Верно: ${right} из ${right + wrong}. Вернись к заданиям ${nums}. ${uniq.join(' ')}`.trim()
    : `Все ${right} ответов совпали с ключом. Хорошая работа!`;
  return {
    source: 'правила',
    hasDraft: true,
    right, total: right + wrong, score, maxScore: sub.maxScore ?? null,
    comment, items,
    note: manual > 0 ? 'Часть работы (текст или файл) помощник не проверяет: посмотри её сама.' : '',
  };
}
