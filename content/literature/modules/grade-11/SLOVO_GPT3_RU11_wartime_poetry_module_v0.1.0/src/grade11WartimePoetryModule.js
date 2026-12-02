export const grade11WartimePoetryModule = {
  manifest: {
    packageName: 'SLOVO_GPT3_RU11_wartime_poetry_module',
    version: '0.1.0',
    developer: 'GPT-3',
    grade: 11,
    subject: 'literature',
    normativeElement: '2.16',
    planningElement: '2.16',
    skillIds: [
      'PROPOSED.LIT11.WAR_POETRY.LYRIC_SITUATION',
      'PROPOSED.LIT11.WAR_POETRY.HISTORICAL_MEMORY',
      'PROPOSED.LIT11.WAR_POETRY.POETIC_FORM',
      'PROPOSED.LIT11.WAR_POETRY.COMPARE_POEMS',
      'PROPOSED.LIT11.WAR_POETRY.EXPRESSIVE_READING',
      'META.SOURCE.CORROBORATE',
      'LIT.INFERENCE.JUSTIFY',
      'LIT.EVIDENCE.EXPLAIN'
    ],
    status: 'DRAFT / IN_REVIEW',
    level: 'basic',
    durationHours: 2,
    normativeMinimum: {
      poets: 2,
      poemsPerPoet: 1,
      totalPoemsMinimum: 2,
      selection: 'teacher or learner selection within the Federal Working Programme'
    },
    copyrightPolicy: 'Do not embed complete protected poems. Store bibliographic metadata and teacher-supplied permitted references only.'
  },

  normativeBasis: {
    sourceTitle: 'Федеральная рабочая программа СОО «Литература», базовый уровень, 10–11 классы',
    year: 2025,
    officialUrl: 'https://edsoo.ru/wp-content/uploads/2025/07/2025_soo_frp_literatura_10_11_baz.pdf',
    grade: 11,
    planning: {
      code: '2.16',
      printedPage: 81,
      hours: 2,
      exactRequirement: 'По одному стихотворению не менее чем двух поэтов по выбору.',
      examples: [
        'Ю.В. Друнина',
        'М.В. Исаковский',
        'Ю.Д. Левитанский',
        'С.С. Орлов',
        'Д.С. Самойлов',
        'К.М. Симонов',
        'Б.А. Слуцкий'
      ],
      contentFocus: [
        'страницы жизни и творчества поэтов',
        'проблема исторической памяти в лирических произведениях о Великой Отечественной войне'
      ]
    },
    codifier: {
      code: '2.16',
      printedPage: 125,
      exactRequirement: 'Поэзия о Великой Отечественной войне. Стихотворения (по одному стихотворению не менее чем двух поэтов по выбору).'
    },
    distinction: 'Thematic planning and codifier are stored separately, even when the printed element number matches.',
    subjectResultsMapping: {
      status: 'working mapping; exact item-by-item code linkage requires a separate line-by-line audit',
      relevantGroups: [6, 7, 8, 9, 11, 12, 13],
      rationale: [
        'independent interpretation and argumentation',
        'expressive reading of lyric text',
        'analysis of form, language and poetic organisation',
        'written and oral interpretive response',
        'independent work with sources'
      ]
    },
    normativeBoundary: 'The programme specifies the minimum number of poets and poems and the content focus. Diagnostic word counts, rubrics, support levels and lesson sequence below are SLOVO author decisions.'
  },

  module: {
    id: 'PROPOSED.LIT11.WAR_POETRY.HISTORICAL_MEMORY',
    title: 'Поэзия о Великой Отечественной войне: лирическая память, исторический контекст и художественная форма',
    status: 'DRAFT / IN_REVIEW',
    fields: [
      {
        number: 1,
        name: 'Название и идентичность темы',
        content: 'Анализ двух стихотворений разных поэтов о Великой Отечественной войне с фокусом на лирическую ситуацию, образ памяти, авторскую/лирическую перспективу, художественную форму и доказательную интерпретацию. Внутренний ID остаётся PROPOSED до сверки с общей библиотекой.'
      },
      {
        number: 2,
        name: 'Возрастные особенности и место в программе',
        content: '11 класс; базовый уровень; элемент 2.16; два часа. Учащиеся способны к историко-культурному чтению и многоплановой интерпретации, но нуждаются в явном разграничении биографии поэта, лирического субъекта, исторического факта и художественного образа. Не требовать личных семейных историй о войне.'
      },
      {
        number: 3,
        name: 'Планируемые предметные результаты',
        content: 'Ученик интерпретирует не менее двух стихотворений разных поэтов; объясняет связь художественной формы и содержания; различает лирического субъекта и биографического автора; проверяет историко-биографические сведения по источникам; выразительно читает фрагмент и обосновывает интонационное решение; сопоставляет способы создания исторической памяти. Точная привязка к группам предметных результатов обозначена как рабочая и требует отдельной построчной нормативной верификации.'
      },
      {
        number: 4,
        name: 'Навыки и микронавыки',
        content: 'PROPOSED.LIT11.WAR_POETRY.LYRIC_SITUATION: определить говорящего, адресата, ситуацию и временную перспективу. PROPOSED.LIT11.WAR_POETRY.HISTORICAL_MEMORY: выявить, как текст конструирует память, не сводя её к справке о событии. PROPOSED.LIT11.WAR_POETRY.POETIC_FORM: объяснить функцию образа, повтора, композиции, ритма, интонации и лексики. PROPOSED.LIT11.WAR_POETRY.COMPARE_POEMS: сопоставить два текста по позиции, образной системе и форме. PROPOSED.LIT11.WAR_POETRY.EXPRESSIVE_READING: аргументировать интонационное исполнение. META.SOURCE.CORROBORATE — проверять происхождение внешнего факта; LIT.INFERENCE.JUSTIFY и LIT.EVIDENCE.EXPLAIN — обосновывать вывод текстом.'
      },
      {
        number: 5,
        name: 'Предварительные знания',
        content: 'Понимание лирического произведения и средств выразительности; базовое представление о Великой Отечественной войне; умение выделять тезис и подтверждать его текстовыми деталями; начальный навык библиографического поиска. Входная диагностика выявляет реальный уровень, а не предполагает его на основании класса.'
      },
      {
        number: 6,
        name: 'Входная диагностика',
        content: 'Шесть действий: (1) отделить биографический факт от интерпретационной гипотезы; (2) определить лирическую ситуацию в выбранном стихотворении A; (3) объяснить функцию одной художественной детали или повтора; (4) проверить одно историко-биографическое утверждение по надёжному источнику; (5) сопоставить стихотворение A и B по способу представления памяти; (6) прочитать короткий фрагмент выразительно и обосновать одно интонационное решение. Учитель заранее выбирает два стихотворения разных поэтов из разрешённого круга и предоставляет правомерный текст.'
      },
      {
        number: 7,
        name: 'Интерпретация результатов диагностики',
        content: 'Профили фиксируются раздельно: ориентация в ситуации; различение автора и лирического субъекта; наблюдение формы; историко-источниковая точность; сравнение; доказательность; выразительное чтение. Пересказ без анализа указывает на дефицит интерпретации; биографическое утверждение без источника — на дефицит источниковой проверки; перечисление тропов без объяснения функции — на дефицит функционального анализа. Один ответ не является достаточным основанием для устойчивого диагноза.'
      },
      {
        number: 8,
        name: 'Пошаговое объяснение',
        content: 'Шаг 1: зафиксировать название, автора, источник текста и минимальный исторический контекст. Шаг 2: определить лирическую ситуацию, говорящего, адресата и временной план. Шаг 3: сформулировать, какой аспект опыта войны и памяти представлен. Шаг 4: выбрать точные текстовые детали. Шаг 5: объяснить, как композиция, образ, повтор, ритм, звук и интонация создают смысл. Шаг 6: сопоставить второй текст, не стирая различия авторских перспектив. Шаг 7: проверить внешние факты и отделить их от художественной условности. Шаг 8: сформулировать интерпретационный вывод с доказательствами.'
      },
      {
        number: 9,
        name: 'Алгоритм выполнения',
        content: 'ТЕЗИС → ТЕКСТОВОЕ ДОКАЗАТЕЛЬСТВО → ФУНКЦИЯ ХУДОЖЕСТВЕННОГО СРЕДСТВА → СВЯЗЬ С ТЕМОЙ ПАМЯТИ → СОПОСТАВЛЕНИЕ → ПРОВЕРКА ВНЕШНЕГО ФАКТА → ВЫВОД. Для контекстной справки отдельный алгоритм: утверждение → автор/источник → дата/издание → независимое подтверждение → отметка степени надёжности.'
      },
      {
        number: 10,
        name: 'Упражнения от простого к сложному',
        content: 'Уровень A: отметить говорящего, адресата, временные маркеры и ключевые образы. Уровень B: соотнести деталь/повтор с эмоциональным и смысловым эффектом. Уровень C: объяснить, как форма передаёт индивидуальную или коллективную память. Уровень D: сопоставить два стихотворения с разными перспективами (фронтовой опыт, ожидание, утрата, память после войны и др.), подтверждая различия текстом. Не задавать единый обязательный набор смыслов для всех выбранных стихотворений.'
      },
      {
        number: 11,
        name: 'Самостоятельное применение',
        content: 'Ученик самостоятельно готовит краткую интерпретацию одного из двух выбранных стихотворений: тезис, два-три текстовых доказательства и объяснение функции формы. Затем устно формулирует, какие выводы относятся к тексту, а какие — к проверяемому историческому контексту.'
      },
      {
        number: 12,
        name: 'Перенос навыка',
        content: 'Перенос на третье, ранее не разобранное стихотворение о войне или памяти, предоставленное учителем из законного источника. Ученик применяет тот же алгоритм без готовой схемы ответа; допустимы отличающиеся интерпретации, если они доказаны текстом и не подменяют фактологию.'
      },
      {
        number: 13,
        name: 'Типичные ошибки и причины',
        content: 'Отождествление лирического субъекта с автором; сведение стихотворения к исторической справке; подмена анализа общими словами о патриотизме; перечисление тропов без функции; чтение текста как документального свидетельства без проверки; смешение даты создания и описываемого времени; сравнение только по общей теме; навязывание одной оценки переживания войны; принудительное вовлечение личной семейной памяти учащегося.'
      },
      {
        number: 14,
        name: 'Педагогическая коррекция',
        content: 'При трудности с субъектом — карточка «кто говорит/кому/из какой временной точки». При пересказе — требование связать одну деталь с её функцией. При биографических ошибках — таблица «утверждение/источник/что источник подтверждает». При формальном перечислении приёмов — цепочка «средство → эффект → смысл». При слабом сравнении — матрица «общее/различное/почему различие значимо». При тревоге — разрешить аналитическую дистанцию и отказаться от личных рассказов.'
      },
      {
        number: 15,
        name: 'Критерии освоения',
        content: 'Ученик (а) точно определяет лирическую ситуацию; (б) различает автора и лирического субъекта; (в) формулирует интерпретационный тезис; (г) приводит релевантные текстовые доказательства; (д) объясняет функцию художественной формы; (е) корректно сопоставляет два текста; (ж) не выдаёт непроверенный факт за достоверный; (з) аргументирует выразительное чтение. Пороговые баллы и вес критериев — авторская настройка SLOVO и требуют апробации.'
      },
      {
        number: 16,
        name: 'Повторная диагностика',
        content: 'Параллельный вариант на третьем стихотворении или на другом фрагменте одного из изученных авторов. В нём сохраняются типы действий, но меняются текст, детали и формулировка. Повторно оцениваются только те навыки, где ранее были пробелы, а затем проводится комплексное задание на перенос.'
      },
      {
        number: 17,
        name: 'Индивидуальный образовательный маршрут',
        content: 'Маршрут A — базовое понимание: субъект, адресат, ситуация, ключевые образы. Маршрут B — функциональный анализ: образ, композиция, повтор, звук и ритм. Маршрут C — историко-источниковая проверка: биография, дата, адресат, обстоятельства публикации. Маршрут D — сравнение и самостоятельное эссе. Продвинутый маршрут — исследование разных форм коллективной и индивидуальной памяти при строгом разграничении источника и интерпретации.'
      },
      {
        number: 18,
        name: 'Комментарии учителю',
        content: 'Нормативный минимум — не менее двух поэтов и по одному стихотворению каждого; расширять перечень можно по выбору. Не требовать за два часа исчерпывающей биографии каждого автора. Использовать проверяемые справочные материалы и правомерно доступные тексты. Не оценивать личную эмоциональную реакцию и не требовать от ученика рассказывать семейную историю войны. Историческая точность и художественная интерпретация оцениваются раздельно.'
      },
      {
        number: 19,
        name: 'Материалы ученику',
        content: 'Карточка анализа лирической ситуации; схема «текстовая деталь → художественная функция → смысл»; сравнительная таблица двух стихотворений; карточка проверки историко-биографического факта; чек-лист выразительного чтения. Полные тексты поэзии не включаются в пакет — используются тексты из правомерно доступного учебного издания или материалы, предоставленные учителем.'
      },
      {
        number: 20,
        name: 'Источники и нормативные основания',
        content: 'ФРП СОО «Литература», базовый уровень, 10–11 классы, 2025: тематическое планирование, элемент 2.16, печатная стр. 81 (2 часа); кодификатор, элемент 2.16, печатная стр. 125. Официальный PDF: https://edsoo.ru/wp-content/uploads/2025/07/2025_soo_frp_literatura_10_11_baz.pdf. Примеры авторов из ФРП: Друнина, Исаковский, Левитанский, Орлов, Самойлов, Симонов, Слуцкий. Диагностические действия, критерии, маршруты и короткие объёмы письменного ответа являются авторскими решениями SLOVO.'
      }
    ]
  },

  lessons: [
    {
      number: 1,
      durationMinutes: 60,
      focus: 'Лирическая ситуация, историческая перспектива и художественная память в стихотворении A',
      phases: [
        { minutes: 8, title: 'Вход и настройка', action: 'Развести исторический факт, свидетельство, лирическую речь и художественный образ; согласовать безопасный формат разговора.' },
        { minutes: 10, title: 'Контекст автора и текста', action: 'По двум проверяемым источникам собрать минимальную справку: годы жизни, опыт/контекст, дата и обстоятельства создания или публикации, если они подтверждены.' },
        { minutes: 17, title: 'Чтение и анализ', action: 'Определить субъекта, адресата, ситуацию, временной план и ключевой мотив стихотворения A.' },
        { minutes: 15, title: 'Художественная форма', action: 'Разобрать две детали и одну формальную особенность; объяснить их функцию, а не ограничиваться терминами.' },
        { minutes: 10, title: 'Выход', action: 'Написать короткий тезис с двумя доказательствами; обозначить, что в нём является интерпретацией.' }
      ]
    },
    {
      number: 2,
      durationMinutes: 60,
      focus: 'Сопоставление стихотворений разных поэтов и перенос интерпретационного алгоритма',
      phases: [
        { minutes: 8, title: 'Возврат к опорам', action: 'Восстановить алгоритм анализа без повторения готовых ответов.' },
        { minutes: 15, title: 'Второе стихотворение', action: 'Прочитать стихотворение B другого поэта и зафиксировать его лирическую ситуацию и ключевой образ.' },
        { minutes: 17, title: 'Сопоставление', action: 'Сравнить способы выражения памяти, позиции, адресации и формы; назвать как минимум одно значимое различие.' },
        { minutes: 10, title: 'Выразительное чтение', action: 'Подготовить короткий фрагмент чтения и объяснить интонационный выбор через смысл и структуру текста.' },
        { minutes: 10, title: 'Повторная диагностика', action: 'Выполнить самостоятельный мини-комментарий на ранее не разобранную деталь или короткий фрагмент.' }
      ]
    }
  ],

  diagnostics: [
    {
      id: 'DIAG.LIT11.WAR_POETRY.01',
      skillId: 'PROPOSED.LIT11.WAR_POETRY.LYRIC_SITUATION',
      stage: 'recognition_and_interpretation',
      prompt: 'Определи, кто говорит в стихотворении A, кому адресована речь, в какой временной перспективе разворачивается лирическая ситуация. Приведи текстовое основание для каждого вывода.',
      evidence: 'Тезис о лирической ситуации и точные текстовые опоры.',
      scoring: ['точность наблюдения', 'различение автора и лирического субъекта', 'доказательность']
    },
    {
      id: 'DIAG.LIT11.WAR_POETRY.02',
      skillId: 'PROPOSED.LIT11.WAR_POETRY.POETIC_FORM',
      stage: 'functional_analysis',
      prompt: 'Выбери художественную деталь, повтор или композиционное решение и объясни, какую работу оно выполняет в стихотворении A.',
      evidence: 'Объяснение «средство → эффект → смысл», основанное на тексте.',
      scoring: ['релевантность детали', 'объяснение функции', 'связь с общей интерпретацией']
    },
    {
      id: 'DIAG.LIT11.WAR_POETRY.03',
      skillId: 'META.SOURCE.CORROBORATE',
      stage: 'source_verification',
      prompt: 'Проверь одно внешнее утверждение об авторе, дате или обстоятельствах создания/публикации стихотворения. Укажи источник и точно обозначь, что он подтверждает.',
      evidence: 'Библиографическая ссылка или метаданные источника и корректная граница подтверждения.',
      scoring: ['происхождение источника', 'релевантность', 'отсутствие избыточного вывода']
    },
    {
      id: 'DIAG.LIT11.WAR_POETRY.04',
      skillId: 'PROPOSED.LIT11.WAR_POETRY.COMPARE_POEMS',
      stage: 'comparison',
      prompt: 'Сопоставь стихотворения A и B: как в них организована память о войне, чем различаются лирические перспективы и какие средства создают это различие?',
      evidence: 'Сравнительный тезис и текстовые доказательства по обоим стихотворениям.',
      scoring: ['учёт обоих текстов', 'значимое сходство/различие', 'функциональный анализ формы']
    },
    {
      id: 'DIAG.LIT11.WAR_POETRY.05',
      skillId: 'PROPOSED.LIT11.WAR_POETRY.EXPRESSIVE_READING',
      stage: 'independent_application',
      prompt: 'Прочитай короткий фрагмент одного из стихотворений выразительно. Объясни, почему выбрал такую интонацию, паузы и темп.',
      evidence: 'Аудио/живое чтение и краткое обоснование исполнительского решения.',
      scoring: ['смысловая соотнесённость интонации', 'сохранение синтаксической структуры', 'осознанное обоснование']
    },
    {
      id: 'DIAG.LIT11.WAR_POETRY.06',
      skillId: 'LIT.EVIDENCE.EXPLAIN',
      stage: 'transfer',
      prompt: 'На третьем, не разобранном ранее фрагменте сформулируй интерпретационный тезис и подкрепи его двумя текстовыми доказательствами, объяснив функцию каждого.',
      evidence: 'Краткий самостоятельный комментарий 120–160 слов; объём является настройкой диагностики SLOVO, не нормативом ФРП.',
      scoring: ['самостоятельность', 'доказательства', 'анализ функции', 'связность вывода']
    }
  ],

  assessment: {
    dimensions: [
      'lyric_situation',
      'author_speaker_distinction',
      'historical_source_accuracy',
      'poetic_form_function',
      'comparison_two_poets',
      'expressive_reading',
      'evidence_and_argument'
    ],
    rule: 'Keep the dimensions separate. Do not compensate an absent source check with strong close reading, or a weak comparison with fluent expressive reading.',
    weighting: 'No fixed normative percentages. Weights and mastery thresholds require subject review and classroom piloting.'
  },

  teacherSafety: {
    doNotRequire: [
      'personal family stories about war or loss',
      'public disclosure of trauma or bereavement',
      'a prescribed emotional reaction to the poem',
      'agreement with a single ideological or interpretive formula'
    ],
    do: [
      'offer analytical distance and text-based alternatives',
      'distinguish historical fact, testimony, poetic voice and artistic image',
      'use historically reliable context sources',
      'accept multiple interpretations when textually justified'
    ]
  },

  rightsAndSources: {
    rightsStatus: 'unknown_until_edition_review',
    policy: 'Do not include complete poems or long quotations in this code package. Teacher selects poems from a legally available source and records edition/anthology metadata. Store title, author, bibliographic details and permitted short references only.',
    sourceKinds: ['official_FWP', 'academic_biography', 'library_catalogue', 'peer_reviewed_research', 'licensed_school_edition']
  }
};

export function validateGrade11WartimePoetryModule(module = grade11WartimePoetryModule) {
  const errors = [];
  const requiredFields = Array.from({ length: 20 }, (_, index) => index + 1);
  const fields = module?.module?.fields ?? [];
  const fieldNumbers = fields.map((field) => field.number);

  if (!module?.manifest?.packageName) errors.push('manifest.packageName is required');
  if (!module?.manifest?.version) errors.push('manifest.version is required');
  if (module?.manifest?.grade !== 11) errors.push('module must target grade 11');
  if (module?.manifest?.durationHours !== 2) errors.push('normative duration must be 2 hours');
  if (module?.manifest?.normativeMinimum?.poets !== 2) errors.push('minimum must include at least two poets');
  if (module?.manifest?.normativeMinimum?.poemsPerPoet !== 1) errors.push('minimum must include one poem per poet');
  if (fields.length !== 20 || requiredFields.some((number) => !fieldNumbers.includes(number))) {
    errors.push('all 20 methodic fields numbered 1–20 are required');
  }
  if (fields.some((field) => !field.name?.trim() || !field.content?.trim())) {
    errors.push('every methodic field must have a name and content');
  }
  if (module?.normativeBasis?.planning?.code !== '2.16') errors.push('planning element code 2.16 is required');
  if (module?.normativeBasis?.codifier?.code !== '2.16') errors.push('codifier element code 2.16 is required');
  if (module?.normativeBasis?.planning?.printedPage !== 81) errors.push('planning printed page must be 81');
  if (module?.normativeBasis?.codifier?.printedPage !== 125) errors.push('codifier printed page must be 125');
  if (module?.normativeBasis?.planning?.hours !== 2) errors.push('planning hours must be 2');
  if ((module?.normativeBasis?.planning?.examples?.length ?? 0) < 2) errors.push('at least two example poets should be listed');
  if ((module?.lessons?.length ?? 0) !== 2) errors.push('two lesson plans are required for the two-hour block');
  if (module?.lessons?.some((lesson) => lesson.durationMinutes !== 60)) errors.push('each lesson must account for 60 minutes');
  if ((module?.diagnostics?.length ?? 0) < 5) errors.push('at least five diagnostic actions are required');
  if (module?.diagnostics?.some((item) => !item.id || !item.skillId || !item.prompt || !item.evidence)) errors.push('each diagnostic item needs id, skill, prompt and evidence');
  if (!module?.rightsAndSources?.policy?.includes('Do not include complete poems')) errors.push('copyright-safe text policy is required');
  if (!module?.teacherSafety?.doNotRequire?.some((item) => item.includes('family stories'))) errors.push('trauma-aware learner safety guard is required');

  return { valid: errors.length === 0, errors };
}

export default grade11WartimePoetryModule;
