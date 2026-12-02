import { grade11FinalControlForms, validateGrade11FinalControlForms } from './grade11FinalControlForms.js';

/**
 * SLOVO grade 11 Russian-language final-control specification.
 * FWP 2025 recommends five hours of final control, including essays,
 * summaries, control and diagnostic works. Session split below is an
 * author-designed option, not an FWP-mandated distribution.
 */
export const grade11FinalControlModule = Object.freeze({
  moduleId: 'PROPOSED.RU11.FINAL_CONTROL.ANNUAL_OUTCOME_EVIDENCE',
  grade: 11,
  subject: 'russian_language',
  level: 'basic',
  status: 'DRAFT / IN_REVIEW',
  hours: 5,
  normative: {
    source: 'ФРП СОО «Русский язык», базовый уровень, 10–11 классы, 2025',
    url: 'https://edsoo.ru/wp-content/uploads/2025/07/2025_soo_frp_russkij-yazyk_10_11.pdf',
    finalControlRecommendedHours: 5,
    printedPage: 49,
    permittedAssessmentTypes: ['сочинения', 'изложения', 'контрольные работы', 'проверочные работы'],
    subjectResultCodes: ['1.1', '1.2', '2.1.1', '2.1.2', '2.1.3', '2.1.4', '2.2.1', '2.2.2', '2.2.3', '3.1', '3.2', '3.3', '3.4'],
    resultPrintedPages: [81, 82],
    contentElementCodes: ['1.1', '1.2', '2.1.1', '2.1.2', '2.1.3', '2.1.4', '2.1.5', '2.1.6', '2.1.7', '2.1.8', '2.1.9', '2.1.10', '2.2.1', '2.2.2', '2.2.3', '2.2.4', '2.2.5', '2.2.6', '2.2.7', '2.2.8', '2.2.9', '2.2.10', '2.2.11', '2.2.12', '3.1', '3.2', '3.3', '3.4', '3.5', '3.6', '3.7'],
    contentPrintedPages: [82, 84]
  },
  fields: {
    1: { label: 'Возраст и место в программе', value: '16–17 лет; 11 класс, базовый уровень; отдельный пятичасовой контроль в конце учебного года.' },
    2: { label: 'Нормативное основание', value: 'ФРП 2025 рекомендует 5 часов итогового контроля, включая сочинения, изложения, контрольные и проверочные работы. Конкретное распределение этих часов — решение рабочей программы школы; приведённый SLOVO blueprint является авторским вариантом.' },
    3: { label: 'Цель контроля', value: 'Собрать независимые свидетельства по годовым предметным результатам: оценить анализ, нормативный выбор, справочную работу, создание текста, редактирование и перенос.' },
    4: { label: 'Объект оценки', value: 'Результаты 1.1–1.2, 2.1.1–2.1.4, 2.2.1–2.2.3, 3.1–3.4. Предметные результаты отделены от элементов содержания и от тематических плановых кодов.' },
    5: { label: 'Принципы blueprint', value: 'Каждый результат имеет как минимум одно наблюдаемое свидетельство; несколько результатов проверяются комплексной задачей; не дублировать дословно тренировочные упражнения; использовать незнакомый материал.' },
    6: { label: 'Входные условия', value: 'Ученик знаком с модулями экологии языка, синтаксиса, пунктуации и функциональной стилистики. Шестичасовое повторение — отдельный коррекционный процесс и не засчитывается как итоговый контроль.' },
    7: { label: 'Формат итоговой проверки', value: 'Пять академических часов, в рабочем варианте — пять самостоятельных 45-минутных сессий. Это авторская раскладка пяти часов, не предписание ФРП по минутам.' },
    8: { label: 'Интерпретация результатов', value: 'Результаты фиксируются по отдельным кодам и действиям: распознавание, объяснение, применение, справочная проверка, создание и перенос. Один суммарный балл не скрывает провал отдельного обязательного действия.' },
    9: { label: 'Пошаговый формат заданий', value: 'Понять задачу → выделить языковое явление → применить норму/алгоритм → обосновать решение → отредактировать → проверить результат на новом контексте.' },
    10: { label: 'Алгоритм для учителя', value: 'Выбрать форму A/B; проверить идентичность blueprint и времени; обеспечить доступ к разрешённым справочникам там, где проверяется их использование; собрать работы; оценить по аналитической рубрике; проверить коды и разногласия; оформить профиль результатов.' },
    11: { label: 'Типы заданий', value: 'Контекстная аналитическая задача; синтаксическая схема и нормокоррекция; пунктуационный анализ связного текста; анализ функциональной разновидности; сочинение/изложение; редакторский комментарий и перенос.' },
    12: { label: 'Самостоятельное применение', value: 'Создать самостоятельный связный текст по заданной коммуникативной ситуации; минимум 150 слов для предусмотренного ФРП сочинения; затем выполнить редактуру и обосновать языковые решения.' },
    13: { label: 'Параллельные формы', value: 'Полные исходные тексты, задания, ожидаемые доказательства, ориентиры ответа и альтернативные решения форм A и B собраны в grade11FinalControlForms.js. Обе формы имеют одинаковую архитектуру E1–E5, коды, время и рубрику; статус — DRAFT_TEXTS_AWAITING_EXPERT_REVIEW до независимой сверки эквивалентности.' },
    14: { label: 'Критерии оценивания', value: 'Шесть самостоятельных измерений 0–3: понимание задачи; языковой анализ; нормативная точность; обоснование/источники; качество текста; перенос и редактура. Это авторская рубрика SLOVO, не федеральная шкала.' },
    15: { label: 'Типичные риски', value: 'Смешение школьного кодификатора и ЕГЭ; оценка по одному общему баллу; подсказки из тренировочных ключей; избыточное цитирование; технические ограничения доступа к справочникам; недоступные или неодинаковые формы A/B.' },
    16: { label: 'Защита валидности', value: 'Матрица код → задание → доказательство; незнакомые тексты; единые условия; доступность инструкции; отдельная проверка фактических/нормативных ключей; экспертная модерация спорных ответов.' },
    17: { label: 'Повторная проверка', value: 'При сомнительном или противоречивом результате — параллельное дополнительное задание, а не автоматическая переэкзаменация по тому же материалу; решение фиксирует учитель.' },
    18: { label: 'Материалы', value: 'Пятьчасовой blueprint; полные тексты форм A/B; ответы и альтернативные решения; матрица код → задание → доказательство; аналитическая рубрика; лист модерации; шаблон профиля результатов; протокол условий проведения.' },
    19: { label: 'Источники и границы', value: 'ФРП 2025 и школьный распределённый кодификатор. Не использовать отдельные коды ЕГЭ как школьные идентификаторы; не объявлять авторскую шкалу федеральной; не устанавливать проходной порог без локального решения и апробации.' },
    20: { label: 'Статус и приёмка', value: 'Blueprint и тексты A/B созданы; пакет SLOVO DRAFT / IN_REVIEW. Требуются независимая предметная экспертиза заданий/ключей, проверка параллельности A/B, согласование локальных правил оценивания школой и апробация.' }
  },
  resultBlueprint: [
    { resultCode: '1.1', evidence: ['E1'], description: 'Представление об экологии языка и проблемах речевой культуры.' },
    { resultCode: '1.2', evidence: ['E1'], description: 'Оценка уместности разговорной/просторечной лексики, жаргонизмов, заимствований и речевого этикета.' },
    { resultCode: '2.1.1', evidence: ['E2'], description: 'Синтаксический анализ словосочетания, простого и сложного предложения.' },
    { resultCode: '2.1.2', evidence: ['E2'], description: 'Определение синтаксических средств выразительности.' },
    { resultCode: '2.1.3', evidence: ['E2'], description: 'Анализ и оценка синтаксических норм и их соблюдение.' },
    { resultCode: '2.1.4', evidence: ['E2'], description: 'Использование словарей грамматических трудностей/справочников.' },
    { resultCode: '2.2.1', evidence: ['E3'], description: 'Принципы и разделы пунктуации; пунктуационный анализ предложения.' },
    { resultCode: '2.2.2', evidence: ['E3'], description: 'Анализ текста по пунктуационным правилам и соблюдение правил.' },
    { resultCode: '2.2.3', evidence: ['E3'], description: 'Использование пунктуационных справочников.' },
    { resultCode: '3.1', evidence: ['E4'], description: 'Представление о функциональной стилистике и функциональных разновидностях.' },
    { resultCode: '3.2', evidence: ['E4'], description: 'Распознавание, анализ и комментарий текстов разных функциональных разновидностей.' },
    { resultCode: '3.3', evidence: ['E4', 'E5'], description: 'Создание функционально-смыслового текста и жанровых текстов; для сочинения не менее 150 слов.' },
    { resultCode: '3.4', evidence: ['E4', 'E5'], description: 'Применение знаний о функциональных разновидностях языка в речевой практике.' }
  ],
  evidenceTasks: [
    { id: 'E1', session: 1, type: 'Контекстный анализ', results: ['1.1', '1.2'], expectedEvidence: 'Анализ новой коммуникативной ситуации; оценка стилистической уместности единицы; аргументированный комментарий без ярлыков; при необходимости — словарная проверка.' },
    { id: 'E2', session: 2, type: 'Синтаксическая структура и норма', results: ['2.1.1', '2.1.2', '2.1.3', '2.1.4'], expectedEvidence: 'Схема структуры; характеристика синтаксического приёма; исправление нормы; доказательство обращения к словарю/справочнику.' },
    { id: 'E3', session: 3, type: 'Пунктуационный анализ', results: ['2.2.1', '2.2.2', '2.2.3'], expectedEvidence: 'Пунктуационная схема; объяснение правил; редактирование связного фрагмента; справочная проверка спорного знака.' },
    { id: 'E4', session: 4, type: 'Функционально-стилистический анализ и преобразование', results: ['3.1', '3.2', '3.3', '3.4'], expectedEvidence: 'Определение функциональной разновидности; комментарий к маркерам; преобразование исходного текста под иной жанр/адресата с сохранением фактов.' },
    { id: 'E5', session: 5, type: 'Самостоятельное письменное высказывание и редактура', results: ['3.3', '3.4'], expectedEvidence: 'Самостоятельное сочинение/жанровый текст не менее 150 слов в предусмотренном ФРП формате; редакторский комментарий и финальная самопроверка.' }
  ],
  sessions: [
    { session: 1, hours: 1, focus: 'Общие сведения о языке и экология речевой культуры', evidenceTask: 'E1' },
    { session: 2, hours: 1, focus: 'Синтаксический анализ, средства выразительности, синтаксические нормы и словари', evidenceTask: 'E2' },
    { session: 3, hours: 1, focus: 'Пунктуационный анализ, редактирование и справочная работа', evidenceTask: 'E3' },
    { session: 4, hours: 1, focus: 'Функциональная стилистика, анализ и трансформация текста', evidenceTask: 'E4' },
    { session: 5, hours: 1, focus: 'Самостоятельное сочинение/жанровый текст, редактура и перенос', evidenceTask: 'E5' }
  ],
  rubric: [
    {
      dimension: 'Понимание задачи и контекста', scale: '0–3',
      anchors: { 0: 'Не распознаёт задачу или не учитывает ситуацию общения.', 1: 'Частично называет цель/адресата, но упускает ключевое условие.', 2: 'Верно определяет цель и адресата; есть небольшая неполнота.', 3: 'Точно связывает цель, адресата, условия и требуемый результат.' }
    },
    {
      dimension: 'Языковой анализ и терминологическая точность', scale: '0–3',
      anchors: { 0: 'Анализ отсутствует либо явления определены неверно.', 1: 'Замечает отдельные признаки, но не объясняет их функцию или структуру.', 2: 'В основном точно определяет явления и объясняет их роль.', 3: 'Даёт точный многоуровневый анализ и подтверждает вывод конкретными признаками.' }
    },
    {
      dimension: 'Нормативная точность', scale: '0–3',
      anchors: { 0: 'Большинство решений не соответствует норме.', 1: 'Часть исправлений верна, но сохраняются существенные нарушения.', 2: 'Основные решения нормативны; возможна одна малозначимая неточность.', 3: 'Решения нормативно точны, контекст и смысл исходного текста сохранены.' }
    },
    {
      dimension: 'Обоснование и работа со справочниками', scale: '0–3',
      anchors: { 0: 'Нет обоснования или источник не указан/не относится к вопросу.', 1: 'Источник назван, но правило/статья не найдены или не применены к контексту.', 2: 'Использован подходящий источник; правило в целом верно связано с примером.', 3: 'Точно зафиксированы источник и статья; правило применено с ясным объяснением и границами.' }
    },
    {
      dimension: 'Связность и качество созданного текста', scale: '0–3',
      anchors: { 0: 'Текст отсутствует, несвязен или не соответствует заданному жанру.', 1: 'Текст частично решает задачу, но имеет серьёзные проблемы структуры/адресности.', 2: 'Текст связен и в основном соответствует жанру; отдельные недочёты не мешают пониманию.', 3: 'Текст целостен, доказателен, жанрово и стилистически уместен, факты переданы точно.' }
    },
    {
      dimension: 'Редактура и перенос на новую ситуацию', scale: '0–3',
      anchors: { 0: 'Редактура/перенос не выполнены.', 1: 'Есть отдельные правки, но их эффект и причины не объяснены.', 2: 'Правки улучшают текст; большинство решений объяснено; способ действия перенесён.', 3: 'Самостоятельно улучшает текст, обосновывает правки и переносит способ действия без шаблонной подсказки.' }
    }
  ],
  forms: {
    A: { status: 'DRAFT_TEXTS_AWAITING_EXPERT_REVIEW', formId: grade11FinalControlForms.forms.A.formId, variationRule: 'Полный набор текстов, заданий и ориентиров ответа; требуется независимая проверка сложности и ключей.' },
    B: { status: 'DRAFT_TEXTS_AWAITING_EXPERT_REVIEW', formId: grade11FinalControlForms.forms.B.formId, variationRule: 'Параллельный набор других текстов и ситуаций той же архитектуры E1–E5; требуется независимая проверка эквивалентности.' }
  },
  parallelFormDetails: grade11FinalControlForms,
  boundaries: {
    distinctFromRevisionHours: 6,
    finalControlHours: 5,
    federalScoringScaleInvented: false,
    cutScoreInvented: false,
    egeCodifierImported: false,
    courseMastery: 'PENDING_HUMAN_REVIEW_AND_CLASSROOM_PILOT',
    parallelFormsExpertValidated: false
  }
});

export function validateGrade11FinalControlModule(module = grade11FinalControlModule) {
  const errors = [];
  const fields = Object.keys(module.fields ?? {});
  const sumHours = (module.sessions ?? []).reduce((sum, item) => sum + item.hours, 0);
  const resultCodes = new Set(module.resultBlueprint?.map(item => item.resultCode));
  const evidencedCodes = new Set((module.resultBlueprint ?? []).filter(item => item.evidence?.length).map(item => item.resultCode));
  if (module.grade !== 11 || module.subject !== 'russian_language' || module.level !== 'basic') errors.push('Wrong grade/subject/level');
  if (module.status !== 'DRAFT / IN_REVIEW') errors.push('Premature approval status');
  if (module.hours !== 5 || sumHours !== 5) errors.push('Final control must total five hours');
  if (fields.length !== 20 || Array.from({ length: 20 }, (_, i) => String(i + 1)).some(k => !fields.includes(k) || !module.fields[k]?.value)) errors.push('All 20 methodical fields must be complete');
  if (module.sessions?.length !== 5 || module.evidenceTasks?.length !== 5) errors.push('Five one-hour sessions and five evidence tasks required');
  if (module.rubric?.length !== 6) errors.push('Six independent rubric dimensions required');
  if (module.boundaries?.distinctFromRevisionHours !== 6 || module.boundaries?.finalControlHours !== 5) errors.push('Must remain distinct from six-hour revision');
  if (module.boundaries?.federalScoringScaleInvented !== false || module.boundaries?.cutScoreInvented !== false || module.boundaries?.egeCodifierImported !== false) errors.push('Cannot invent federal scale/cut score or import EGE codifier');
  if (resultCodes.size !== module.resultBlueprint?.length) errors.push('Duplicate subject-result mapping');
  if (resultCodes.size !== evidencedCodes.size) errors.push('Every subject result must have assessment evidence');
  if (!module.forms?.A || !module.forms?.B || module.forms.A.status !== 'DRAFT_TEXTS_AWAITING_EXPERT_REVIEW' || module.forms.B.status !== 'DRAFT_TEXTS_AWAITING_EXPERT_REVIEW') errors.push('Parallel forms must remain drafts awaiting expert review');
  const formsValidation = validateGrade11FinalControlForms(module.parallelFormDetails ?? grade11FinalControlForms);
  if (!formsValidation.valid) errors.push(...formsValidation.errors.map((error) => `Parallel forms: ${error}`));
  if (module.boundaries?.parallelFormsExpertValidated !== false) errors.push('Parallel-form expert validation must remain pending');
  if (module.normative?.finalControlRecommendedHours !== 5) errors.push('Normative duration must be five hours');
  if (module.resultBlueprint?.some(x => !module.normative.subjectResultCodes.includes(x.resultCode))) errors.push('Result blueprint contains codes outside the school codifier');
  return { valid: errors.length === 0, errors, sumHours, resultCount: resultCodes.size };
}
