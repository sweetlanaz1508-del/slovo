export const grade11MayakovskyModule = {
  manifest: {
    packageName: 'SLOVO_GPT3_RU11_mayakovsky_poetry_module',
    version: '0.1.0',
    developer: 'GPT-3',
    grade: 11,
    subject: 'literature',
    level: 'basic',
    normativeElement: '2.3',
    planningElement: '2.3',
    durationHours: 4,
    status: 'DRAFT / IN_REVIEW',
    moduleId: 'PROPOSED.LIT11.MAYAKOVSKY.POETIC_INNOVATION_AND_CLOUD',
    normativeMinimum: {
      selectedPoems: 3,
      requiredLongWork: 'Поэма «Облако в штанах»',
      selectionRule: 'At least three poems selected within the Federal Working Programme; examples are open, not a closed list.',
      examplesAreClosedList: false
    },
    examplePoems: [
      '«А вы могли бы?»',
      '«Нате!»',
      '«Послушайте!»',
      '«Лиличка!»',
      '«Юбилейное»',
      '«Прозаседавшиеся»',
      '«Письмо Татьяне Яковлевой»'
    ],
    recommendedSLOVOSelection: {
      poems: ['«А вы могли бы?»', '«Нате!»', '«Послушайте!»', '«Лиличка!»'],
      status: 'TEACHER_CHOICE_EXAMPLE_NOT_NORMATIVE_LIST'
    },
    skillIds: [
      'PROPOSED.LIT11.MAYAKOVSKY.FUTURIST_POETICS',
      'PROPOSED.LIT11.MAYAKOVSKY.LYRIC_SPEAKER_AND_CITY',
      'PROPOSED.LIT11.MAYAKOVSKY.SATIRE_AND_SOCIAL_CRITIQUE',
      'PROPOSED.LIT11.MAYAKOVSKY.LOVE_LYRIC_AND_ADDRESS',
      'PROPOSED.LIT11.MAYAKOVSKY.POETIC_FORM_AND_GRAPHICS',
      'PROPOSED.LIT11.MAYAKOVSKY.CLOUD.FOUR_PART_COMPOSITION',
      'PROPOSED.LIT11.MAYAKOVSKY.CLOUD.GENRE_AND_TRAGEDY',
      'PROPOSED.LIT11.MAYAKOVSKY.TEXTUAL_EVIDENCE_AND_INTERPRETATION',
      'LIT.INFERENCE.JUSTIFY',
      'LIT.EVIDENCE.EXPLAIN',
      'META.SOURCE.CORROBORATE'
    ],
    copyrightPolicy: 'Do not embed complete protected poems or long quotations. Teacher selects a legally accessible edition and records bibliographic metadata.'
  },

  normativeBasis: {
    sourceTitle: 'Федеральная рабочая программа СОО «Литература», базовый уровень, 10–11 классы, 2025',
    year: 2025,
    officialUrl: 'https://edsoo.ru/wp-content/uploads/2025/07/2025_soo_frp_literatura_10_11_baz.pdf',
    grade: 11,
    thematicPlanning: {
      code: '2.3',
      printedPage: 62,
      hours: 4,
      exactRequirement: 'В.В. Маяковский. Стихотворения (не менее трех по выбору). Поэма «Облако в штанах».',
      contentFocus: [
        'основные этапы жизни и творчества В.В. Маяковского',
        'новаторство поэтики Маяковского',
        'лирический герой ранних произведений',
        'поэт и революция',
        'сатира в стихотворениях',
        'своеобразие любовной лирики',
        'поэма «Облако в штанах» и художественный мир поэмы'
      ]
    },
    contentCodifier: {
      code: '2.3',
      printedPage: 124,
      exactRequirement: 'В.В. Маяковский. Стихотворения (не менее трех по выбору). Поэма «Облако в штанах».',
      examples: [
        '«А вы могли бы?»',
        '«Нате!»',
        '«Послушайте!»',
        '«Лиличка!»',
        '«Юбилейное»',
        '«Прозаседавшиеся»',
        '«Письмо Татьяне Яковлевой»'
      ],
      examplesAreClosedList: false
    },
    resultLinks: {
      status: 'module-level support, not proof of course-level mastery',
      codes: ['4', '5', '6', '7', '8', '9', '11', '12', '13'],
      note: 'Result 8 is assessed cumulatively through the separate course tracker. Result 12 minimum 250 words applies to relevant essay tasks, not short diagnostics. Result 13 is evidenced through the separate source-research portfolio.'
    },
    officialLessonSequence: [
      { number: 24, durationMinutes: 60, focus: 'Основные этапы жизни и творчества; новаторство поэтики; лирический герой ранних произведений' },
      { number: 25, durationMinutes: 60, focus: 'Поэт и революция; сатира в стихотворениях Маяковского' },
      { number: 26, durationMinutes: 60, focus: 'Своеобразие любовной лирики Маяковского' },
      { number: 27, durationMinutes: 60, focus: 'Художественный мир поэмы «Облако в штанах»' }
    ],
    lessonPlanBoundary: 'Урок 31 «Развитие речи. Подготовка к домашнему сочинению по лирике А.А. Блока, В.В. Маяковского, С.А. Есенина» — межтематический блок развития речи; not included in the four thematic hours of element 2.3.'
  },

  sourceReview: {
    status: 'PRELIMINARY_REFERENCES_FOR_TEACHER_REVIEW',
    sources: [
      {
        type: 'editorial_research_essay',
        title: 'Полка. Владимир Маяковский — «Облако в штанах»',
        url: 'https://polka.academy/articles/503',
        use: 'Reference aid on the poem’s four-part composition, early publication, censorship, poetic language, graphic lineation and rhythm. Use as a secondary editorial guide, not as a sole normative authority.'
      },
      {
        type: 'peer_reviewed_literary_study',
        author: 'С.Ю. Артёмова',
        title: 'Подтексты «трагедии»: «Облако в штанах» В. Маяковского',
        publication: 'Вестник ТвГУ. Серия «Филология». 2016. № 1. С. 9–13.',
        url: 'https://eprints.tversu.ru/id/eprint/5794/1/9-13_Artemova.pdf',
        use: 'Shows several possible readings of the subtitle “отрывок из трагедии” (psychological, sociological, theatrical, lyric-persona); these are interpretive perspectives, not a single compulsory answer key.'
      }
    ],
    interpretationPolicy: 'Do not treat the four-part “four cries” authorial self-commentary as the only possible interpretation. Students may propose alternative structural readings if supported by the text and historical evidence.'
  },

  module: {
    id: 'PROPOSED.LIT11.MAYAKOVSKY.POETIC_INNOVATION_AND_CLOUD',
    title: 'В.В. Маяковский: футуристическая поэтика, лирический герой и поэма «Облако в штанах»',
    status: 'DRAFT / IN_REVIEW',
    fields: [
      { number: 1, name: 'Название и идентичность темы', content: 'Предметный модуль объединяет не менее трёх стихотворений В.В. Маяковского по выбору и обязательную поэму «Облако в штанах». Лирика и поэма рассматриваются как связанные, но жанрово и композиционно разные художественные системы.' },
      { number: 2, name: 'Возрастные особенности и место темы в программе', content: '11 класс, базовый уровень, элемент 2.3, четыре часа. Ученик уже умеет анализировать лирический текст; здесь внимание переносится на футуристическое новаторство, публичную интонацию и графику стиха, взаимодействие интимного и социального начал, а также на крупную четырёхчастную поэму.' },
      { number: 3, name: 'Планируемые предметные результаты', content: 'Ученик читает не менее трёх стихотворений по выбору и поэму «Облако в штанах»; анализирует лирического героя и адресата, мотивы любви, города, поэта и революции, сатирическую оптику, словотворчество, ритм, рифму и графическое членение; исследует композицию и жанровую природу поэмы; строит интерпретацию с текстовыми доказательствами и учитывает несколько возможных прочтений.' },
      { number: 4, name: 'Навыки и микронавыки', content: 'PROPOSED.LIT11.MAYAKOVSKY.FUTURIST_POETICS: объяснять новаторство языка и формы в контексте футуризма. PROPOSED.LIT11.MAYAKOVSKY.LYRIC_SPEAKER_AND_CITY: анализировать лирического героя, адресата и урбанистические образы. PROPOSED.LIT11.MAYAKOVSKY.SATIRE_AND_SOCIAL_CRITIQUE: раскрывать сатирический объект и авторскую позицию. PROPOSED.LIT11.MAYAKOVSKY.LOVE_LYRIC_AND_ADDRESS: объяснять драматизм личного обращения и его форму. PROPOSED.LIT11.MAYAKOVSKY.POETIC_FORM_AND_GRAPHICS: анализировать ритм, рифму, акцентный стих, графику и неологизмы. PROPOSED.LIT11.MAYAKOVSKY.CLOUD.FOUR_PART_COMPOSITION: исследовать композиционные движения четырёх частей. PROPOSED.LIT11.MAYAKOVSKY.CLOUD.GENRE_AND_TRAGEDY: рассматривать жанровый подзаголовок и варианты интерпретации трагического конфликта. PROPOSED.LIT11.MAYAKOVSKY.TEXTUAL_EVIDENCE_AND_INTERPRETATION: проверять тезис точными текстовыми наблюдениями. Все новые предметные ID остаются PROPOSED до согласования.' },
      { number: 5, name: 'Предварительные знания', content: 'Понятия лирического субъекта, адресата, мотива, конфликта, композиции, метафоры, ритма и рифмы; различение автора и лирического героя; базовые сведения о литературных направлениях начала XX века и историческом контексте 1910-х годов.' },
      { number: 6, name: 'Входная диагностика', content: '20–25 минут, без оценки скорости. На коротких фрагментах выбранных учителем стихотворений: (1) определить ситуацию речи и адресата; (2) объяснить, как необычное словоупотребление или графическое решение влияет на интонацию; (3) различить лирическое переживание и публичную позицию героя; (4) назвать объект сатиры или протеста, если он есть; (5) сформулировать, какой контекст требуется для проверки внешнего факта. Полные тексты читаются в правомерно доступном издании.' },
      { number: 7, name: 'Интерпретация результатов диагностики', content: 'Раздельно фиксируются: различение автора/лирического героя; точность адресации; функциональное объяснение словотворчества и формы; понимание сатиры и социального адресата; доказательность; источниковая точность. Называние «лесенки» без объяснения функции — частичное свидетельство; биографический факт не заменяет анализа текста; провокационная лексика не должна автоматически трактоваться как прямое авторское заявление.' },
      { number: 8, name: 'Пошаговое объяснение', content: 'Для лирики: ситуация речи → субъект и адресат → конфликт/мотив → образная система → интонация и композиция → языковая форма (ритм, рифма, графика, словообразование) → доказательный вывод. Для «Облака в штанах»: история создания и публикации → заглавие и жанровый подзаголовок → композиция четырёх частей → движение от личного конфликта к социальному и мировоззренческому масштабу → лексика, ритм и графика → несколько интерпретаций трагического конфликта с текстовыми основаниями.' },
      { number: 9, name: 'Алгоритм выполнения', content: 'Выбрать минимум три стихотворения в рамках ФРП; зафиксировать издание; для каждого определить героя, адресата, мотив, конфликт и форму; сопоставить разные речевые стратегии; отдельно прочитать «Облако в штанах» как четырёхчастную поэму; объяснить композиционную динамику и функции языковых новшеств; проверить историко-библиографические сведения; сформулировать вывод, обозначив пределы гипотезы.' },
      { number: 10, name: 'Упражнения от простого к сложному', content: 'A — распознать адресата и речевую ситуацию. B — объяснить эффект одного неологизма, гиперболы, рифменного или графического решения. C — сопоставить раннее лирическое стихотворение и сатирическое по объекту, интонации и форме. D — построить карту четырёх частей «Облака в штанах», проверить авторское самоописание по тексту и источникам. E — сопоставить две допустимые трактовки жанрового подзаголовка и доказать границы каждой.' },
      { number: 11, name: 'Самостоятельное применение', content: 'Подготовить план анализа одного выбранного стихотворения и отдельную карту композиции поэмы. В письменном комментарии объяснить не менее трёх художественных решений и показать, как они работают в контексте целого. Короткая диагностика не подгоняется под норматив 250 слов; он применяется только к релевантному сочинению.' },
      { number: 12, name: 'Перенос навыка', content: 'Перенести алгоритм на незнакомое стихотворение Маяковского или новый фрагмент «Облака в штанах» без подсказанного объекта анализа. Ученик самостоятельно определяет адресата, конфликт, форму и функцию языковых решений; сопоставляет с ранее изученным текстом и подтверждает выводы деталями.' },
      { number: 13, name: 'Типичные ошибки и причины', content: 'Сведение лирического героя к биографическому автору; чтение гиперболы буквально; описание «лесенки» без её ритмической функции; объявление всякого неологизма случайной выдумкой; смешение сатиры и авторской позиции; сведение поэмы к автобиографической истории любви; принятие четырёхчастного авторского комментария как единственной схемы; отождествление жанрового подзаголовка с бесспорным жанровым определением.' },
      { number: 14, name: 'Педагогическая коррекция', content: 'Пробел в адресации — разметить «кто говорит/кому/в какой ситуации». Пробел в поэтике — карточка «приём → интонация → эффект → смысл». Трудность с сатирой — карта «объект/маска/позиция/читатель». Для поэмы — разнести композицию на четыре части, проследить переходы и изменение масштаба конфликта. Сложность жанровой трактовки — сравнить несколько гипотез и их текстовые последствия.' },
      { number: 15, name: 'Критерии освоения', content: 'Ученик точно определяет лирическую ситуацию; различает интимный и публичный планы; объясняет новаторство формы функционально; анализирует сатиру и любовную лирику без биографического редукционизма; видит композиционную динамику поэмы; сопоставляет возможные трактовки; подтверждает выводы текстом и корректно использует проверяемый контекст.' },
      { number: 16, name: 'Повторная диагностика', content: 'Параллельное задание на другом стихотворении и новом фрагменте поэмы; повторно проверяются слабые микронавыки и перенос. Повтор того же фрагмента с теми же подсказками не засчитывается как независимое свидетельство.' },
      { number: 17, name: 'Индивидуальный образовательный маршрут', content: 'Маршрут A — субъект и адресат; B — функциональное чтение языка и графики; C — сатира и социальный конфликт; D — любовная лирика и личное обращение; E — композиция поэмы и жанровый вопрос; продвинутый — сопоставить несколько интерпретаций подзаголовка с историей публикации и текстовой структурой.' },
      { number: 18, name: 'Комментарии учителю', content: 'Не превращать примеры ФРП в закрытый список; минимум три стихотворения выбираются внутри программы, поэма обязательна. Не оценивать «лесенку», грубую лексику или гиперболу сами по себе: просить объяснить художественную функцию. Не считать четыре авторских «долой» единственно допустимым истолкованием четырёх частей; альтернативные гипотезы требуют текстовых оснований. Не путать раннего лирического героя, повествовательные маски поэмы и биографического автора. Учитывать историю цензуры как контекст, но проверять издание, поскольку редакции поэмы различаются.' },
      { number: 19, name: 'Материалы ученику', content: 'Карточка «субъект/адресат/ситуация»; таблица «приём — функция — интонация — смысл»; карта сатирического объекта; схема четырёх частей поэмы; таблица «жанровая гипотеза — текстовые аргументы — ограничения»; протокол проверки истории публикации и редакции.' },
      { number: 20, name: 'Источники и нормативные основания', content: 'ФРП СОО «Литература», базовый уровень, 10–11 классы, 2025: тематический план, код 2.3, 4 часа, печатная стр. 62; поурочное планирование, уроки 24–27, печатная стр. 109; кодификатор, элемент 2.3, печатная стр. 124. Полка: исследовательский очерк «Облако в штанах» (история создания, поэтика и цензура). С.Ю. Артёмова, «Подтексты „трагедии“: „Облако в штанах“ В. Маяковского», Вестник ТвГУ. Серия «Филология», 2016, №1, с.9–13 — несколько прочтений жанрового подзаголовка. Научные источники — не единственные ключи ответа.' }
    ]
  },

  lessons: [
    {
      number: 1,
      officialLesson: 24,
      durationMinutes: 60,
      focus: 'Основные этапы творчества, футуристическое новаторство и лирический герой ранних стихотворений',
      phases: [
        { minutes: 8, title: 'Входная диагностика', action: 'Определить ситуацию речи, адресата и необычный элемент формы на коротком фрагменте.' },
        { minutes: 12, title: 'Контекст и футуризм', action: 'Уточнить необходимые литературные факты без подмены поэтического анализа биографией.' },
        { minutes: 20, title: 'Ранний лирический герой', action: 'Исследовать конфликт между героем, городом и аудиторией на выбранном стихотворении.' },
        { minutes: 15, title: 'Новаторство формы', action: 'Объяснить функцию гиперболы, неологизма, ритма, рифмы или графического членения.' },
        { minutes: 5, title: 'Выход', action: 'Сформулировать тезис и две текстовые опоры.' }
      ]
    },
    {
      number: 2,
      officialLesson: 25,
      durationMinutes: 60,
      focus: 'Поэт и революция; сатира и социальный адресат',
      phases: [
        { minutes: 8, title: 'Актуализация', action: 'Восстановить различие между лирическим героем и авторской позицией.' },
        { minutes: 18, title: 'Поэт и революция', action: 'Рассмотреть публичный голос и его отношение к историческому событию.' },
        { minutes: 18, title: 'Сатирические тексты', action: 'Определить объект сатиры, речевые маски и средства гиперболизации.' },
        { minutes: 11, title: 'Форма и эффект', action: 'Связать ритм, графику и словотворчество с интонацией и воздействием.' },
        { minutes: 5, title: 'Выход', action: 'Объяснить сатирический эффект и обозначить границу прямого биографического чтения.' }
      ]
    },
    {
      number: 3,
      officialLesson: 26,
      durationMinutes: 60,
      focus: 'Своеобразие любовной лирики и драматизм адресованного высказывания',
      phases: [
        { minutes: 8, title: 'Вход', action: 'Определить адресата и ситуацию личного обращения.' },
        { minutes: 20, title: 'Лирический монолог', action: 'Проследить смену эмоциональных состояний и внутреннюю композицию выбранного стихотворения.' },
        { minutes: 15, title: 'Форма обращения', action: 'Объяснить, как синтаксис, повтор, ритм и гипербола строят напряжение.' },
        { minutes: 12, title: 'Сопоставление', action: 'Сравнить личную и публичную интонацию без сведения художественного образа к биографии.' },
        { minutes: 5, title: 'Выход', action: 'Сформулировать тезис о своеобразии любовной лирики.' }
      ]
    },
    {
      number: 4,
      officialLesson: 27,
      durationMinutes: 60,
      focus: 'Художественный мир и четырёхчастная композиция поэмы «Облако в штанах»',
      phases: [
        { minutes: 8, title: 'История текста', action: 'Проверить дату, первые публикации и цензурные изменения по сопоставимым источникам и конкретному изданию.' },
        { minutes: 15, title: 'Композиция', action: 'Наметить четыре части и проследить переход от личного конфликта к более широкому масштабу.' },
        { minutes: 15, title: 'Язык и графика', action: 'Исследовать неологизмы, акцентный ритм, рифму, графическое членение и их функции.' },
        { minutes: 15, title: 'Жанровый подзаголовок', action: 'Сопоставить несколько трактовок «трагедии», указав аргументы и границы каждой.' },
        { minutes: 7, title: 'Выход', action: 'Сформулировать целостный тезис о поэме с двумя-тремя текстовыми опорами.' }
      ]
    }
  ],

  diagnostics: [
    {
      id: 'DIAG.LIT11.MAYAKOVSKY.01',
      skillId: 'PROPOSED.LIT11.MAYAKOVSKY.LYRIC_SPEAKER_AND_CITY',
      stage: 'orientation',
      prompt: 'В выбранном раннем стихотворении определи лирического героя, адресата и ситуацию речи. Объясни, как городская или предметная деталь влияет на голос героя.',
      evidence: 'Различение автора и героя; тезис о ситуации речи; две текстовые опоры.',
      scoring: ['точность ситуации речи', 'различение автора и героя', 'функциональное объяснение детали']
    },
    {
      id: 'DIAG.LIT11.MAYAKOVSKY.02',
      skillId: 'PROPOSED.LIT11.MAYAKOVSKY.FUTURIST_POETICS',
      stage: 'formal_analysis',
      prompt: 'Объясни функцию одного неологизма, гиперболы, рифменного решения или графического членения. Покажи связь формы с интонацией и смыслом.',
      evidence: 'Связка «формальный приём → речевой/ритмический эффект → смысл».',
      scoring: ['точность наблюдения', 'функциональное объяснение', 'учёт контекста целого']
    },
    {
      id: 'DIAG.LIT11.MAYAKOVSKY.03',
      skillId: 'PROPOSED.LIT11.MAYAKOVSKY.SATIRE_AND_SOCIAL_CRITIQUE',
      stage: 'satirical_interpretation',
      prompt: 'Определи объект сатиры в выбранном стихотворении. Различи речь лирического героя, сатирическую маску и авторскую позицию; подкрепи вывод языковыми деталями.',
      evidence: 'Тезис об объекте сатиры, разграничение речевых уровней и текстовые основания.',
      scoring: ['точность определения объекта', 'различение речевых уровней', 'доказательность']
    },
    {
      id: 'DIAG.LIT11.MAYAKOVSKY.04',
      skillId: 'PROPOSED.LIT11.MAYAKOVSKY.LOVE_LYRIC_AND_ADDRESS',
      stage: 'lyric_address',
      prompt: 'В выбранном любовном стихотворении определи адресата и драматическое напряжение высказывания. Объясни, как синтаксис, повтор, ритм или гипербола формируют интонацию.',
      evidence: 'Анализ адресации и двух формальных средств с объяснением функции.',
      scoring: ['точность адресата', 'объяснение формы', 'целостность интерпретации']
    },
    {
      id: 'DIAG.LIT11.MAYAKOVSKY.05',
      skillId: 'PROPOSED.LIT11.MAYAKOVSKY.CLOUD.FOUR_PART_COMPOSITION',
      stage: 'long_poem_structure',
      prompt: 'Построй карту четырёх частей «Облака в штанах». Для каждой обозначь основной конфликт/тему, а затем объясни, как меняется масштаб лирического высказывания.',
      evidence: 'Карта четырёх частей и объяснение композиционного движения с текстовыми опорами.',
      scoring: ['точность структуры', 'связь частей', 'анализ изменения масштаба']
    },
    {
      id: 'DIAG.LIT11.MAYAKOVSKY.06',
      skillId: 'PROPOSED.LIT11.MAYAKOVSKY.CLOUD.GENRE_AND_TRAGEDY',
      stage: 'interpretive_transfer',
      prompt: 'Предложи две возможные трактовки жанрового подзаголовка «отрывок из трагедии». Для каждой укажи текстовое или историко-библиографическое основание и предел применимости.',
      evidence: 'Две различимые гипотезы и проверка их основания по тексту/источникам.',
      scoring: ['корректность гипотез', 'источниковая/текстовая точность', 'учёт ограничений']
    }
  ],

  assessment: {
    dimensions: ['lyric_speaker_and_address', 'futurist_form_and_graphics', 'satire_and_social_voice', 'love_lyric', 'cloud_composition_and_genre', 'textual_evidence_and_source_accuracy'],
    rubric: {
      scale: '0–3 по каждому измерению; авторская диагностическая рубрика SLOVO, не федеральная шкала',
      levels: {
        '0': 'Действие не проявлено или ответ не относится к заданию.',
        '1': 'Есть отдельное наблюдение, но оно неточно, не объяснено или не подкреплено текстом.',
        '2': 'Действие в основном выполнено верно; есть текстовая опора, но анализ неполон или не учитывает существенное различие/ограничение.',
        '3': 'Самостоятельное и точное действие; функция формы объяснена в контексте целого; альтернативы и границы вывода учтены.'
      }
    },
    rule: 'Do not award full analytical credit for naming a device, neologism or graphic feature without explaining its function. Alternative genre readings are acceptable when supported by the text and reliable sources.',
    weighting: 'No federal score weights or mastery threshold are invented. Weights require subject-expert review and piloting.'
  },

  rightsAndSources: {
    rightsStatus: 'teacher_edition_review_required',
    officialSource: 'ФРП СОО «Литература», базовый уровень, 10–11 классы, 2025',
    officialUrl: 'https://edsoo.ru/wp-content/uploads/2025/07/2025_soo_frp_literatura_10_11_baz.pdf',
    secondarySources: [
      { type: 'editorial_research_essay', title: 'Полка. Владимир Маяковский — «Облако в штанах»', url: 'https://polka.academy/articles/503', use: 'Research-informed editorial essay on composition, poetics, publication history and censorship; not a normative authority or an exclusive answer key.' },
      { type: 'peer_reviewed_literary_study', author: 'С.Ю. Артёмова', title: 'Подтексты «трагедии»: «Облако в штанах» В. Маяковского', publication: 'Вестник ТвГУ. Серия «Филология». 2016. № 1. С. 9–13.', url: 'https://eprints.tversu.ru/id/eprint/5794/1/9-13_Artemova.pdf', use: 'Peer-reviewed literary study; supports multiple readings of the subtitle and tragic conflict.' }
    ],
    policy: 'No complete poems or long quotations are embedded. Teacher selects a legally accessible edition and records bibliographic data.'
  }
};

export function validateGrade11MayakovskyModule(module = grade11MayakovskyModule) {
  const errors = [];
  const fields = module?.module?.fields ?? [];
  const nums = fields.map((x) => x.number);
  const required = Array.from({ length: 20 }, (_, i) => i + 1);
  const lessons = module?.lessons ?? [];
  const diagnosticItems = module?.diagnostics ?? [];

  if (module?.manifest?.grade !== 11) errors.push('module must target grade 11');
  if (module?.manifest?.normativeElement !== '2.3' || module?.manifest?.planningElement !== '2.3') errors.push('normative and planning element 2.3 must be recorded separately');
  if (module?.manifest?.durationHours !== 4) errors.push('normative duration must be four hours');
  if (module?.manifest?.normativeMinimum?.selectedPoems !== 3) errors.push('minimum of three selected poems must be preserved');
  if (module?.manifest?.normativeMinimum?.requiredLongWork !== 'Поэма «Облако в штанах»') errors.push('required long poem must be Cloud in Trousers');
  if (module?.manifest?.normativeMinimum?.examplesAreClosedList !== false) errors.push('FWP examples must not be treated as a closed list');
  if (module?.normativeBasis?.thematicPlanning?.printedPage !== 62 || module?.normativeBasis?.contentCodifier?.printedPage !== 124) errors.push('printed pages 62 and 124 must be preserved');
  if ((module?.normativeBasis?.thematicPlanning?.contentFocus?.length ?? 0) < 5) errors.push('thematic content focus must be represented');
  if (module?.module?.fields?.length !== 20 || required.some((n) => !nums.includes(n))) errors.push('all 20 methodic fields numbered 1–20 are required');
  if (fields.some((f) => !f.name?.trim() || !f.content?.trim())) errors.push('every methodic field needs a name and content');
  if (lessons.length !== 4) errors.push('four core lesson plans are required');
  if (lessons.some((lesson) => lesson.durationMinutes !== 60 || lesson.phases.reduce((s, p) => s + p.minutes, 0) !== 60)) errors.push('each core lesson must account for 60 minutes');
  if (lessons.map((x) => x.officialLesson).join(',') !== '24,25,26,27') errors.push('core lessons 24–27 must match the official sequence');
  if (!module?.normativeBasis?.lessonPlanBoundary?.includes('not included in the four thematic hours')) errors.push('lesson 31 cross-section boundary must be explicit');
  if (diagnosticItems.length !== 6 || diagnosticItems.some((x) => !x.id || !x.skillId || !x.prompt || !x.evidence)) errors.push('six complete diagnostic actions are required');
  if (module?.assessment?.dimensions?.length !== 6) errors.push('six assessment dimensions are required');
  if (!module?.assessment?.rubric?.levels?.['0'] || !module?.assessment?.rubric?.levels?.['3']) errors.push('analytic 0–3 rubric descriptors are required');
  if (!module?.manifest?.skillIds?.filter((x) => x.startsWith('PROPOSED.')).length) errors.push('new skill IDs must remain PROPOSED');
  if (!module?.rightsAndSources?.policy?.includes('No complete poems or long quotations')) errors.push('copyright-safe policy is required');
  if (module?.rightsAndSources?.secondarySources?.length !== 2) errors.push('two external scholarly/editorial sources should be recorded');
  if (!module?.sourceReview?.interpretationPolicy?.includes('only possible interpretation')) errors.push('interpretive openness for the four-part authorial self-commentary must be preserved');
  return { valid: errors.length === 0, errors };
}

export default grade11MayakovskyModule;
