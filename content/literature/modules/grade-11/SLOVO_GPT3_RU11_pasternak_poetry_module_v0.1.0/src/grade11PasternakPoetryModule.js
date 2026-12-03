export const grade11PasternakPoetryModule = {
  manifest: {
    packageName: 'SLOVO_GPT3_RU11_pasternak_poetry_module',
    version: '0.1.0',
    developer: 'GPT-3',
    grade: 11,
    subject: 'literature',
    level: 'basic',
    normativeElement: '2.18',
    planningElement: '2.18',
    durationHours: 3,
    status: 'DRAFT / IN_REVIEW',
    moduleId: 'PROPOSED.LIT11.PASTERNAK.POETIC_WORLD',
    normativeMinimum: {
      poems: 3,
      selection: 'at least three poems by B.L. Pasternak, selected within the Federal Working Programme'
    },
    examplePoems: [
      '«Февраль. Достать чернил и плакать!..»',
      '«Определение поэзии»',
      '«Во всем мне хочется дойти…»',
      '«Снег идет»',
      '«Любить иных – тяжелый крест…»',
      '«Быть знаменитым некрасиво…»',
      '«Ночь»',
      '«Гамлет»',
      '«Зимняя ночь»'
    ],
    skillIds: [
      'PROPOSED.LIT11.PASTERNAK.LYRIC_WORLD',
      'PROPOSED.LIT11.PASTERNAK.POET_AND_POETRY',
      'PROPOSED.LIT11.PASTERNAK.LOVE_LYRICS',
      'PROPOSED.LIT11.PASTERNAK.HUMAN_AND_NATURE',
      'PROPOSED.LIT11.PASTERNAK.PHILOSOPHICAL_DEPTH',
      'PROPOSED.LIT11.PASTERNAK.POETIC_FORM',
      'PROPOSED.LIT11.PASTERNAK.EXPRESSIVE_READING',
      'META.SOURCE.CORROBORATE',
      'LIT.INFERENCE.JUSTIFY',
      'LIT.EVIDENCE.EXPLAIN'
    ],
    copyrightPolicy: 'Do not embed complete protected poems or long quotations. Use a legally accessible edition selected by the teacher and store bibliographic metadata.'
  },

  normativeBasis: {
    sourceTitle: 'Федеральная рабочая программа СОО «Литература», базовый уровень, 10–11 классы',
    year: 2025,
    officialUrl: 'https://edsoo.ru/wp-content/uploads/2025/07/2025_soo_frp_literatura_10_11_baz.pdf',
    grade: 11,
    planning: {
      code: '2.18',
      printedPage: 82,
      hours: 3,
      exactRequirement: 'Б.Л. Пастернак. Стихотворения (не менее трех по выбору).',
      examples: [
        '«Февраль. Достать чернил и плакать!..»',
        '«Определение поэзии»',
        '«Во всем мне хочется дойти…»',
        '«Снег идет»',
        '«Любить иных – тяжелый крест…»',
        '«Быть знаменитым некрасиво…»',
        '«Ночь»',
        '«Гамлет»',
        '«Зимняя ночь»'
      ],
      contentFocus: [
        'основные этапы жизни и творчества Б.Л. Пастернака',
        'тематика и проблематика лирики поэта',
        'тема поэта и поэзии',
        'любовная лирика',
        'тема человека и природы',
        'философская глубина лирики'
      ]
    },
    codifier: {
      code: '2.18',
      printedPage: 125,
      exactRequirement: 'Б.Л. Пастернак. Стихотворения (не менее трех по выбору).'
    },
    distinction: 'Thematic planning and codifier are stored separately, even when the printed element number matches.',
    subjectResultsMapping: {
      status: 'working mapping; exact item-by-item code linkage requires line-by-line verification',
      actions: [
        'expressive reading, including reading by heart where selected by the teacher',
        'independent interpretation of lyric content and key problems',
        'analysis of poetic structure and individual style',
        'biographical and publication-history research with reliable sources',
        'lexical and historical-cultural commentary',
        'argumentative written response and editing'
      ]
    },
    normativeBoundary: 'The programme fixes the minimum of three poems and the thematic focus. Lesson sequencing, diagnostic tasks, descriptors and short assessment formats are author decisions of SLOVO. The general cross-cutting requirement for a literary essay of at least 250 words must not be applied to short entry diagnostics.'
  },

  module: {
    id: 'PROPOSED.LIT11.PASTERNAK.POETIC_WORLD',
    title: 'Б.Л. Пастернак: поэтический мир, тема поэта и поэзии, любовь, природа и философская лирика',
    status: 'DRAFT / IN_REVIEW',
    fields: [
      { number: 1, name: 'Название и идентичность темы', content: 'Анализ не менее трёх стихотворений Б.Л. Пастернака по выбору с сопоставлением тематических линий и индивидуальной поэтики. Внутренний ID `PROPOSED.LIT11.PASTERNAK.POETIC_WORLD` остаётся кандидатом до сверки с общей библиотекой.' },
      { number: 2, name: 'Возрастные особенности и место темы в программе', content: '11 класс, базовый уровень, элемент 2.18, три часа. Учащиеся способны удерживать несколько смысловых слоёв лирического текста и анализировать взаимосвязь формы и содержания; при этом требуется опора на точные текстовые наблюдения, чтобы не подменять сложность образной системы общими словами о «философичности». Три часа не означают исчерпывающего изучения всего творчества поэта.' },
      { number: 3, name: 'Планируемые предметные результаты', content: 'Ученик читает и интерпретирует не менее трёх стихотворений Пастернака; определяет их идейно-эмоциональное содержание и ключевые проблемы; объясняет функцию образа, ритма, композиции и языковой организации; соотносит произведение с темой поэта и поэзии, любовной лирикой, природой или философским осмыслением мира; использует проверенные биографические и историко-культурные сведения; выразительно читает выбранный текст и аргументирует исполнительское решение; создаёт самостоятельный аналитический текст. Точная кодовая связь с предметными результатами требует построчной проверки.' },
      { number: 4, name: 'Навыки и микронавыки', content: 'PROPOSED.LIT11.PASTERNAK.LYRIC_WORLD: выявлять лирическую ситуацию, мотивы и движение мысли. PROPOSED.LIT11.PASTERNAK.POET_AND_POETRY: анализировать размышление о природе поэтического творчества. PROPOSED.LIT11.PASTERNAK.LOVE_LYRICS: объяснять устройство любовного переживания без биографического редукционизма. PROPOSED.LIT11.PASTERNAK.HUMAN_AND_NATURE: анализировать взаимопроникновение человеческого опыта и природного мира. PROPOSED.LIT11.PASTERNAK.PHILOSOPHICAL_DEPTH: раскрывать философскую проблему через художественную форму. PROPOSED.LIT11.PASTERNAK.POETIC_FORM: объяснять функцию ритма, композиции, образа и синтаксиса. PROPOSED.LIT11.PASTERNAK.EXPRESSIVE_READING: соотносить интонацию с синтаксисом и смыслом. Используются стабильные META.SOURCE.CORROBORATE, LIT.INFERENCE.JUSTIFY и LIT.EVIDENCE.EXPLAIN.' },
      { number: 5, name: 'Предварительные знания', content: 'Понимание лирического субъекта и мотивной организации; базовые знания о художественном образе, композиции, ритме и звукописи; умение приводить точные текстовые доказательства; начальный навык проверки биографических и библиографических данных. Входная диагностика определяет фактическую готовность.' },
      { number: 6, name: 'Входная диагностика', content: 'Шесть действий на коротком тексте Пастернака: (1) определить лирическую ситуацию и предмет речи; (2) сформулировать ключевое напряжение или проблему; (3) объяснить функцию одного образа или синтаксического решения; (4) определить, к какой тематической линии относится фрагмент, и доказать это; (5) проверить одно биографическое или публикационное утверждение по подходящему источнику; (6) предложить интонационный план выразительного чтения и обосновать его. Учитель предоставляет правомерно доступный текст.' },
      { number: 7, name: 'Интерпретация результатов диагностики', content: 'Раздельно фиксируются: ориентация в лирической ситуации; формулирование проблемы; функциональный анализ формы; тематическая точность; источниковая надёжность; доказательность; выразительное чтение. Подмена анализа биографией указывает на смешение автора и лирического субъекта; перечисление тропов без функции — на недостаток функционального чтения; общий отзыв без цитатных опор — на дефицит доказательности. Один короткий ответ не является устойчивым диагнозом.' },
      { number: 8, name: 'Пошаговое объяснение', content: 'Шаг 1: установить название, источник текста и минимальный проверяемый контекст. Шаг 2: определить лирическую ситуацию и адресацию. Шаг 3: сформулировать вопрос или смысловое напряжение. Шаг 4: проследить движение мысли и образную систему. Шаг 5: объяснить, как композиция, синтаксис, ритм, звук и лексика формируют смысл. Шаг 6: определить связь с тематической линией — поэт/поэзия, любовь, человек/природа, философское осмысление. Шаг 7: сопоставить с двумя другими стихотворениями, учитывая как общие черты, так и различия. Шаг 8: сформулировать вывод с доказательствами и источниковой точностью.' },
      { number: 9, name: 'Алгоритм выполнения', content: 'ЛИРИЧЕСКАЯ СИТУАЦИЯ → ПРОБЛЕМА/НАПРЯЖЕНИЕ → ТЕКСТОВЫЕ ДЕТАЛИ → ФУНКЦИЯ ФОРМЫ → ТЕМАТИЧЕСКАЯ ЛИНИЯ → СОПОСТАВЛЕНИЕ ТРЁХ ТЕКСТОВ → ДОКАЗАТЕЛЬНЫЙ ВЫВОД. Для биографического/публикационного факта: утверждение → тип источника → источник → что подтверждается → предел достоверности.' },
      { number: 10, name: 'Упражнения от простого к сложному', content: 'Уровень A: выделить лирическую ситуацию и ключевые образы. Уровень B: объяснить функцию одной детали, повтора или синтаксической конструкции. Уровень C: соотнести текст с одной из тематических линий и обосновать выбор. Уровень D: сопоставить три выбранных стихотворения по движению мысли, форме и проблематике, не сводя их к одному общему мотиву. Уровень E: подготовить выразительное чтение и письменный анализ.' },
      { number: 11, name: 'Самостоятельное применение', content: 'Ученик самостоятельно готовит план анализа одного из трёх выбранных стихотворений, формулирует тезис и подкрепляет его двумя-тремя текстовыми доказательствами с объяснением функции. Затем указывает, какие биографические или публикационные сведения действительно понадобились для интерпретации и чем они подтверждены.' },
      { number: 12, name: 'Перенос навыка', content: 'Перенос на четвёртое, ранее не разобранное стихотворение Пастернака из доступного учителю издания либо на незнакомый фрагмент. Ученик применяет алгоритм без готовой тематической подсказки, определяет проблематику и объясняет форму. Альтернативные интерпретации допустимы, если подтверждены текстом.' },
      { number: 13, name: 'Типичные ошибки и причины', content: 'Сведение лирического субъекта к биографическому автору; трактовка образной сложности как случайной «непонятности»; перечисление метафор без функции; сведение всех стихотворений к одной теме; биографический пересказ вместо анализа; навязывание одного символического значения; определение тематики без точного текстового основания; путаница между датой создания и публикации; эмоциональная оценка вместо доказательного комментария.' },
      { number: 14, name: 'Педагогическая коррекция', content: 'При трудности с лирической ситуацией — карточка «говорящий/адресат/ситуация/временной план». При перегрузке образами — разбор одной детали по схеме «контекст → функция → смысл». При тематической путанице — карта тематических линий с текстовыми признаками. При слабом сопоставлении — таблица «сходство/различие/форма/доказательство». При ошибках биографического контекста — карточка проверки источника. При трудности чтения — аудиомодель и повторное чтение с обоснованием пауз и темпа.' },
      { number: 15, name: 'Критерии освоения', content: 'Ученик точно читает лирическую ситуацию; формулирует проблему; анализирует функцию формы; связывает текст с тематической линией; сопоставляет минимум три выбранных стихотворения; подтверждает выводы текстом; проверяет внешние факты; аргументирует выразительное чтение. Критерии оцениваются раздельно. Пороговые баллы и веса — авторская настройка SLOVO, требуют экспертизы и апробации.' },
      { number: 16, name: 'Повторная диагностика', content: 'Параллельное задание на четвёртом стихотворении или на новом фрагменте; повторно проверяются слабые микронавыки и общий перенос. Для самостоятельного сочинения на литературную тему учитывается общий нормативный результат ФРП о сочинении не менее 250 слов; короткие диагностические ответы не должны искусственно подгоняться под этот минимум.' },
      { number: 17, name: 'Индивидуальный образовательный маршрут', content: 'Маршрут A — ориентировка и лирическая ситуация. Маршрут B — работа с образной системой и синтаксисом. Маршрут C — тематические линии: поэт/поэзия, любовь, человек/природа, философская проблематика. Маршрут D — сопоставление трёх текстов и выразительное чтение. Маршрут E — самостоятельный анализ и источниковое исследование. Продвинутый маршрут — мини-исследование движения одной философской или поэтической темы в нескольких стихотворениях.' },
      { number: 18, name: 'Комментарии учителю', content: 'Нормативный минимум — не менее трёх стихотворений; выбор осуществляет учитель/ученик в рамках программы. Не превращать 3 часа в биографическую лекцию. Не считать приведённый в ФРП список закрытым. Выбирать проверенные издания; при обсуждении истории создания отделять подтверждённые факты от предположений. Выразительное чтение может включать чтение наизусть в рамках требований программы, но не следует изобретать неуказанное количество стихотворений для заучивания.' },
      { number: 19, name: 'Материалы ученику', content: 'Карточка лирической ситуации; карта тематических линий; схема «образ/синтаксис/ритм → функция → смысл»; сравнительная таблица трёх стихотворений; чек-лист источниковой проверки; чек-лист выразительного чтения и план анализа. Полные тексты стихотворений в пакет не включены.' },
      { number: 20, name: 'Источники и нормативные основания', content: 'ФРП СОО «Литература», базовый уровень, 10–11 классы, 2025: тематический план, элемент 2.18, печатная стр. 82, 3 часа; кодификатор, элемент 2.18, печатная стр. 125. Официальный PDF: https://edsoo.ru/wp-content/uploads/2025/07/2025_soo_frp_literatura_10_11_baz.pdf. Примеры стихотворений приведены в ФРП и не являются закрытым списком. Три занятия по часу, диагностические действия и рубрики — авторские решения SLOVO.' }
    ]
  },

  lessons: [
    {
      number: 1,
      durationMinutes: 60,
      focus: 'Жизнь и творчество поэта: контекст, лирическая ситуация и поэтический мир',
      phases: [
        { minutes: 8, title: 'Вход и диагностика', action: 'Определить исходный навык чтения лирического текста и различение автора/лирического субъекта.' },
        { minutes: 12, title: 'Биографический и литературный контекст', action: 'Собрать минимальный проверяемый контекст по двум подходящим источникам; не подменять текст биографией.' },
        { minutes: 20, title: 'Первое стихотворение', action: 'Разобрать лирическую ситуацию, движение мысли, ведущий образ и функцию формы.' },
        { minutes: 12, title: 'Тема поэта и поэзии', action: 'Объяснить, как текст осмысляет природу творчества, назначение поэзии или отношение поэта к миру, если эта линия присутствует в выбранном произведении.' },
        { minutes: 8, title: 'Выход', action: 'Сформулировать тезис и два текстовых доказательства.' }
      ]
    },
    {
      number: 2,
      durationMinutes: 60,
      focus: 'Любовная лирика, человек и природа: тематическое разнообразие и художественная форма',
      phases: [
        { minutes: 8, title: 'Возврат к алгоритму', action: 'Восстановить последовательность анализа без повторения готовых интерпретаций.' },
        { minutes: 17, title: 'Второе стихотворение', action: 'Разобрать тематическую линию выбранного второго стихотворения; показать, как форма организует переживание.' },
        { minutes: 17, title: 'Третье стихотворение', action: 'Выявить иной тематический или философский аспект, не подгоняя текст под заранее заданный ярлык.' },
        { minutes: 10, title: 'Сопоставление', action: 'Сравнить тексты по лирической ситуации, образной системе, синтаксису/ритму и движению мысли.' },
        { minutes: 8, title: 'Выход', action: 'Составить сравнительный тезис с доказательствами из двух текстов.' }
      ]
    },
    {
      number: 3,
      durationMinutes: 60,
      focus: 'Философская глубина, выразительное чтение и самостоятельный анализ',
      phases: [
        { minutes: 10, title: 'Философская проблематика', action: 'Сформулировать вопрос о человеке, времени, природе, творчестве или ответственности, подтверждая его текстом.' },
        { minutes: 12, title: 'Поэтическая форма', action: 'Углубить анализ композиции, ритма, синтаксиса, образов и звуковой организации.' },
        { minutes: 10, title: 'Выразительное чтение', action: 'Подготовить чтение фрагмента; обосновать интонацию, темп и паузы через структуру и смысл.' },
        { minutes: 18, title: 'Самостоятельная интерпретация', action: 'Создать письменный анализ выбранного стихотворения или сравнительный комментарий.' },
        { minutes: 10, title: 'Повторная диагностика', action: 'Выполнить перенос на незнакомую деталь или новый фрагмент; обозначить оставшиеся вопросы.' }
      ]
    }
  ],

  diagnostics: [
    {
      id: 'DIAG.LIT11.PASTERNAK.01',
      skillId: 'PROPOSED.LIT11.PASTERNAK.LYRIC_WORLD',
      stage: 'orientation',
      prompt: 'Определи лирическую ситуацию и сформулируй вопрос или смысловое напряжение выбранного стихотворения. Подкрепи ответ точными текстовыми наблюдениями.',
      evidence: 'Тезис о лирической ситуации и два релевантных текстовых основания.',
      scoring: ['точность наблюдений', 'проблемность тезиса', 'доказательность']
    },
    {
      id: 'DIAG.LIT11.PASTERNAK.02',
      skillId: 'PROPOSED.LIT11.PASTERNAK.POETIC_FORM',
      stage: 'functional_analysis',
      prompt: 'Объясни, как одна образная, композиционная, синтаксическая или ритмическая особенность создаёт смысловой эффект в стихотворении.',
      evidence: 'Связка «особенность формы → функция → смысл».',
      scoring: ['точность определения', 'функциональное объяснение', 'связь с целостной интерпретацией']
    },
    {
      id: 'DIAG.LIT11.PASTERNAK.03',
      skillId: 'PROPOSED.LIT11.PASTERNAK.POET_AND_POETRY',
      stage: 'thematic_interpretation',
      prompt: 'Если в выбранном стихотворении раскрывается тема поэта и поэзии, сформулируй позицию текста о творчестве и подтверди её формой и образами. Если эта линия не является ведущей, обозначь это и аргументируй другой тематический фокус.',
      evidence: 'Обоснованная тематическая квалификация и текстовые доказательства.',
      scoring: ['точность тематического определения', 'отсутствие навязанного ярлыка', 'доказательность']
    },
    {
      id: 'DIAG.LIT11.PASTERNAK.04',
      skillId: 'META.SOURCE.CORROBORATE',
      stage: 'source_verification',
      prompt: 'Проверь одно биографическое или публикационное утверждение об авторе/стихотворении. Укажи источник и точно обозначь, что он подтверждает.',
      evidence: 'Библиографическая запись и граница достоверности утверждения.',
      scoring: ['происхождение источника', 'релевантность', 'корректность вывода']
    },
    {
      id: 'DIAG.LIT11.PASTERNAK.05',
      skillId: 'PROPOSED.LIT11.PASTERNAK.EXPRESSIVE_READING',
      stage: 'independent_application',
      prompt: 'Предложи интонационный план чтения короткого фрагмента или прочитай его выразительно. Объясни выбор темпа, пауз и логических акцентов.',
      evidence: 'Чтение/план чтения и аналитическое объяснение исполнительского решения.',
      scoring: ['смысловая соотнесённость', 'учёт синтаксиса и ритма', 'осознанность']
    },
    {
      id: 'DIAG.LIT11.PASTERNAK.06',
      skillId: 'LIT.EVIDENCE.EXPLAIN',
      stage: 'transfer',
      prompt: 'На новом, не разобранном ранее стихотворении или фрагменте сформулируй тезис и объясни функцию двух текстовых деталей. Укажи, к какой тематической линии текст ближе и почему.',
      evidence: 'Самостоятельный комментарий 150–200 слов; объём является диагностической настройкой SLOVO, не нормативом ФРП.',
      scoring: ['самостоятельность', 'текстовые доказательства', 'анализ функции', 'точность тематического вывода']
    }
  ],

  assessment: {
    dimensions: ['lyric_situation', 'theme_and_problem', 'poetic_form_function', 'three_poem_minimum', 'source_accuracy', 'expressive_reading', 'argument_and_writing'],
    rule: 'Keep the dimensions separate. A correct biography does not replace close reading; fluent recitation alone does not establish an interpretation.',
    weighting: 'No fixed normative percentages. Criteria weights and mastery thresholds require subject review and piloting.'
  },

  rightsAndSources: {
    rightsStatus: 'unknown_until_edition_review',
    policy: 'Do not include complete protected poems or long quotations. Teacher selects a legally accessible edition and records bibliographic data.',
    sourceKinds: ['official_FWP', 'academic_biography', 'library_catalogue', 'academic_poetry_research', 'licensed_school_edition']
  }
};

export function validateGrade11PasternakPoetryModule(module = grade11PasternakPoetryModule) {
  const errors = [];
  const required = Array.from({ length: 20 }, (_, index) => index + 1);
  const fields = module?.module?.fields ?? [];
  const numbers = fields.map((field) => field.number);
  if (!module?.manifest?.packageName) errors.push('manifest.packageName is required');
  if (module?.manifest?.grade !== 11) errors.push('module must target grade 11');
  if (module?.manifest?.durationHours !== 3) errors.push('normative duration must be 3 hours');
  if (module?.manifest?.normativeMinimum?.poems !== 3) errors.push('minimum must include at least three poems');
  if (module?.normativeBasis?.planning?.code !== '2.18') errors.push('planning element 2.18 is required');
  if (module?.normativeBasis?.codifier?.code !== '2.18') errors.push('codifier element 2.18 is required');
  if (module?.normativeBasis?.planning?.printedPage !== 82) errors.push('planning printed page must be 82');
  if (module?.normativeBasis?.codifier?.printedPage !== 125) errors.push('codifier printed page must be 125');
  if (module?.normativeBasis?.planning?.hours !== 3) errors.push('planning hours must be 3');
  if ((module?.normativeBasis?.planning?.examples?.length ?? 0) < 3) errors.push('at least three example poems should be listed');
  if (fields.length !== 20 || required.some((number) => !numbers.includes(number))) errors.push('all 20 methodic fields numbered 1–20 are required');
  if (fields.some((field) => !field.name?.trim() || !field.content?.trim())) errors.push('every methodic field must have a name and content');
  if ((module?.lessons?.length ?? 0) !== 3) errors.push('three lesson plans are required for the three-hour block');
  if (module?.lessons?.some((lesson) => lesson.durationMinutes !== 60 || lesson.phases.reduce((sum, phase) => sum + phase.minutes, 0) !== 60)) errors.push('each lesson must account for 60 minutes');
  if ((module?.diagnostics?.length ?? 0) < 5) errors.push('at least five diagnostic actions are required');
  if (module?.diagnostics?.some((item) => !item.id || !item.skillId || !item.prompt || !item.evidence)) errors.push('each diagnostic item needs id, skillId, prompt and evidence');
  if (!module?.rightsAndSources?.policy?.includes('Do not include complete protected poems')) errors.push('copyright-safe poetry policy is required');
  return { valid: errors.length === 0, errors };
}

export default grade11PasternakPoetryModule;
