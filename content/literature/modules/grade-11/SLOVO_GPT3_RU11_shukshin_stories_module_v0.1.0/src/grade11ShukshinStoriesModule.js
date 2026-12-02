export const grade11ShukshinStoriesModule = {
  manifest: {
    packageName: 'SLOVO_GPT3_RU11_shukshin_stories_module',
    version: '0.1.0',
    developer: 'GPT-3',
    grade: 11,
    subject: 'literature',
    level: 'basic',
    normativeElement: '2.20',
    planningElement: '2.20',
    durationHours: 2,
    status: 'DRAFT / IN_REVIEW',
    moduleId: 'PROPOSED.LIT11.SHUKSHIN.MORAL_QUEST_AND_CHARACTER',
    normativeWorks: ['В.М. Шукшин. Рассказы (не менее двух по выбору)'],
    exampleWorks: ['Срезал', 'Обида', 'Микроскоп', 'Мастер', 'Крепкий мужик', 'Сапожки'],
    minimumWorkCount: 2,
    skillIds: [
      'PROPOSED.LIT11.SHUKSHIN.NARRATIVE_VOICE_AND_SPEECH',
      'PROPOSED.LIT11.SHUKSHIN.MORAL_CHOICE',
      'PROPOSED.LIT11.SHUKSHIN.CHARACTER_AND_ECCENTRICITY',
      'PROPOSED.LIT11.SHUKSHIN.COMIC_AND_IRONY',
      'PROPOSED.LIT11.SHUKSHIN.STORY_COMPARISON',
      'LIT.INFERENCE.JUSTIFY',
      'LIT.EVIDENCE.EXPLAIN'
    ],
    copyrightPolicy: 'Do not embed complete protected stories or long excerpts. Teacher selects legally accessible editions and records bibliographic metadata.'
  },

  normativeBasis: {
    sourceTitle: 'Федеральная рабочая программа СОО «Литература», базовый уровень, 10–11 классы',
    year: 2025,
    officialUrl: 'https://edsoo.ru/wp-content/uploads/2025/07/2025_soo_frp_literatura_10_11_baz.pdf',
    grade: 11,
    planning: {
      code: '2.20',
      printedPage: 85,
      hours: 2,
      exactRequirement: 'В.М. Шукшин. Рассказы (не менее двух по выбору).',
      contentFocus: [
        'страницы жизни и творчества В.М. Шукшина',
        'своеобразие прозы писателя',
        'нравственные искания героев рассказов',
        'своеобразие «чудаковатых» персонажей'
      ],
      exampleWorks: ['Срезал', 'Обида', 'Микроскоп', 'Мастер', 'Крепкий мужик', 'Сапожки']
    },
    codifier: {
      code: '2.20',
      printedPage: 125,
      exactRequirement: 'В.М. Шукшин. Рассказы (не менее двух по выбору).',
      exampleWorks: ['Срезал', 'Обида', 'Микроскоп', 'Мастер', 'Крепкий мужик', 'Сапожки']
    },
    distinction: 'The thematic planning element and codifier element are recorded separately. The FWP requires at least two stories selected by the teacher/learner; titles in the programme are examples, not a closed mandatory list.',
    subjectResultsMapping: {
      status: 'working mapping; exact subject-result code linkage requires line-by-line verification',
      actions: [
        'expressive reading and a reasoned personal response',
        'research and summary of verified biographical and publication information',
        'lexical and historical-cultural commentary',
        'analysis of genre, plot, character, problems, idea, language and style',
        'comparison of two stories and evidence-based discussion',
        'oral or written analytical response and editing'
      ]
    },
    normativeBoundary: 'The FWP sets a minimum of two stories chosen from Shukshin’s works. Named titles are examples. The programme does not require a fixed pair; lesson sequence, diagnostic tasks and rubrics are SLOVO author decisions.'
  },

  module: {
    id: 'PROPOSED.LIT11.SHUKSHIN.MORAL_QUEST_AND_CHARACTER',
    title: 'В.М. Шукшин: нравственный выбор, своеобразие прозы и «чудаковатый» герой',
    status: 'DRAFT / IN_REVIEW',
    fields: [
      { number: 1, name: 'Название и идентичность темы', content: 'Изучение не менее двух рассказов В.М. Шукшина по выбору. Внутренний кандидат ID `PROPOSED.LIT11.SHUKSHIN.MORAL_QUEST_AND_CHARACTER` не зарегистрирован до сверки с общей библиотекой навыков.' },
      { number: 2, name: 'Возрастные особенности и место темы в программе', content: '11 класс, базовый уровень, элемент 2.20, два часа. Учащиеся анализируют малую эпическую форму, речевую характеристику, конфликт, нравственный выбор и авторскую оптику. Особая задача — не превращать «чудаковатость» в готовый диагноз персонажа: необычное поведение рассматривается в контексте ситуации, речи, реакции окружающих и художественной формы.' },
      { number: 3, name: 'Планируемые предметные результаты', content: 'Ученик выразительно читает рассказ и формулирует личностное отношение; характеризует повествовательную позицию, сюжет, конфликт, героев, проблематику, идейно-эмоциональное содержание, язык и стиль; объясняет функцию диалога, речевой детали, иронии, комического или драматического поворота; интерпретирует нравственный выбор без упрощённого морализаторства; сопоставляет не менее двух рассказов и создаёт доказательный устный или письменный ответ. Точная кодовая привязка к предметным результатам ФРП требует построчной проверки.' },
      { number: 4, name: 'Навыки и микронавыки', content: 'PROPOSED.LIT11.SHUKSHIN.NARRATIVE_VOICE_AND_SPEECH — различать автора, повествователя и речевые планы персонажей; анализировать диалог и речевую характеристику. PROPOSED.LIT11.SHUKSHIN.MORAL_CHOICE — восстанавливать ситуацию выбора, мотивы и последствия. PROPOSED.LIT11.SHUKSHIN.CHARACTER_AND_ECCENTRICITY — объяснять индивидуальность и «чудаковатость» персонажа через текстовые признаки и контекст, не навешивая ярлык. PROPOSED.LIT11.SHUKSHIN.COMIC_AND_IRONY — анализировать комическое, иронию и тональность. PROPOSED.LIT11.SHUKSHIN.STORY_COMPARISON — сопоставлять рассказы по конфликту, герою, форме и авторской позиции. Используются стабильные LIT.INFERENCE.JUSTIFY и LIT.EVIDENCE.EXPLAIN.' },
      { number: 5, name: 'Предварительные знания', content: 'Понимание рассказа как малой эпической формы; умение устанавливать последовательность событий, находить конфликт и характеризовать героя; базовое различение автора, повествователя и персонажа; умение приводить текстовое доказательство. Входная диагностика проверяет, а не предполагает наличие этих предпосылок.' },
      { number: 6, name: 'Входная диагностика', content: 'Шесть действий на коротком, законно доступном фрагменте: (1) определить ситуацию и событие, меняющее ход эпизода; (2) отметить речевые особенности персонажа и их функцию; (3) сформулировать конфликт и возможный выбор; (4) объяснить комический/иронический эффект или его отсутствие; (5) выделить два текстовых основания для характеристики героя; (6) сопоставить этот фрагмент с эпизодом второго выбранного рассказа. Диагностика не требует единственной моральной оценки героя.' },
      { number: 7, name: 'Интерпретация результатов диагностики', content: 'Раздельно фиксируются: сюжетная ориентировка; анализ речи и повествовательной позиции; понимание конфликта; аргументация характеристики; объяснение комического/иронического эффекта; сопоставление; способность удерживать неоднозначность. Ярлык «чудак» без текстовых признаков показывает недостаток анализа; моральный приговор без восстановления обстоятельств — слабое понимание конфликта; пересказ диалога без объяснения его функции — дефицит анализа речи.' },
      { number: 8, name: 'Пошаговое объяснение', content: 'Шаг 1: установить ситуацию, место фрагмента и событие. Шаг 2: определить, кто сообщает о происходящем и как организована точка зрения. Шаг 3: разобрать реплики, речевые особенности и умолчания. Шаг 4: восстановить цели персонажей, препятствия и момент выбора. Шаг 5: исследовать деталь, интонацию, иронию, комическое или драматическое напряжение. Шаг 6: проследить реакцию других персонажей и последствия. Шаг 7: сформулировать нравственную проблему, не подменяя её готовым приговором. Шаг 8: сопоставить способы её раскрытия в другом рассказе.' },
      { number: 9, name: 'Алгоритм выполнения', content: 'СИТУАЦИЯ → СОБЫТИЕ → ЦЕЛИ И ПРЕПЯТСТВИЯ → РЕЧЬ И ПОВЕДЕНИЕ → ДЕТАЛЬ/ТОНАЛЬНОСТЬ → ВЫБОР И ПОСЛЕДСТВИЯ → ПРОБЛЕМА → АВТОРСКАЯ ОПТИКА → ТЕКСТОВОЕ ДОКАЗАТЕЛЬСТВО → СОПОСТАВЛЕНИЕ. Характеристика персонажа строится на нескольких признаках и не сводится к одной реплике.' },
      { number: 10, name: 'Упражнения от простого к сложному', content: 'Уровень A: восстановить событийную цепочку короткого фрагмента. Уровень B: выделить речевые маркеры персонажа и объяснить их функцию. Уровень C: определить конфликт и возможные мотивы участников. Уровень D: объяснить, как комическое или ирония меняют читательскую оценку ситуации. Уровень E: проанализировать «чудаковатость» как характеристику, заданную текстом и реакцией окружения, а не как диагноз. Уровень F: сопоставить два рассказа по нравственному конфликту, форме и авторской оптике.' },
      { number: 11, name: 'Самостоятельное применение', content: 'Ученик готовит аналитический ответ по выбранному рассказу: тезис о конфликте или герое, 2–3 текстовых доказательства, объяснение речевой/композиционной детали и вывод о нравственной проблеме. Не менее одного доказательства должно показывать не только поступок, но и контекст или последствия выбора.' },
      { number: 12, name: 'Перенос навыка', content: 'Применить алгоритм к незнакомому рассказу Шукшина или к малой прозе другого автора: установить конфликт, речевую характеристику, функцию детали, тональность и нравственную проблему. Ученик должен показать, какие элементы алгоритма универсальны, а какие связаны со своеобразием прозы Шукшина.' },
      { number: 13, name: 'Типичные ошибки и причины', content: 'Сводить героя к ярлыку «чудак» или «глупец»; считать необычный поступок автоматически добрым или плохим; принимать реплику персонажа за авторскую позицию; не различать иронию повествователя и речь героя; пересказывать диалог вместо анализа; вырывать смешную деталь из целого; навязывать одну нравственную трактовку без доказательств; сопоставлять рассказы только по теме, игнорируя форму.' },
      { number: 14, name: 'Педагогическая коррекция', content: 'При ярлыке без основания — таблица «признак текста / реакция другого героя / возможная интерпретация». При смешении автора и персонажа — маркировка речевых планов. При пересказе — формула «реплика/деталь → функция → конфликт». При моральном упрощении — альтернативные интерпретации с одинаковым требованием текстового доказательства. При слабом сравнении — матрица «конфликт / речь / деталь / тональность / последствия» для двух рассказов.' },
      { number: 15, name: 'Критерии освоения', content: 'Ученик точно восстанавливает ситуацию и конфликт; анализирует диалог и повествовательную позицию; объясняет функцию детали и тональности; характеризует героя на основе нескольких текстовых свидетельств; формулирует нравственную проблему без упрощённого ярлыка; сопоставляет два рассказа по содержанию и форме; строит связный доказательный ответ. Пороговые баллы и вес критериев — авторская модель SLOVO, требующая апробации.' },
      { number: 16, name: 'Повторная диагностика', content: 'Параллельный вариант на незнакомом фрагменте второго рассказа или на тексте, который не разбирался в ходе объяснения. Повторно оцениваются конфликт, речевая характеристика, функция детали, неоднозначность нравственной оценки и перенос. Сравнивается качество доказательства, а не только количество замеченных особенностей.' },
      { number: 17, name: 'Индивидуальный образовательный маршрут', content: 'Маршрут A — событийная ориентировка и композиция. Маршрут B — анализ речи и точки зрения. Маршрут C — конфликт, мотивы и последствия выбора. Маршрут D — комическое, ирония и деталь. Маршрут E — сопоставление двух рассказов и самостоятельное истолкование. Продвинутый маршрут — исследование вариантов интерпретации и связи рассказа с историко-культурным контекстом по проверяемым источникам.' },
      { number: 18, name: 'Комментарии учителю', content: 'Нормативный блок — два часа и не менее двух рассказов по выбору; примеры ФРП не являются закрытым обязательным набором. Если выбираются рассказы «Срезал», «Обида», «Микроскоп», «Мастер», «Крепкий мужик», «Сапожки» или другие, необходимо проверить издание и правомерность используемого текста. Не сводить урок к биографической справке или к тезису «Шукшин о простых людях». Не навязывать моральное прочтение: требовать текстовых доказательств, учитывать речь, ситуацию и последствия.' },
      { number: 19, name: 'Материалы ученику', content: 'Карточка анализа рассказа: ситуация и событие; карта конфликта; таблица речевых маркеров; чек-лист анализа детали/иронии; матрица сопоставления двух рассказов; план доказательного ответа. Полные тексты рассказов в пакет не включены.' },
      { number: 20, name: 'Источники и нормативные основания', content: 'ФРП СОО «Литература», базовый уровень, 10–11 классы, 2025: тематический план, элемент 2.20, печатная стр. 85, 2 часа; кодификатор, элемент 2.20, печатная стр. 125. Официальный PDF: https://edsoo.ru/wp-content/uploads/2025/07/2025_soo_frp_literatura_10_11_baz.pdf. Примеры ФРП: «Срезал», «Обида», «Микроскоп», «Мастер», «Крепкий мужик», «Сапожки». Диагностика, алгоритм и рубрики — авторские решения SLOVO.' }
    ]
  },

  lessons: [
    {
      number: 1,
      durationMinutes: 60,
      focus: 'В.М. Шукшин: страницы жизни и творчества, своеобразие прозы на материале первого выбранного рассказа',
      phases: [
        { minutes: 8, title: 'Вход и ориентировка', action: 'Уточнить авторский и историко-культурный контекст по проверяемому краткому источнику; сформулировать читательский вопрос.' },
        { minutes: 12, title: 'Ситуация и событие', action: 'Восстановить ход рассказа, точку зрения и событие, которое обостряет конфликт.' },
        { minutes: 15, title: 'Речь и персонаж', action: 'Исследовать диалог, речевые особенности, умолчания и реакцию собеседников.' },
        { minutes: 15, title: 'Деталь и тональность', action: 'Объяснить функцию детали, комического или иронического эффекта; проверить, как меняется читательская оценка.' },
        { minutes: 10, title: 'Выход', action: 'Сформулировать доказательный тезис о своеобразии прозы и проблеме рассказа.' }
      ]
    },
    {
      number: 2,
      durationMinutes: 60,
      focus: 'Нравственные искания и своеобразие «чудаковатых» персонажей на материале второго выбранного рассказа; сопоставление',
      phases: [
        { minutes: 8, title: 'Вход и восстановление алгоритма', action: 'Повторить схему «ситуация — конфликт — речь — деталь — выбор — последствия».' },
        { minutes: 15, title: 'Второй рассказ', action: 'Определить цели героев, препятствия, нравственную проблему и факторы, влияющие на решение.' },
        { minutes: 12, title: '«Чудаковатость» без ярлыка', action: 'Разобрать признаки необычного поведения, реакцию окружающих и несколько возможных трактовок.' },
        { minutes: 15, title: 'Сопоставление', action: 'Сравнить два рассказа по конфликту, речи, детали, тональности, последствиям и авторской оптике.' },
        { minutes: 10, title: 'Выходная диагностика', action: 'Создать краткий сравнительный ответ с текстовыми доказательствами и самостоятельным выводом.' }
      ]
    }
  ],

  diagnostics: [
    {
      id: 'DIAG.LIT11.SHUKSHIN.01',
      skillId: 'PROPOSED.LIT11.SHUKSHIN.NARRATIVE_VOICE_AND_SPEECH',
      stage: 'orientation',
      prompt: 'Определи ситуацию и событие, которое меняет ход эпизода. Кто сообщает о происходящем? Какие особенности речи персонажа важны для понимания сцены?',
      evidence: 'Краткая схема ситуации и две речевые особенности с пояснением функции.',
      scoring: ['точность событийной ориентировки', 'корректное различение речевых планов', 'текстовая опора']
    },
    {
      id: 'DIAG.LIT11.SHUKSHIN.02',
      skillId: 'PROPOSED.LIT11.SHUKSHIN.MORAL_CHOICE',
      stage: 'conflict_analysis',
      prompt: 'Назови цели двух участников конфликта, препятствие и выбор, от которого зависит дальнейшее развитие ситуации.',
      evidence: 'Карта конфликта с указанием поступка и его последствий.',
      scoring: ['восстановление мотивов', 'понимание препятствия', 'учёт последствий']
    },
    {
      id: 'DIAG.LIT11.SHUKSHIN.03',
      skillId: 'PROPOSED.LIT11.SHUKSHIN.COMIC_AND_IRONY',
      stage: 'form_analysis',
      prompt: 'Объясни, как речевая деталь, интонация, ирония или комический поворот влияет на понимание эпизода. Если комического эффекта нет, обоснуй это.',
      evidence: 'Связка «приём/деталь — эффект — изменение читательской оценки».',
      scoring: ['точность наблюдения', 'объяснение функции', 'отсутствие натянутой терминологии']
    },
    {
      id: 'DIAG.LIT11.SHUKSHIN.04',
      skillId: 'PROPOSED.LIT11.SHUKSHIN.CHARACTER_AND_ECCENTRICITY',
      stage: 'character_interpretation',
      prompt: 'Охарактеризуй необычное поведение персонажа. Приведи не менее двух текстовых признаков и учти, как реагируют другие герои. Не используй слово «чудак» как готовое объяснение.',
      evidence: 'Характеристика с двумя деталями и анализом реакции окружения.',
      scoring: ['несколько признаков', 'контекст поведения', 'отказ от ярлыка вместо анализа']
    },
    {
      id: 'DIAG.LIT11.SHUKSHIN.05',
      skillId: 'PROPOSED.LIT11.SHUKSHIN.STORY_COMPARISON',
      stage: 'comparison',
      prompt: 'Сопоставь два выбранных рассказа по конфликту, речевой организации, детали, тональности и нравственной проблеме. Укажи одно сходство и два различия.',
      evidence: 'Сравнительная матрица и короткий вывод с текстовыми ссылками.',
      scoring: ['сравнение по заданным основаниям', 'учёт формы', 'доказательность']
    },
    {
      id: 'DIAG.LIT11.SHUKSHIN.06',
      skillId: 'LIT.EVIDENCE.EXPLAIN',
      stage: 'transfer',
      prompt: 'На незнакомом фрагменте сформулируй тезис о нравственной проблеме или своеобразии героя, приведи два текстовых доказательства и объясни функцию одной детали.',
      evidence: 'Краткий аналитический ответ, не сводимый к пересказу.',
      scoring: ['самостоятельность', 'точность доказательств', 'объяснение художественной функции']
    }
  ],

  assessment: {
    dimensions: ['plot_and_conflict', 'narrative_voice', 'speech_characterization', 'artistic_detail_and_tone', 'moral_choice', 'character_interpretation', 'story_comparison', 'textual_argument'],
    rule: 'Evaluate interpretation through textual evidence, not agreement with a preset moral verdict. The label «eccentric» is a question for analysis, not a diagnosis or a ready-made explanation.',
    weighting: 'No normative percentage weights. Thresholds and weights are SLOVO author decisions and require subject review and piloting.'
  },

  learnerSafety: {
    doNotRequire: [
      'personal disclosure about family circumstances, rural background, income or social status',
      'a public personal confession or a prescribed moral position',
      'agreement with one imposed interpretation of a character'
    ],
    do: [
      'keep analysis anchored in the selected story and its language',
      'allow multiple interpretations when supported by text',
      'discuss character behaviour in situation and context, without stereotyping',
      'distinguish the narrator, character speech and inferred authorial position'
    ]
  },

  rightsAndSources: {
    rightsStatus: 'unknown_until_edition_review',
    policy: 'Do not embed complete protected stories or long excerpts. Teacher selects a legally accessible edition and records bibliographic metadata.',
    sourceKinds: ['official_FWP', 'licensed_edition', 'library_catalogue', 'academic_biography', 'academic_research', 'historical_cultural_reference']
  }
};

export function validateGrade11ShukshinStoriesModule(module = grade11ShukshinStoriesModule) {
  const errors = [];
  const fields = module?.module?.fields ?? [];
  const numbers = fields.map((field) => field.number);
  if (!module?.manifest?.packageName) errors.push('manifest.packageName is required');
  if (module?.manifest?.grade !== 11) errors.push('module must target grade 11');
  if (module?.manifest?.durationHours !== 2) errors.push('normative duration must be 2 hours');
  if (module?.normativeBasis?.planning?.code !== '2.20') errors.push('planning element 2.20 is required');
  if (module?.normativeBasis?.codifier?.code !== '2.20') errors.push('codifier element 2.20 is required');
  if (module?.normativeBasis?.planning?.printedPage !== 85) errors.push('planning printed page must be 85');
  if (module?.normativeBasis?.codifier?.printedPage !== 125) errors.push('codifier printed page must be 125');
  if (module?.normativeBasis?.planning?.hours !== 2) errors.push('planning hours must be 2');
  if (module?.manifest?.minimumWorkCount !== 2) errors.push('minimum story count must be two');
  if ((module?.manifest?.normativeWorks?.length ?? 0) < 1) errors.push('normative works must be represented');
  if (fields.length !== 20 || Array.from({ length: 20 }, (_, i) => i + 1).some((n) => !numbers.includes(n))) errors.push('all 20 methodic fields numbered 1–20 are required');
  if (fields.some((field) => !field.name?.trim() || !field.content?.trim())) errors.push('every methodic field must have a name and content');
  if ((module?.lessons?.length ?? 0) !== 2) errors.push('two lesson plans are required');
  if (module?.lessons?.some((lesson) => lesson.durationMinutes !== 60 || lesson.phases.reduce((sum, phase) => sum + phase.minutes, 0) !== 60)) errors.push('each lesson must account for 60 minutes');
  if ((module?.diagnostics?.length ?? 0) !== 6) errors.push('six diagnostic actions are required');
  if (module?.diagnostics?.some((item) => !item.id || !item.skillId || !item.prompt || !item.evidence)) errors.push('each diagnostic item needs id, skillId, prompt and evidence');
  if (!module?.manifest?.skillIds?.every((id) => id.startsWith('PROPOSED.') || ['LIT.INFERENCE.JUSTIFY', 'LIT.EVIDENCE.EXPLAIN'].includes(id))) errors.push('new skill IDs must remain proposed until registered');
  if (!module?.rightsAndSources?.policy?.includes('Do not embed complete protected stories')) errors.push('copyright-safe text policy is required');
  if (!module?.learnerSafety?.doNotRequire?.some((item) => item.includes('personal disclosure'))) errors.push('learner-safety safeguards are required');
  return { valid: errors.length === 0, errors };
}

export default grade11ShukshinStoriesModule;
