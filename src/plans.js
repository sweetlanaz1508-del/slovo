// Тарифы семьи. Цифровой учитель входит всегда; в пакет «С репетитором» добавлены живые занятия
// по сниженной цене за занятие: родителю выгоднее, чем платить по одному, у репетитора регулярная загрузка.
// Цифры ниже — предложение: владелец меняет их здесь (или переменными окружения для базы и обычной ставки).
//   SLOVO_LESSON_RATE  обычная цена одного занятия, ₽ (по умолчанию 1200), нужна для показа выгоды
//   SLOVO_BASE_PRICE   цифровой учитель без репетитора, ₽ в месяц (по умолчанию 690)
const PER_LESSON = { 2: 1000, 4: 900, 8: 800 }; // цена одного занятия внутри пакета, ₽

export function planCatalog(env = process.env) {
  const rate = Number(env.SLOVO_LESSON_RATE) > 0 ? Number(env.SLOVO_LESSON_RATE) : 1200;
  const base = Number(env.SLOVO_BASE_PRICE) > 0 ? Number(env.SLOVO_BASE_PRICE) : 690;
  const packages = Object.entries(PER_LESSON).map(([n, per]) => {
    const lessons = Number(n);
    const priceRub = base + lessons * per;
    const regularRub = base + lessons * rate; // сколько вышло бы без пакета
    return { lessons, perLessonRub: per, priceRub, regularRub, savePct: Math.round((1 - priceRub / regularRub) * 100) };
  });
  return { rate, base: { priceRub: base }, packages };
}

export const tutorPlanName = (lessons) => `tutor:${lessons}`;
export const lessonsInPlan = (plan) => { const m = /^tutor:(\d+)$/.exec(String(plan || '')); return m ? Number(m[1]) : 0; };
