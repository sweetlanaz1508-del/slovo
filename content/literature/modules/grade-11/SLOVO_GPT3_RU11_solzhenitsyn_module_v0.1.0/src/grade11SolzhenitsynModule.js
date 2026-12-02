export const grade11SolzhenitsynModule = {
  manifest: {
    packageName: 'SLOVO_GPT3_RU11_solzhenitsyn_module',
    version: '0.1.0',
    developer: 'GPT-3',
    grade: 11,
    subject: 'literature',
    level: 'basic',
    normativeElement: '2.19',
    planningElement: '2.19',
    durationHours: 2,
    status: 'DRAFT / IN_REVIEW',
    moduleId: 'PROPOSED.LIT11.SOLZHENITSYN.HISTORY_AND_TESTIMONY',
    normativeWorks: [
      'А.И. Солженицын «Один день Ивана Денисовича»',
      'А.И. Солженицын «Архипелаг ГУЛАГ» (фрагменты книги по выбору)'
    ],
    codifierExampleFragment: '«Поэзия под плитой, правда под камнем»',
    skillIds: [
      'PROPOSED.LIT11.SOLZHENITSYN.AUTOBIOGRAPHICAL_NARRATIVE',
      'PROPOSED.LIT11.SOLZHENITSYN.CAMP_THEME',
      'PROPOSED.LIT11.SOLZHENITSYN.HISTORICAL_CONTEXT',
      'PROPOSED.LIT11.SOLZHENITSYN.TESTIMONY_AND_ART',
      'PROPOSED.LIT11.SOLZHENITSYN.NARRATIVE_FORM',
      'PROPOSED.LIT11.SOLZHENITSYN.SOURCE_EVALUATION',
      'LIT.INFERENCE.JUSTIFY',
      'LIT.EVIDENCE.EXPLAIN',
      'META.SOURCE.CORROBORATE'
    ],
    copyrightPolicy: 'Do not embed complete protected works or long excerpts. Teacher selects legally accessible editions and records bibliographic metadata.'
  },

  normativeBasis: {
    sourceTitle: 'Федеральная рабочая программа СОО «Литература», базовый уровень, 10–11 классы',
    year: 2025,
    officialUrl: 'https://edsoo.ru/wp-content/uploads/2025/07/2025_soo_frp_literatura_10_11_baz.pdf',
    grade: 11,
    planning: {
      code: '2.19',
      printedPage: 83,
      hours: 2,
      exactRequirement: 'А.И. Солженицын. Произведения «Один день Ивана Денисовича», «Архипелаг ГУЛАГ» (фрагменты книги по выбору).',
      contentFocus: [
        'основные этапы жизни и творчества А.И. Солженицына',
        'автобиографизм прозы писателя',
        'своеобразие раскрытия лагерной темы',
        '«Один день Ивана Денисовича»: творческая судьба произведения',
        'человек и история страны в контексте трагической эпохи в «Архипелаге ГУЛАГ»'
      ]
    },
    codifier: {
      code: '2.19',
      printedPage: 125,
      exactRequirement: 'А.И. Солженицын. Произведения «Один день Ивана Денисовича», «Архипелаг ГУЛАГ» (фрагменты книги по выбору).',
      exampleFragment: '«Поэзия под плитой, правда под камнем»'
    },
    distinction: 'Thematic planning and codifier are stored separately, even when the printed element number matches. The programme does not set a fixed numeric minimum for the selected Gulag Archipelago fragments.',
    subjectResultsMapping: {
      status: 'working mapping; exact result-code linkage requires line-by-line verification',
      actions: [
        'historical-cultural interpretation with text-based evidence',
        'characterization of plot, narrator, characters, problems and language',
        'comparison of works or fragments',
        'source work and historical-cultural commentary',
        'argumentative oral and written responses'
      ]
    },
    normativeBoundary: 'The FWP names the two works and allows choice of fragments from The Gulag Archipelago; it does not define a numeric quota of fragments. Lesson plans, diagnostic actions and assessment descriptors are SLOVO author decisions.'
  },

  module: {
    id: 'PROPOSED.LIT11.SOLZHENITSYN.HISTORY_AND_TESTIMONY',
    title: 'А.И. Солженицын: человек и история, автобиографизм, лагерная тема и художественное свидетельство',
    status: 'DRAFT / IN_REVIEW',
    fields: [
      { number: 1, name: 'Название и идентичность темы', content: 'Анализ названных в ФРП произведений А.И. Солженицына: «Один день Ивана Денисовича» и фрагментов «Архипелага ГУЛАГ» по выбору. Внутренний ID `PROPOSED.LIT11.SOLZHENITSYN.HISTORY_AND_TESTIMONY` остаётся кандидатом до сверки с общей библиотекой.' },
      { number: 2, name: 'Возрастные особенности и место темы в программе', content: '11 класс, базовый уровень, элемент 2.19, два часа. Тема требует исторической и этической точности, а также умения читать текст в родо-жанровом и историко-культурном контексте. Ученик должен различать художественную организацию повествования, авторское свидетельство, биографический факт и внешнее документальное подтверждение. Личные семейные истории и травматические переживания не являются материалом оценки.' },
      { number: 3, name: 'Планируемые предметные результаты', content: 'Ученик характеризует сюжет, героя, повествовательную организацию, проблематику и идейно-эмоциональное содержание; объясняет художественную функцию деталей и языковых решений; раскрывает автобиографический контекст без отождествления автора с каждым персонажем; сопоставляет «Один день Ивана Денисовича» и выбранные фрагменты «Архипелага ГУЛАГ»; проверяет внешние исторические и библиографические сведения по источникам; формулирует доказательный устный или письменный ответ. Точные коды предметных результатов требуют отдельной построчной проверки.' },
      { number: 4, name: 'Навыки и микронавыки', content: 'PROPOSED.LIT11.SOLZHENITSYN.AUTOBIOGRAPHICAL_NARRATIVE: различать автора, повествователя и героя и корректно работать с автобиографическим контекстом. PROPOSED.LIT11.SOLZHENITSYN.CAMP_THEME: анализировать способы изображения лагерной темы и повседневного опыта. PROPOSED.LIT11.SOLZHENITSYN.HISTORICAL_CONTEXT: соотносить текст с проверяемым контекстом. PROPOSED.LIT11.SOLZHENITSYN.TESTIMONY_AND_ART: различать свидетельство, документальную форму и художественное решение. PROPOSED.LIT11.SOLZHENITSYN.NARRATIVE_FORM: анализировать композицию, хронотоп, детали и язык. PROPOSED.LIT11.SOLZHENITSYN.SOURCE_EVALUATION: оценивать происхождение и пределы источника. Используются стабильные LIT.INFERENCE.JUSTIFY, LIT.EVIDENCE.EXPLAIN и META.SOURCE.CORROBORATE.' },
      { number: 5, name: 'Предварительные знания', content: 'Базовое представление о Великой Отечественной войне, советской истории и репрессивной системе XX века; умение читать прозу, выделять сюжет и персонажа, формулировать тезис и подтверждать его текстом; начальное представление о повествователе, автобиографизме, документальном и художественном способах изображения. Диагностика проверяет фактическую готовность и не предполагает её автоматически сформированной.' },
      { number: 6, name: 'Входная диагностика', content: 'Шесть действий на коротком, правомерно доступном фрагменте: (1) определить ситуацию и временной план; (2) отделить повествователя/героя от биографического автора; (3) объяснить функцию одной бытовой детали или композиционного решения; (4) сформулировать проблему и подтвердить её цитатой; (5) отличить утверждение текста от внешнего исторического факта и подобрать источник; (6) сопоставить способ повествования в двух фрагментах или текстах. Диагностика не требует личных историй ученика.' },
      { number: 7, name: 'Интерпретация результатов диагностики', content: 'Раздельно фиксируются: временная и повествовательная ориентировка; различение автора/повествователя/героя; анализ детали и композиции; понимание проблемы; источниковая точность; сопоставление; доказательность. Биографическое отождествление без текстового основания показывает трудность разграничения автора и героя; принятие любого повествовательного высказывания за архивный документ — недостаток источниковой критики; общий моральный вывод без анализа деталей — дефицит close reading.' },
      { number: 8, name: 'Пошаговое объяснение', content: 'Шаг 1: установить произведение, издание, жанровую характеристику и место фрагмента. Шаг 2: определить точку зрения и повествовательную дистанцию. Шаг 3: восстановить временную и пространственную ситуацию. Шаг 4: проследить действие, выбор героя и условия, которые ограничивают его возможности. Шаг 5: разобрать детали, речь и композицию как художественные решения. Шаг 6: сформулировать проблему лагерной темы, достоинства и повседневности человека. Шаг 7: отделить художественный текст от внешнего исторического утверждения. Шаг 8: проверить внешний факт по источнику. Шаг 9: сопоставить тексты или фрагменты и сформулировать доказательный вывод.' },
      { number: 9, name: 'Алгоритм выполнения', content: 'ТЕКСТ/ИЗДАНИЕ → ПОВЕСТВОВАТЕЛЬНАЯ ПОЗИЦИЯ → ВРЕМЯ/ПРОСТРАНСТВО → СИТУАЦИЯ И ДЕЙСТВИЕ → ГЕРОЙ/ВЫБОР → ХУДОЖЕСТВЕННАЯ ДЕТАЛЬ И ЯЗЫК → ПРОБЛЕМА → СОПОСТАВЛЕНИЕ → ВНЕШНИЙ ФАКТ И ИСТОЧНИК → ДОКАЗАТЕЛЬНЫЙ ВЫВОД. Источниковая проверка выполняется отдельно от интерпретации.' },
      { number: 10, name: 'Упражнения от простого к сложному', content: 'Уровень A: временная линия и карта пространства короткого фрагмента. Уровень B: определить точку зрения и разделить автора, повествователя, героя. Уровень C: объяснить художественную функцию бытовой детали или повтора. Уровень D: разобрать, как текст раскрывает лагерную тему и повседневный опыт. Уровень E: сопоставить фрагменты «Одного дня Ивана Денисовича» и «Архипелага ГУЛАГ», не сводя их к одному жанру или функции. Уровень F: короткое исследование внешнего факта и его источника.' },
      { number: 11, name: 'Самостоятельное применение', content: 'Ученик готовит аналитический ответ по выбранному фрагменту: тезис о человеке и истории, 2–3 текстовых доказательства, объяснение художественной функции и короткий контекстный комментарий с указанием источника. В ответе отдельно отмечает, какие выводы исходят из художественного текста, а какие подтверждены внешними документами или справочными материалами.' },
      { number: 12, name: 'Перенос навыка', content: 'Перенести алгоритм на новый фрагмент произведения, который не разбирался вместе с учителем, либо на иной источник о той же исторической эпохе. Ученик самостоятельно разграничивает тип источника, его автора/происхождение, утверждение и пределы подтверждения. Альтернативные интерпретации принимаются при наличии текстовых и источниковых оснований.' },
      { number: 13, name: 'Типичные ошибки и причины', content: 'Полное отождествление автора с героем; принятие художественного текста за архивный документ без проверки; противоположная ошибка — игнорирование свидетельского и исторического контекста; общий пересказ лагерных условий вместо анализа формы; моральный приговор персонажу без учёта обстоятельств; цитирование вне контекста; использование вторичного источника как единственного подтверждения сложного факта; произвольное обобщение судьбы одного персонажа на всех людей эпохи.' },
      { number: 14, name: 'Педагогическая коррекция', content: 'При смешении автора/повествователя/героя — карточка трёх уровней и конкретных текстовых признаков. При документальной путанице — таблица «фрагмент произведения / внешний источник / что подтверждает / чего не подтверждает». При пересказе — схема «деталь → художественная функция → проблема». При слабом контексте — временная линия с проверяемыми ссылками. При неподтверждённых обобщениях — возвращение к масштабу конкретного эпизода и границам источника.' },
      { number: 15, name: 'Критерии освоения', content: 'Ученик корректно определяет повествовательную позицию; объясняет роль детали, композиции и языка; анализирует героя и проблему; различает художественный текст, свидетельство и внешний документ; сопоставляет два типа текста; подтверждает вывод цитатой и источником. Оцениваются отдельно интерпретация, источниковая точность и письменная аргументация. Пороговые баллы — авторское решение SLOVO и требуют апробации.' },
      { number: 16, name: 'Повторная диагностика', content: 'Параллельный вариант на новом фрагменте или дополнительной выдержке из выбранного раздела «Архипелага ГУЛАГ». Повторно проверяются различение источников, художественная функция детали и перенос интерпретационного алгоритма. Объём и сложность текста подбираются с учётом правомерности использования и возрастной уместности.' },
      { number: 17, name: 'Индивидуальный образовательный маршрут', content: 'Маршрут A — ориентировка во времени, пространстве и повествовательной позиции. Маршрут B — различение автора, повествователя и героя. Маршрут C — анализ детали, композиции и лагерной темы. Маршрут D — работа с внешними источниками и границами подтверждения. Маршрут E — сопоставление произведений и самостоятельный аналитический ответ. Продвинутый маршрут — мини-исследование истории публикации и рецепции текста по разным типам источников.' },
      { number: 18, name: 'Комментарии учителю', content: 'Нормативный блок — два часа. Программа называет «Один день Ивана Денисовича» и «Архипелаг ГУЛАГ» (фрагменты по выбору); не придумывать неустановленное количество фрагментов. Обеспечить корректный, проверяемый исторический контекст. Не требовать от учеников семейных свидетельств, публичного рассказа о травме или личной политической декларации. Обсуждать текст и источники, а не оценивать личный опыт ученика.' },
      { number: 19, name: 'Материалы ученику', content: 'Карточка «автор — повествователь — герой»; карта времени и пространства; схема «деталь → функция → проблема»; таблица сравнения художественного текста и внешнего источника; чек-лист источниковой проверки; план аналитического ответа с цитатой и контекстным комментарием. Полные тексты произведений в архив не включены.' },
      { number: 20, name: 'Источники и нормативные основания', content: 'ФРП СОО «Литература», базовый уровень, 10–11 классы, 2025: тематический план, элемент 2.19, печатная стр. 83, 2 часа; кодификатор, элемент 2.19, печатная стр. 125. Официальный PDF: https://edsoo.ru/wp-content/uploads/2025/07/2025_soo_frp_literatura_10_11_baz.pdf. Пример выбранного фрагмента в кодификаторе: «Поэзия под плитой, правда под камнем». Диагностика, алгоритмы и рубрики — авторские решения SLOVO.' }
    ]
  },

  lessons: [
    {
      number: 1,
      durationMinutes: 60,
      focus: '«Один день Ивана Денисовича»: повествование, время, герой и лагерная повседневность',
      phases: [
        { minutes: 8, title: 'Вход и настройка', action: 'Уточнить контекст, жанровую и повествовательную рамку; договориться об аналитической дистанции.' },
        { minutes: 12, title: 'Автор, повествователь, герой', action: 'Разделить биографическое лицо, повествовательную позицию и персонажа; отметить границы автобиографического прочтения.' },
        { minutes: 18, title: 'Время, пространство и устройство дня', action: 'Проследить композицию дня, хронотоп, ограничения и решения героя.' },
        { minutes: 14, title: 'Деталь и художественная функция', action: 'Разобрать, как бытовая/предметная деталь формирует смысл и раскрывает лагерную тему.' },
        { minutes: 8, title: 'Выход', action: 'Сформулировать тезис о человеке и истории с текстовой опорой.' }
      ]
    },
    {
      number: 2,
      durationMinutes: 60,
      focus: '«Архипелаг ГУЛАГ»: фрагмент, источник и человек в истории',
      phases: [
        { minutes: 8, title: 'Вход и актуализация', action: 'Восстановить различия между художественным повествованием, свидетельством и внешним историческим источником.' },
        { minutes: 15, title: 'Работа с выбранным фрагментом', action: 'Определить тему, повествовательную позицию, проблему и ключевые текстовые детали.' },
        { minutes: 15, title: 'Историко-культурный комментарий', action: 'Проверить одно внешнее утверждение, установить происхождение источника и предел подтверждения.' },
        { minutes: 12, title: 'Сопоставление двух произведений', action: 'Сопоставить масштаб повествования, художественные средства и способы осмысления человека и истории.' },
        { minutes: 10, title: 'Выходная диагностика', action: 'Написать краткий доказательный ответ, отделив текстовые основания от внешнего факта.' }
      ]
    }
  ],

  diagnostics: [
    {
      id: 'DIAG.LIT11.SOLZHENITSYN.01',
      skillId: 'PROPOSED.LIT11.SOLZHENITSYN.AUTOBIOGRAPHICAL_NARRATIVE',
      stage: 'orientation',
      prompt: 'Определи, кто рассказывает о событии и как повествовательная позиция соотносится с героем. Не отождествляй эти уровни без текстового основания.',
      evidence: 'Схема «автор — повествователь — герой» с двумя текстовыми признаками.',
      scoring: ['разграничение уровней', 'точность текстовых признаков', 'осторожность вывода']
    },
    {
      id: 'DIAG.LIT11.SOLZHENITSYN.02',
      skillId: 'PROPOSED.LIT11.SOLZHENITSYN.NARRATIVE_FORM',
      stage: 'narrative_analysis',
      prompt: 'Объясни, как композиция фрагмента, временная организация или бытовая деталь раскрывает условия жизни и внутренний выбор героя.',
      evidence: 'Связка «приём/деталь — художественная функция — проблема».',
      scoring: ['точность наблюдения', 'функциональный анализ', 'доказательность']
    },
    {
      id: 'DIAG.LIT11.SOLZHENITSYN.03',
      skillId: 'PROPOSED.LIT11.SOLZHENITSYN.CAMP_THEME',
      stage: 'problem_interpretation',
      prompt: 'Сформулируй, как выбранный фрагмент раскрывает лагерную тему и опыт человека в исторических обстоятельствах. Подтверди ответ деталями текста.',
      evidence: 'Проблемный тезис и два релевантных текстовых основания.',
      scoring: ['точность проблемы', 'масштаб вывода', 'текстовая опора']
    },
    {
      id: 'DIAG.LIT11.SOLZHENITSYN.04',
      skillId: 'META.SOURCE.CORROBORATE',
      stage: 'source_verification',
      prompt: 'Проверь одно внешнее утверждение об авторе, публикации или историческом контексте. Укажи источник и обозначь предел того, что он подтверждает.',
      evidence: 'Библиографическая запись и пояснение границ подтверждения.',
      scoring: ['происхождение', 'релевантность', 'корректная граница вывода']
    },
    {
      id: 'DIAG.LIT11.SOLZHENITSYN.05',
      skillId: 'PROPOSED.LIT11.SOLZHENITSYN.TESTIMONY_AND_ART',
      stage: 'comparison',
      prompt: 'Сопоставь фрагмент «Одного дня Ивана Денисовича» с выбранным фрагментом «Архипелага ГУЛАГ»: чем различаются повествовательная задача, масштаб и художественная организация?',
      evidence: 'Сравнительная таблица с одним сходством, двумя различиями и текстовыми доказательствами.',
      scoring: ['точность сравнения', 'учёт жанровой/повествовательной формы', 'доказательность']
    },
    {
      id: 'DIAG.LIT11.SOLZHENITSYN.06',
      skillId: 'LIT.EVIDENCE.EXPLAIN',
      stage: 'transfer',
      prompt: 'На новом фрагменте сформулируй тезис о человеке и истории, приведи текстовое доказательство и отдельно укажи, какой внешний факт требует проверки.',
      evidence: 'Краткий аналитический ответ с двумя типами основания: текст и внешний источник/вопрос к источнику.',
      scoring: ['самостоятельность', 'различение основания', 'обоснованный вывод']
    }
  ],

  assessment: {
    dimensions: ['narrative_position', 'plot_and_character', 'camp_theme', 'artistic_detail_and_language', 'source_accuracy', 'comparison', 'textual_argument'],
    rule: 'Separate literary interpretation, historical-context knowledge, and source criticism. A historical fact cannot substitute for close reading; an artistic representation is not automatically an archival record.',
    weighting: 'No fixed normative percentages. Criteria weights and thresholds require subject review and piloting.'
  },

  learnerSafety: {
    doNotRequire: [
      'personal or family testimony about repression, imprisonment or trauma',
      'public disclosure of family loss or political persecution',
      'a prescribed personal political statement',
      'agreement with one imposed emotional interpretation'
    ],
    do: [
      'keep analysis anchored in the text and verified sources',
      'allow analytical distance and private written reflection',
      'distinguish literary evidence from archival or historical evidence',
      'avoid projecting the experience of one character onto every person of the era'
    ]
  },

  rightsAndSources: {
    rightsStatus: 'unknown_until_edition_review',
    policy: 'Do not embed complete protected works or long excerpts. Teacher selects a legally accessible edition and records its bibliographic metadata.',
    sourceKinds: ['official_FWP', 'licensed_edition', 'library_catalogue', 'academic_biography', 'archival_or_documentary_source_with_verified_provenance', 'academic_research']
  }
};

export function validateGrade11SolzhenitsynModule(module = grade11SolzhenitsynModule) {
  const errors = [];
  const required = Array.from({ length: 20 }, (_, index) => index + 1);
  const fields = module?.module?.fields ?? [];
  const numbers = fields.map((field) => field.number);
  if (!module?.manifest?.packageName) errors.push('manifest.packageName is required');
  if (module?.manifest?.grade !== 11) errors.push('module must target grade 11');
  if (module?.manifest?.durationHours !== 2) errors.push('normative duration must be 2 hours');
  if (module?.normativeBasis?.planning?.code !== '2.19') errors.push('planning element 2.19 is required');
  if (module?.normativeBasis?.codifier?.code !== '2.19') errors.push('codifier element 2.19 is required');
  if (module?.normativeBasis?.planning?.printedPage !== 83) errors.push('planning printed page must be 83');
  if (module?.normativeBasis?.codifier?.printedPage !== 125) errors.push('codifier printed page must be 125');
  if (module?.normativeBasis?.planning?.hours !== 2) errors.push('planning hours must be 2');
  if ((module?.manifest?.normativeWorks?.length ?? 0) !== 2) errors.push('both named normative works must be represented');
  if (fields.length !== 20 || required.some((number) => !numbers.includes(number))) errors.push('all 20 methodic fields numbered 1–20 are required');
  if (fields.some((field) => !field.name?.trim() || !field.content?.trim())) errors.push('every methodic field must have a name and content');
  if ((module?.lessons?.length ?? 0) !== 2) errors.push('two lesson plans are required');
  if (module?.lessons?.some((lesson) => lesson.durationMinutes !== 60 || lesson.phases.reduce((sum, phase) => sum + phase.minutes, 0) !== 60)) errors.push('each lesson must account for 60 minutes');
  if ((module?.diagnostics?.length ?? 0) < 5) errors.push('at least five diagnostic actions are required');
  if (module?.diagnostics?.some((item) => !item.id || !item.skillId || !item.prompt || !item.evidence)) errors.push('each diagnostic item needs id, skillId, prompt and evidence');
  if (!module?.rightsAndSources?.policy?.includes('Do not embed complete protected works')) errors.push('copyright-safe text policy is required');
  if (!module?.learnerSafety?.doNotRequire?.some((item) => item.includes('family testimony'))) errors.push('trauma-aware learner safeguard is required');
  return { valid: errors.length === 0, errors };
}

export default grade11SolzhenitsynModule;
