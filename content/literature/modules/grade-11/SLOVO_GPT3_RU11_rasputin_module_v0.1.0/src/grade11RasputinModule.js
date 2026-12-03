export const grade11RasputinModule = {
  manifest: {
    packageName: 'SLOVO_GPT3_RU11_rasputin_module',
    version: '0.1.0',
    developer: 'GPT-3',
    grade: 11,
    subject: 'literature',
    level: 'basic',
    normativeElement: '2.21',
    planningElement: '2.21',
    durationHours: 2,
    status: 'DRAFT / IN_REVIEW',
    moduleId: 'PROPOSED.LIT11.RASPUTIN.MEMORY_VILLAGE_AND_ECO_ETHICS',
    normativeWorks: ['В.Г. Распутин. Рассказы и повести (одно произведение по выбору)'],
    exampleWorks: ['Живи и помни', 'Прощание с Матерой'],
    minimumWorkCount: 1,
    skillIds: [
      'PROPOSED.LIT11.RASPUTIN.VILLAGE_SPACE',
      'PROPOSED.LIT11.RASPUTIN.MEMORY_AND_GENERATIONS',
      'PROPOSED.LIT11.RASPUTIN.MORAL_AND_ECOLOGICAL_CONFLICT',
      'PROPOSED.LIT11.RASPUTIN.NARRATIVE_AND_CHARACTER',
      'PROPOSED.LIT11.RASPUTIN.HISTORICAL_CULTURAL_CONTEXT',
      'LIT.INFERENCE.JUSTIFY',
      'LIT.EVIDENCE.EXPLAIN'
    ],
    copyrightPolicy: 'Do not embed complete protected works or long excerpts. Teacher selects legally accessible editions and records bibliographic metadata.'
  },

  normativeBasis: {
    sourceTitle: 'Федеральная рабочая программа СОО «Литература», базовый уровень, 10–11 классы',
    year: 2025,
    officialUrl: 'https://edsoo.ru/wp-content/uploads/2025/07/2025_soo_frp_literatura_10_11_baz.pdf',
    grade: 11,
    planning: {
      code: '2.21',
      printedPage: 87,
      hours: 2,
      exactRequirement: 'В.Г. Распутин. Рассказы и повести (не менее одного произведения по выбору).',
      contentFocus: [
        'страницы жизни и творчества В.Г. Распутина',
        'изображение патриархальной русской деревни',
        'тема памяти и преемственности поколений',
        'взаимосвязь нравственных и экологических проблем в произведениях В.Г. Распутина'
      ],
      exampleWorks: ['Живи и помни', 'Прощание с Матерой']
    },
    codifier: {
      code: '2.21',
      printedPage: 125,
      exactRequirement: 'В.Г. Распутин. Рассказы и повести (одно произведение по выбору).',
      exampleWorks: ['Живи и помни', 'Прощание с Матерой']
    },
    distinction: 'The thematic planning and codifier are recorded separately. One work is selected by choice; the two titles named in the programme are examples, not a mandatory pair.',
    subjectResultsMapping: {
      status: 'working mapping; exact subject-result code linkage requires line-by-line verification',
      actions: [
        'expressive reading and personal response',
        'research and summary of verified biographical and work-creation information',
        'lexical and historical-cultural commentary',
        'analysis of genre, plot, characters, problems, idea and emotional content',
        'interpretation of memory, continuity, moral and ecological problems where textually supported',
        'argumentative oral or written response and discussion'
      ]
    },
    normativeBoundary: 'The FWP requires at least one story or novella by V.G. Rasputin selected by choice. «Живи и помни» and «Прощание с Матерой» are examples, not a mandatory pair. Lesson plans, diagnostic tasks and rubrics are SLOVO author decisions.'
  },

  module: {
    id: 'PROPOSED.LIT11.RASPUTIN.MEMORY_VILLAGE_AND_ECO_ETHICS',
    title: 'В.Г. Распутин: память, преемственность поколений, деревенское пространство и нравственно-экологический конфликт',
    status: 'DRAFT / IN_REVIEW',
    fields: [
      { number: 1, name: 'Название и идентичность темы', content: 'Анализ одного рассказа или повести В.Г. Распутина по выбору. Кандидат ID `PROPOSED.LIT11.RASPUTIN.MEMORY_VILLAGE_AND_ECO_ETHICS` не зарегистрирован до сверки с общей библиотекой навыков.' },
      { number: 2, name: 'Возрастные особенности и место темы в программе', content: '11 класс, базовый уровень, элемент 2.21, два часа. Ученик рассматривает художественное пространство деревни, память и межпоколенческую связь, нравственные решения персонажей и отношение к природной среде. Нельзя автоматически приписывать каждому выбранному произведению одинаковую модель конфликта: предмет анализа определяется конкретным текстом.' },
      { number: 3, name: 'Планируемые предметные результаты', content: 'Ученик выразительно читает и формулирует личностный отклик; характеризует повествовательную позицию, сюжет, героев, проблематику и идейно-эмоциональное содержание; объясняет роль деревенского пространства, памяти и преемственности поколений; анализирует нравственные решения персонажей и связь этих решений с природной/социальной средой там, где она задана текстом; сопоставляет детали и точки зрения; создаёт доказательный устный или письменный ответ. Точная привязка к кодам предметных результатов требует построчной проверки.' },
      { number: 4, name: 'Навыки и микронавыки', content: 'PROPOSED.LIT11.RASPUTIN.VILLAGE_SPACE — анализировать пространство деревни как элемент художественного мира. PROPOSED.LIT11.RASPUTIN.MEMORY_AND_GENERATIONS — выявлять функции памяти, традиции и межпоколенческих связей. PROPOSED.LIT11.RASPUTIN.MORAL_AND_ECOLOGICAL_CONFLICT — анализировать связь нравственного выбора и отношения к природной/обитаемой среде, не подменяя анализ общей экологической формулой. PROPOSED.LIT11.RASPUTIN.NARRATIVE_AND_CHARACTER — анализировать повествование и героев. PROPOSED.LIT11.RASPUTIN.HISTORICAL_CULTURAL_CONTEXT — проверять контекст и историю создания. Используются стабильные LIT.INFERENCE.JUSTIFY и LIT.EVIDENCE.EXPLAIN.' },
      { number: 5, name: 'Предварительные знания', content: 'Умение читать прозу, устанавливать сюжет и конфликт, характеризовать героя, выделять художественную деталь и подтверждать интерпретацию текстом; базовое представление о повествователе, художественном пространстве и историко-культурном комментарии. Диагностика проверяет фактическое наличие предпосылок.' },
      { number: 6, name: 'Входная диагностика', content: 'Шесть действий на коротком, законно доступном фрагменте: (1) определить место и время действия; (2) выделить деталь пространства и её возможную функцию; (3) найти текстовый признак памяти или межпоколенческой связи; (4) сформулировать нравственный выбор и его последствия; (5) установить, как природная/обитаемая среда связана с конфликтом, либо обосновать, что прямой связи в данном фрагменте не видно; (6) подтвердить тезис двумя текстовыми свидетельствами.' },
      { number: 7, name: 'Интерпретация результатов диагностики', content: 'Раздельно фиксируются пространственная ориентировка, анализ детали, понимание временных слоёв и памяти, характеристика героя, анализ нравственного выбора, связь с природной средой, доказательность. Риск ошибки: объявлять природу «символом» без признаков; идеализировать прошлое; оценивать персонажа без контекста; подменять литературное исследование историко-экологическим докладом; сводить память к перечню дат или традиций.' },
      { number: 8, name: 'Пошаговое объяснение', content: 'Шаг 1: установить произведение, жанр, время и место действия. Шаг 2: определить повествовательную позицию и временную организацию. Шаг 3: отметить элементы деревенского пространства и среды. Шаг 4: выяснить, что и как персонажи помнят, какие поколения и ценности связаны. Шаг 5: восстановить конфликт и конкретный нравственный выбор. Шаг 6: проследить последствия для людей, сообщества и природной/обитаемой среды. Шаг 7: объяснить функцию детали, символа или контраста только при наличии текстовых оснований. Шаг 8: сформулировать вывод с доказательствами и при необходимости добавить проверенный контекст.' },
      { number: 9, name: 'Алгоритм выполнения', content: 'ПРОИЗВЕДЕНИЕ/ФРАГМЕНТ → ПОВЕСТВОВАТЕЛЬ И ВРЕМЯ → ПРОСТРАНСТВО → ПАМЯТЬ/ПОКОЛЕНИЯ → КОНФЛИКТ → НРАВСТВЕННЫЙ ВЫБОР → ПОСЛЕДСТВИЯ ДЛЯ ЧЕЛОВЕКА И СРЕДЫ → ХУДОЖЕСТВЕННАЯ ДЕТАЛЬ → ДОКАЗАТЕЛЬНЫЙ ВЫВОД. Не объявлять нравственно-экологическую связь обязательной для каждого эпизода: показать её наличие или текстово обоснованное отсутствие.' },
      { number: 10, name: 'Упражнения от простого к сложному', content: 'Уровень A: обозначить время и место эпизода. Уровень B: выбрать пространственную деталь и объяснить её функцию. Уровень C: определить, как проявляется память персонажа или общины. Уровень D: восстановить нравственный выбор и последствия. Уровень E: объяснить связь между решением человека и состоянием природной/обитаемой среды, если это поддержано текстом. Уровень F: написать целостный комментарий к одному произведению с двумя-тремя текстовыми доказательствами.' },
      { number: 11, name: 'Самостоятельное применение', content: 'Ученик составляет аналитический ответ: тезис о памяти, преемственности или нравственном конфликте; два-три текстовых доказательства; объяснение роли пространства/детали; вывод о связи личности, сообщества и среды, если она действительно раскрыта в произведении. Не использовать общие фразы вместо анализа художественной формы.' },
      { number: 12, name: 'Перенос навыка', content: 'Применить алгоритм к другому фрагменту выбранного произведения или к незнакомому тексту о памяти, месте и нравственном выборе. Ученик самостоятельно устанавливает, какие понятия помогают анализу, а какие не подходят к новому тексту; не переносит заранее готовую схему экологического конфликта на любой сюжет.' },
      { number: 13, name: 'Типичные ошибки и причины', content: 'Сводить рассказ/повесть к спору «старого и нового» без анализа; романтизировать патриархальную деревню или оценивать её однозначно; считать природный пейзаж обязательной аллегорией; превращать экологическую тему в лозунг; заменять анализ героя тезисом о «правильной традиции»; пересказывать сюжет; не учитывать повествовательную перспективу; приводить биографию автора вместо доказательства по тексту.' },
      { number: 14, name: 'Педагогическая коррекция', content: 'При пересказе — схема «деталь/эпизод → функция → проблема». При идеализации или упрощении — таблица «ценность/потеря/конфликт/последствия». При натянутой символизации — потребовать конкретные языковые и композиционные признаки. При лозунге об экологии — восстановить конкретное действие персонажа и его последствия. При слабом контексте — краткая хронология и проверяемая библиографическая справка.' },
      { number: 15, name: 'Критерии освоения', content: 'Ученик точно характеризует сюжет и героев; объясняет функцию пространства и детали; показывает, как текст организует память и межпоколенческую связь; аргументирует нравственный выбор; устанавливает или обоснованно не устанавливает нравственно-экологическую связь; подтверждает вывод текстом и пишет связный комментарий. Пороговые значения — авторское решение SLOVO, требующее предметной апробации.' },
      { number: 16, name: 'Повторная диагностика', content: 'Параллельный вариант на новом фрагменте того же произведения или на другом незнакомом тексте. Проверяются пространственная деталь, память/поколения, нравственный выбор, связь с природной средой и качество доказательства. Сравнивается самостоятельность анализа и способность корректно ограничить вывод.' },
      { number: 17, name: 'Индивидуальный образовательный маршрут', content: 'Маршрут A — сюжет и повествователь; B — художественное пространство и детали; C — память и межпоколенческие связи; D — нравственный конфликт и последствия; E — анализ нравственно-экологической проблематики; продвинутый маршрут — сравнительное исследование памяти и художественных способов изображения утраты пространства с привлечением проверяемого контекста.' },
      { number: 18, name: 'Комментарии учителю', content: 'Нормативный блок — два часа, не менее одного произведения по выбору. «Живи и помни» и «Прощание с Матерой» — примеры, а не обязательная пара. Не требовать личных семейных историй о деревне, переселении, утрате дома или экологическом конфликте. Не навязывать идеализацию деревенской жизни. Экологическую проблематику раскрывать через конкретные детали и последствия поступков, а не через общий лозунг.' },
      { number: 19, name: 'Материалы ученику', content: 'Карта художественного пространства; схема временных слоёв и памяти; таблица «поколение — память — ценность — конфликт»; карта нравственного выбора; чек-лист анализа детали и среды; план доказательного комментария.' },
      { number: 20, name: 'Источники и нормативные основания', content: 'ФРП СОО «Литература», базовый уровень, 10–11 классы, 2025: тематический план, элемент 2.21, печатная стр. 87, 2 часа; кодификатор, элемент 2.21, печатная стр. 125. Официальный PDF: https://edsoo.ru/wp-content/uploads/2025/07/2025_soo_frp_literatura_10_11_baz.pdf. Примеры произведений: «Живи и помни», «Прощание с Матерой». Диагностика, алгоритм и рубрики — авторские решения SLOVO.' }
    ]
  },

  lessons: [
    {
      number: 1,
      durationMinutes: 60,
      focus: 'В.Г. Распутин: страницы жизни и творчества, деревенское пространство и художественный мир выбранного произведения',
      phases: [
        { minutes: 8, title: 'Вход и ориентировка', action: 'Уточнить произведение, жанр, время и место действия; определить вопрос к художественному миру.' },
        { minutes: 12, title: 'Контекст и повествование', action: 'Кратко рассмотреть проверяемые биографические/публикационные сведения; определить повествовательную позицию и временные планы.' },
        { minutes: 15, title: 'Пространство и память', action: 'Проанализировать деревенское пространство, детали, память персонажей и межпоколенческие связи.' },
        { minutes: 15, title: 'Конфликт и персонаж', action: 'Восстановить ситуацию, нравственные мотивы и конфликт; показать, как пространство влияет на выбор.' },
        { minutes: 10, title: 'Выход', action: 'Сформулировать тезис о памяти или пространстве с текстовым доказательством.' }
      ]
    },
    {
      number: 2,
      durationMinutes: 60,
      focus: 'Тема памяти и преемственности поколений; связь нравственных и экологических проблем в выбранном произведении',
      phases: [
        { minutes: 8, title: 'Вход и восстановление контекста', action: 'Вернуться к ключевым эпизодам и деталям пространства.' },
        { minutes: 15, title: 'Память и поколения', action: 'Разобрать, кто и что помнит, как память передаётся и где возникают разрывы.' },
        { minutes: 15, title: 'Нравственно-экологическая связь', action: 'Проанализировать действия персонажей и последствия для среды; не навязывать связь, если конкретный фрагмент её не поддерживает.' },
        { minutes: 12, title: 'Сопоставление деталей', action: 'Сопоставить эпизоды, точки зрения и художественные детали, сформулировать интерпретацию.' },
        { minutes: 10, title: 'Выходная диагностика', action: 'Подготовить доказательный ответ о памяти, выборе и пространстве/среде.' }
      ]
    }
  ],

  diagnostics: [
    {
      id: 'DIAG.LIT11.RASPUTIN.01',
      skillId: 'PROPOSED.LIT11.RASPUTIN.VILLAGE_SPACE',
      stage: 'orientation',
      prompt: 'Определи место и время действия фрагмента. Выбери пространственную деталь и предположи её роль, не объявляя её символом без доказательства.',
      evidence: 'Краткая карта места и одна деталь с объяснением функции.',
      scoring: ['точность ориентировки', 'текстовая привязка детали', 'обоснованность функции']
    },
    {
      id: 'DIAG.LIT11.RASPUTIN.02',
      skillId: 'PROPOSED.LIT11.RASPUTIN.MEMORY_AND_GENERATIONS',
      stage: 'memory_analysis',
      prompt: 'Найди текстовый признак памяти или связи поколений. Кто является носителем памяти и как она влияет на настоящее?',
      evidence: 'Тезис о памяти с двумя текстовыми признаками.',
      scoring: ['точность наблюдения', 'понимание временных слоёв', 'доказательность']
    },
    {
      id: 'DIAG.LIT11.RASPUTIN.03',
      skillId: 'PROPOSED.LIT11.RASPUTIN.MORAL_AND_ECOLOGICAL_CONFLICT',
      stage: 'conflict_analysis',
      prompt: 'Определи нравственный выбор персонажа и его последствия. Покажи, как решение связано с природной или обитаемой средой, либо обоснуй, что в данном фрагменте прямая связь не показана.',
      evidence: 'Карта «решение — последствия для людей — последствия для среды — текстовые основания».',
      scoring: ['точность конфликта', 'корректность связи с окружающей средой', 'отсутствие лозунгового обобщения']
    },
    {
      id: 'DIAG.LIT11.RASPUTIN.04',
      skillId: 'PROPOSED.LIT11.RASPUTIN.NARRATIVE_AND_CHARACTER',
      stage: 'character_interpretation',
      prompt: 'Охарактеризуй персонажа через поступок, речь, отношение к памяти/месту и последствия выбора. Различи факт текста и собственную интерпретацию.',
      evidence: 'Характеристика с двумя текстовыми свидетельствами и выводом.',
      scoring: ['учёт контекста', 'несколько признаков', 'разграничение факта и интерпретации']
    },
    {
      id: 'DIAG.LIT11.RASPUTIN.05',
      skillId: 'PROPOSED.LIT11.RASPUTIN.HISTORICAL_CULTURAL_CONTEXT',
      stage: 'historical_cultural_commentary',
      prompt: 'Проверь одно внешнее биографическое, историческое или культурное утверждение о произведении. Укажи источник и границы того, что он подтверждает.',
      evidence: 'Библиографическая запись и короткое пояснение пределов подтверждения.',
      scoring: ['происхождение источника', 'релевантность', 'корректность вывода']
    },
    {
      id: 'DIAG.LIT11.RASPUTIN.06',
      skillId: 'LIT.INFERENCE.JUSTIFY',
      stage: 'transfer',
      prompt: 'На новом фрагменте сформулируй тезис о памяти, поколениях или нравственном выборе; приведи два доказательства и объясни функцию одной детали.',
      evidence: 'Самостоятельный аналитический ответ, не сводимый к пересказу.',
      scoring: ['перенос алгоритма', 'качество доказательств', 'обоснованный масштаб вывода']
    }
  ],

  assessment: {
    dimensions: ['historical_cultural_context', 'narrative_and_character', 'village_space', 'memory_and_generations', 'moral_choice', 'ecological_problem_if_textually_grounded', 'artistic_detail_and_language', 'textual_argument'],
    rule: 'Do not impose a prefabricated ecological allegory or idealized view of village life. Assess whether the learner can show the connection through the selected text, or appropriately limit the claim.',
    weighting: 'No normative percentage weights. Thresholds and weights are SLOVO author decisions and require subject review and piloting.'
  },

  learnerSafety: {
    doNotRequire: [
      'personal or family stories about relocation, loss of home, village life or environmental conflict',
      'public disclosure of family memories or grief',
      'agreement with an idealized or condemnatory view of rural life'
    ],
    do: [
      'keep analysis anchored in the selected work and its language',
      'allow analytical distance and private written reflection',
      'distinguish literary interpretation from biographical or historical fact',
      'avoid assuming that all learners share the same family or place-based experience'
    ]
  },

  rightsAndSources: {
    rightsStatus: 'unknown_until_edition_review',
    policy: 'Do not embed complete protected works or long excerpts. Teacher selects a legally accessible edition and records bibliographic metadata.',
    sourceKinds: ['official_FWP', 'licensed_edition', 'library_catalogue', 'academic_biography', 'historical_cultural_reference', 'academic_research']
  }
};

export function validateGrade11RasputinModule(module = grade11RasputinModule) {
  const errors = [];
  const fields = module?.module?.fields ?? [];
  const numbers = fields.map((field) => field.number);
  if (!module?.manifest?.packageName) errors.push('manifest.packageName is required');
  if (module?.manifest?.grade !== 11) errors.push('module must target grade 11');
  if (module?.manifest?.durationHours !== 2) errors.push('normative duration must be 2 hours');
  if (module?.normativeBasis?.planning?.code !== '2.21') errors.push('planning element 2.21 is required');
  if (module?.normativeBasis?.codifier?.code !== '2.21') errors.push('codifier element 2.21 is required');
  if (module?.normativeBasis?.planning?.printedPage !== 87) errors.push('planning printed page must be 87');
  if (module?.normativeBasis?.codifier?.printedPage !== 125) errors.push('codifier printed page must be 125');
  if (module?.normativeBasis?.planning?.hours !== 2) errors.push('planning hours must be 2');
  if (module?.manifest?.minimumWorkCount !== 1) errors.push('minimum work count must be one');
  if ((module?.manifest?.normativeWorks?.length ?? 0) !== 1) errors.push('one normative selectable work group must be represented');
  if (fields.length !== 20 || Array.from({ length: 20 }, (_, i) => i + 1).some((n) => !numbers.includes(n))) errors.push('all 20 methodic fields numbered 1–20 are required');
  if (fields.some((field) => !field.name?.trim() || !field.content?.trim())) errors.push('every methodic field must have a name and content');
  if ((module?.lessons?.length ?? 0) !== 2) errors.push('two lesson plans are required');
  if (module?.lessons?.some((lesson) => lesson.durationMinutes !== 60 || lesson.phases.reduce((sum, phase) => sum + phase.minutes, 0) !== 60)) errors.push('each lesson must account for 60 minutes');
  if ((module?.diagnostics?.length ?? 0) !== 6) errors.push('six diagnostic actions are required');
  if (module?.diagnostics?.some((item) => !item.id || !item.skillId || !item.prompt || !item.evidence)) errors.push('each diagnostic item needs id, skillId, prompt and evidence');
  if (!module?.manifest?.skillIds?.every((id) => id.startsWith('PROPOSED.') || ['LIT.INFERENCE.JUSTIFY', 'LIT.EVIDENCE.EXPLAIN'].includes(id))) errors.push('new skill IDs must remain proposed until registered');
  if (!module?.rightsAndSources?.policy?.includes('Do not embed complete protected works')) errors.push('copyright-safe text policy is required');
  if (!module?.learnerSafety?.doNotRequire?.some((item) => item.includes('personal or family stories'))) errors.push('learner-safety safeguards are required');
  return { valid: errors.length === 0, errors };
}

export default grade11RasputinModule;
