/**
 * SLOVO grade 11 Russian-language revision module.
 * FWP recommends 6 hours: 2 at the start of the year and 4 at the end.
 * This is reinforcement/diagnosis, not the separate 5-hour final control.
 * No new subject-result or content-element codes are invented for repetition.
 */
export const grade11RevisionModule = Object.freeze({
  moduleId: 'PROPOSED.RU11.REVISION.PREREQUISITES_AND_TRANSFER',
  grade: 11,
  subject: 'russian_language',
  level: 'basic',
  status: 'DRAFT / IN_REVIEW',
  hours: 6,
  normative: {
    source: 'ФРП СОО «Русский язык», базовый уровень, 10–11 классы, 2025',
    url: 'https://edsoo.ru/wp-content/uploads/2025/07/2025_soo_frp_russkij-yazyk_10_11.pdf',
    thematicArea: 'Повторение пройденного материала',
    recommendedHours: 6,
    recommendedDistribution: { beginningOfYear: 2, endOfYear: 4 },
    printedPage: 49,
    distinctFromFinalControlHours: 5
  },
  fields: {
    1: { label: 'Возраст и место в программе', value: '16–17 лет; 11 класс, базовый уровень; сквозной блок повторения, 2 часа в начале года и 4 часа в конце.' },
    2: { label: 'Нормативное основание', value: 'ФРП 2025 рекомендует 6 часов повторения, из них 2 в начале учебного года и 4 в конце. Отдельный итоговый контроль — 5 часов и не включается в эти 6 часов.' },
    3: { label: 'Цель', value: 'Выявить и восстановить предпосылочные умения 10 класса, поддержать их в 11 классе и обеспечить перенос в интегрированные речевые задачи.' },
    4: { label: 'Ключевые навыки', value: 'Самодиагностика; языковой анализ; работа с лексической, морфологической и орфографической нормой; синтаксический анализ; пунктуационное обоснование; функционально-стилистический выбор; редактура.' },
    5: { label: 'Микронавыки', value: 'Выделять ошибку; определять её тип; отличать пробел предпосылки от нового содержания; выбирать справочник; исправлять без искажения смысла; объяснять решение; переносить алгоритм в другой жанр.' },
    6: { label: 'Предварительные знания', value: 'Материалы и навыки 10 класса по лексике, словообразованию, морфологии, орфографии, тексту и базовой грамматике; актуальные модули 11 класса по синтаксису, пунктуации и функциональной стилистике.' },
    7: { label: 'Входная диагностика', value: 'Два урока в начале года: профиль лексики/морфологии/орфографии и профиль синтаксического анализа/понимания текста. Диагностика не является итоговой оценкой и не ранжирует учеников.' },
    8: { label: 'Интерпретация диагностики', value: 'Ошибки группируются по этапу действия: распознавание, объяснение, выбор источника, самостоятельное применение, перенос. Результат одной короткой задачи не считается устойчивым пробелом.' },
    9: { label: 'Пошаговое объяснение', value: 'Прочитать контекст → определить задачу → выделить языковое явление → сформулировать правило/основание → проверить справочник при необходимости → выполнить редактуру → объяснить и перенести.' },
    10: { label: 'Алгоритм работы', value: 'В начале года: диагностировать → построить индивидуальную карту → назначить короткую коррекцию. В конце года: повторить интегрированные действия → дать параллельный новый материал → проверить редактуру и перенос → определить дальнейшие учебные цели.' },
    11: { label: 'Упражнения от простого к сложному', value: 'Точечная коррекция; редактирование предложения; редактирование абзаца; синтаксико-пунктуационный разбор; преобразование текста под другого адресата; интегрированная задача.' },
    12: { label: 'Самостоятельное применение', value: 'Создать и отредактировать связный текст, сохранив фактическое ядро; представить краткий редакторский комментарий с обоснованием языковых решений и источников.' },
    13: { label: 'Перенос', value: 'Выполнить новую задачу из иной сферы общения/жанра, не повторяющую тренировочный шаблон; самостоятельно выбрать алгоритм и объяснить решение.' },
    14: { label: 'Типичные ошибки', value: 'Повторный тест вместо коррекции; смешение синтаксиса и пунктуации; механическая замена без сохранения смысла; использование старого ответа как доказательства освоения; смешение повторения и итогового контроля.' },
    15: { label: 'Педагогическая коррекция', value: 'Короткие маршруты по диагностированному дефициту; смена типа задания; контрастные примеры; справочная проверка; повторная параллельная задача; отложенный перенос.' },
    16: { label: 'Критерии освоения', value: 'Ученик самостоятельно определяет явление, применяет основание, сохраняет смысл при редактировании и демонстрирует навык на новом материале; решение подтверждается разными типами свидетельств.' },
    17: { label: 'Повторная диагностика', value: 'Параллельные задания, отличающиеся текстами и контекстом; раздельное сравнение этапов действия, самостоятельности и переноса; результаты сохраняются только в пределах политики данных SLOVO.' },
    18: { label: 'Материалы учителю и ученику', value: 'Входной профиль; индивидуальная карта коррекции; банки параллельных заданий; справочные ссылки; редакторские чек-листы; интегрированный текст; лист самоанализа.' },
    19: { label: 'Источники и границы', value: 'ФРП 2025; связанные модули 10–11 классов. Не присваивать повторению отдельные федеральные коды без основания; тематические коды, результаты и элементы содержания брать только из исходных модулей.' },
    20: { label: 'Статус и контроль качества', value: 'Авторская модель организации повторения SLOVO. Не является отдельным итоговым контролем и не заменяет 5 часов итоговой проверки. Требуются проверка предметных форм и апробация.' }
  },
  sessions: [
    { code: 'START_R1', position: 'beginningOfYear', hours: 1, title: 'Профиль языковой нормы и редактура', diagnostics: ['R1', 'R2'] },
    { code: 'START_R2', position: 'beginningOfYear', hours: 1, title: 'Профиль синтаксиса, текста и объяснения', diagnostics: ['R3'] },
    { code: 'END_R1', position: 'endOfYear', hours: 1, title: 'Лексико-грамматическая и орфографическая самопроверка', diagnostics: ['R4'] },
    { code: 'END_R2', position: 'endOfYear', hours: 1, title: 'Синтаксис и пунктуация на одном тексте: два отдельных решения', diagnostics: ['R5'] },
    { code: 'END_R3', position: 'endOfYear', hours: 1, title: 'Стилистическая адаптация и сохранение фактов', diagnostics: ['R6'] },
    { code: 'END_R4', position: 'endOfYear', hours: 1, title: 'Интегрированный перенос и рефлексия', diagnostics: ['R6'] }
  ],
  diagnostics: [
    { id: 'R1', title: 'Лексика, морфология и орфография', phase: 'beginningOfYear', evidence: 'Новый текст: определить лексическую/морфологическую/орфографическую трудность, исправить и объяснить; отдельно отметить, когда нужен справочник.' },
    { id: 'R2', title: 'Редактура с сохранением смысла', phase: 'beginningOfYear', evidence: 'Исправить короткий фрагмент и показать, что фактический смысл и коммуникативная цель сохранены.' },
    { id: 'R3', title: 'Синтаксическая структура и текст', phase: 'beginningOfYear', evidence: 'Выделить основы и отношения частей, сформулировать тезис о структуре и объяснить, какие предпосылки нужно восстановить.' },
    { id: 'R4', title: 'Интегрированная языковая самопроверка', phase: 'endOfYear', evidence: 'Проверить связный текст на лексические, грамматические и орфографические проблемы; аргументировать выбор справочника.' },
    { id: 'R5', title: 'Синтаксис отдельно от пунктуации', phase: 'endOfYear', evidence: 'Сначала построить структурную схему и определить норму; затем отдельно обосновать знаки, не объединяя две ошибки в одну.' },
    { id: 'R6', title: 'Стилистика, редактура и перенос', phase: 'endOfYear', evidence: 'Переписать фактический материал под иную аудиторию/жанр, выполнить самопроверку и объяснить языковые решения.' }
  ],
  linkedPackages: [
    'SLOVO_GPT3_RU10_orthography_module_v0.1.0.zip',
    'SLOVO_GPT3_RU11_language_ecology_module_v0.1.0.zip',
    'SLOVO_GPT3_RU11_syntax_norms_module_v0.1.0.zip',
    'SLOVO_GPT3_RU11_punctuation_module_v0.1.0.zip',
    'SLOVO_GPT3_RU11_functional_stylistics_module_v0.1.0.zip'
  ],
  boundaries: {
    isSummativeFinalControl: false,
    separateFinalControlHours: 5,
    repeatedTaskAloneProvesMastery: false,
    useOnlyExistingNormativeCodeLayers: true
  }
});

export function validateGrade11RevisionModule(module = grade11RevisionModule) {
  const errors = [];
  const fields = Object.keys(module.fields ?? {});
  const beginningHours = (module.sessions ?? []).filter(s => s.position === 'beginningOfYear').reduce((sum, s) => sum + s.hours, 0);
  const endHours = (module.sessions ?? []).filter(s => s.position === 'endOfYear').reduce((sum, s) => sum + s.hours, 0);
  const totalHours = (module.sessions ?? []).reduce((sum, s) => sum + s.hours, 0);
  if (module.grade !== 11 || module.subject !== 'russian_language' || module.level !== 'basic') errors.push('Wrong grade/subject/level');
  if (module.status !== 'DRAFT / IN_REVIEW') errors.push('Premature approval status');
  if (module.hours !== 6 || totalHours !== 6) errors.push('Revision plan must total 6 hours');
  if (beginningHours !== 2 || endHours !== 4) errors.push('Recommended distribution must be 2 hours at start and 4 at end');
  if (fields.length !== 20 || Array.from({ length: 20 }, (_, i) => String(i + 1)).some(k => !fields.includes(k) || !module.fields[k]?.value)) errors.push('All 20 methodical fields must be complete');
  if (module.diagnostics?.length !== 6) errors.push('Six diagnostic actions required');
  if (!module.boundaries || module.boundaries.isSummativeFinalControl !== false || module.boundaries.separateFinalControlHours !== 5) errors.push('Must remain separate from the five-hour final control');
  if (module.sessions?.some(s => !['beginningOfYear', 'endOfYear'].includes(s.position))) errors.push('Unknown revision phase');
  return { valid: errors.length === 0, errors, totalHours, beginningHours, endHours };
}
