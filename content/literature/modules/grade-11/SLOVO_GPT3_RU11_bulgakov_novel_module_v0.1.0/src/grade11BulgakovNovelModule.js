export const grade11BulgakovNovelModule = {
  manifest: {
    packageName: 'SLOVO_GPT3_RU11_bulgakov_novel_module',
    version: '0.1.0',
    developer: 'GPT-3',
    grade: 11,
    subject: 'literature',
    level: 'basic',
    normativeElement: '2.10',
    planningElement: '2.10',
    durationHours: 4,
    status: 'DRAFT / IN_REVIEW',
    moduleId: 'PROPOSED.LIT11.BULGAKOV.ONE_NOVEL.HISTORICAL_WORLD_AND_COMPOSITION',
    selectionRule: 'ONE_NOVEL_ONLY',
    novelOptions: ['«Белая гвардия»', '«Мастер и Маргарита»'],
    normativeMinimum: {
      novels: 1,
      selection: 'one complete novel selected from the two federal programme options',
      bothNovelsRequired: false,
      numericChapterOrPageMinimum: null
    },
    skillIds: [
      'PROPOSED.LIT11.PROSE.NARRATIVE_ANALYSIS',
      'PROPOSED.LIT11.BULGAKOV.CREATION_HISTORY.SOURCE_CHECK',
      'PROPOSED.LIT11.BULGAKOV.GENRE_AND_COMPOSITION',
      'PROPOSED.LIT11.BULGAKOV.HISTORICAL_SPACE',
      'PROPOSED.LIT11.BULGAKOV.IMAGE_SYSTEM',
      'PROPOSED.LIT11.BULGAKOV.MORAL_AND_CIVIC_CHOICE',
      'PROPOSED.LIT11.BULGAKOV.NARRATOR_AND_EPIC_PANORAMA',
      'PROPOSED.LIT11.BULGAKOV.FINALE_INTERPRETATION',
      'LIT.INFERENCE.JUSTIFY',
      'LIT.EVIDENCE.EXPLAIN',
      'META.SOURCE.CORROBORATE'
    ],
    copyrightPolicy: 'Do not embed complete copyrighted novels, long quotations or unlicensed scans. Teacher records the selected edition and page locators.'
  },

  normativeBasis: {
    sourceTitle: 'Федеральная рабочая программа СОО «Литература», базовый уровень, 10–11 классы, 2025',
    year: 2025,
    officialUrl: 'https://edsoo.ru/wp-content/uploads/2025/07/frp_literatura_10_11-klassy_baza_2025.pdf',
    grade: 11,
    planning: {
      code: '2.10',
      printedPage: 74,
      hours: 4,
      exactRequirement: 'М.А. Булгаков. Романы «Белая гвардия», «Мастер и Маргарита» (один роман по выбору).',
      selectionRule: 'ONE_NOVEL_ONLY',
      options: ['«Белая гвардия»', '«Мастер и Маргарита»'],
      bothRequired: false,
      contentFocus: [
        'основные этапы жизни и творчества М.А. Булгакова',
        'история создания произведения',
        'своеобразие жанра и композиции произведения',
        'многомерность исторического пространства',
        'система образов',
        'эпическая широта изображённой панорамы и лиризм размышлений повествователя',
        'смысл финала'
      ]
    },
    codifier: {
      code: '2.10',
      printedPage: 124,
      exactRequirement: 'М.А. Булгаков. Романы «Белая гвардия», «Мастер и Маргарита» (один роман по выбору).',
      selectionRule: 'ONE_NOVEL_ONLY'
    },
    lessonPlan: [
      {
        number: 49,
        durationMinutes: 60,
        focus: 'Основные этапы жизни и творчества М.А. Булгакова. История создания выбранного романа',
        phases: [
          { minutes: 8, title: 'Вход и постановка вопроса', action: 'Зафиксировать выбранный роман, издание, читательский контекст и исходный вопрос ученика.' },
          { minutes: 12, title: 'Контекст автора', action: 'Составить краткую хронологию жизни и творчества только в той части, которая помогает проверить историю создания выбранного произведения.' },
          { minutes: 18, title: 'История создания и публикации', action: 'Сопоставить сведения из музейного/архивного источника и научного исследования; отделить установленный факт от гипотезы.' },
          { minutes: 14, title: 'Паспорт текста', action: 'Записать точное издание, год, издателя, редакцию, структуру частей/глав и рабочие локаторы.' },
          { minutes: 8, title: 'Выход', action: 'Сформулировать, как история текста влияет на чтение, не подменяя ею анализ романа.' }
        ]
      },
      {
        number: 50,
        durationMinutes: 60,
        focus: 'Своеобразие жанра и композиции. Многомерность исторического пространства. Система образов',
        phases: [
          { minutes: 8, title: 'Возврат к карте романа', action: 'Восстановить композиционную схему выбранного произведения без пересказа всего сюжета.' },
          { minutes: 14, title: 'Жанровая модель', action: 'Определить жанровые признаки и объяснить, как они сочетаются; избегать единственного обязательного ярлыка, если жанровая природа смешанная.' },
          { minutes: 16, title: 'Композиция и временные планы', action: 'Показать порядок повествования, вставные/параллельные линии, повторяющиеся мотивы и временные переходы.' },
          { minutes: 14, title: 'Историческое пространство', action: 'Связать место, историческое время и движение персонажей; отделить реальный контекст от художественного преобразования.' },
          { minutes: 8, title: 'Выход', action: 'Подготовить визуальную/текстовую карту композиции с доказательствами из выбранного издания.' }
        ]
      },
      {
        number: 51,
        durationMinutes: 60,
        focus: 'Система образов. Проблема выбора нравственной и гражданской позиции',
        phases: [
          { minutes: 8, title: 'Постановка конфликта', action: 'Сформулировать нравственную или гражданскую проблему через конкретную ситуацию романа.' },
          { minutes: 16, title: 'Система персонажей', action: 'Сопоставить позиции персонажей и их изменение; учитывать внутренние противоречия и ограничения знания героя.' },
          { minutes: 16, title: 'Автор, повествователь и герой', action: 'Различать авторскую организацию текста, голос повествователя и позицию персонажа; не приписывать реплику героя автору без аргумента.' },
          { minutes: 12, title: 'Контраргумент', action: 'Проверить тезис через эпизод, который ему сопротивляется; сформулировать альтернативное чтение.' },
          { minutes: 8, title: 'Выход', action: 'Записать аргументированный ответ с текстовыми опорами и уточнённым тезисом.' }
        ]
      },
      {
        number: 52,
        durationMinutes: 60,
        focus: 'Эпическая широта изображённой панорамы, лиризм размышлений повествователя и смысл финала',
        phases: [
          { minutes: 10, title: 'Масштаб панорамы', action: 'Определить, как частная судьба связана с историческим/общественным пространством выбранного романа.' },
          { minutes: 12, title: 'Лиризм повествования', action: 'Выделить авторски организованные лирические отступления, интонацию или рефлексию повествователя — если они присутствуют в выбранном тексте.' },
          { minutes: 16, title: 'Финал', action: 'Разобрать структуру финала, его связи с начальными мотивами и открытые/закрытые смысловые линии.' },
          { minutes: 14, title: 'Самостоятельная интерпретация', action: 'Написать аналитический ответ, объединяющий композицию, образную систему, историческое пространство и финал.' },
          { minutes: 8, title: 'Перенос и рефлексия', action: 'Применить алгоритм к незнакомому фрагменту выбранного романа; отметить, какие выводы нуждаются в проверке по полному тексту.' }
        ]
      }
    ],
    relatedSpeechLesson: {
      number: 53,
      countedInThematicHours: false,
      classification: 'CROSS_SECTION_DEVELOPMENT_OF_SPEECH',
      description: 'Подготовка к домашнему сочинению по творчеству М.А. Шолохова и М.А. Булгакова (по выбору); не прибавлять к четырём часам элемента 2.10.'
    },
    distinction: 'Thematic plan and codifier are stored separately. Lesson 53 belongs to cross-section development of speech, not to the four thematic hours.'
  },

  novelBranches: {
    whiteGuard: {
      title: '«Белая гвардия» — вариант A',
      selectionKey: 'WHITE_GUARD',
      focus: [
        'Киев и историческая ситуация 1918–1919 годов как художественно организованное пространство.',
        'Дом Турбиных как семейный и ценностный центр; его связь с внешним историческим хаосом.',
        'Соотношение семейной истории, гражданской войны, бытовой детали и эпической панорамы.',
        'Композиционные и повествовательные способы изображения нестабильности исторического времени.',
        'Судьбы персонажей, нравственный выбор и неоднозначность исторических оценок.',
        'Финал романа и образ будущего: возможные прочтения должны подтверждаться выбранной редакцией текста.'
      ],
      interpretiveQuestions: [
        'Как меняется значение дома по мере изменения исторического пространства?',
        'Какими средствами роман превращает частную семейную историю в картину эпохи?',
        'Где граница между историческим свидетельством и художественной моделью?',
        'Какие эпизоды осложняют представление о единой позиции автора?'
      ],
      cautions: [
        'Не представлять роман как документальную хронику без художественного отбора и преобразования.',
        'Не сводить сложные исторические позиции персонажей к одномерным политическим ярлыкам.',
        'Не переносить автоматически композицию пьесы «Дни Турбиных» на роман.'
      ]
    },
    masterAndMargarita: {
      title: '«Мастер и Маргарита» — вариант B',
      selectionKey: 'MASTER_AND_MARGARITA',
      focus: [
        'Многослойная композиция и взаимодействие московской, ершалаимской и личной линий.',
        'Сочетание сатирического, фантастического, философского и религиозного планов без обязательного сведения к одному жанровому определению.',
        'Повествовательные переходы, вложенные истории, временные планы и связь финальных мотивов с началом романа.',
        'Система персонажей и зеркальные/контрастные связи между ними.',
        'Проблемы истины, творчества, страха, ответственности и нравственного выбора в различных сюжетных мирах.',
        'Смысл финала и соотношение судьбы, покоя, любви, памяти и авторского творчества — с допуском разных обоснованных прочтений.'
      ],
      interpretiveQuestions: [
        'Как взаимодействуют московская и ершалаимская линии и какие различия их повествовательных режимов важны?',
        'Как смена жанровых регистров меняет понимание событий и персонажей?',
        'Какие функции выполняют вложенные повествования и повторяющиеся мотивы?',
        'Какие варианты трактовки финала подтверждаются разными текстовыми линиями?'
      ],
      cautions: [
        'Не сводить весь роман к одной аллегорической расшифровке.',
        'Не выдавать одну религиозную, политическую или биографическую гипотезу за доказанный авторский замысел.',
        'Не использовать неподтверждённые легенды о прототипах как факты.'
      ]
    }
  },

  module: {
    id: 'PROPOSED.LIT11.BULGAKOV.ONE_NOVEL.HISTORICAL_WORLD_AND_COMPOSITION',
    title: 'М.А. Булгаков. Один роман по выбору: историческое пространство, жанр, композиция и смысл финала',
    status: 'DRAFT / IN_REVIEW',
    fields: [
      { number: 1, name: 'Название и идентичность темы', content: 'Изучение одного романа М.А. Булгакова по выбору: «Белая гвардия» или «Мастер и Маргарита». Две ветви взаимоисключающие; модуль не требует читать оба романа.' },
      { number: 2, name: 'Возрастные особенности и место темы в программе', content: '11 класс, 16–17 лет, базовый уровень, элемент 2.10, четыре часа. Четыре урока развивают историко-литературное чтение, анализ композиции, системы образов и авторски организованного повествования. Программа не устанавливает, что ученик должен изучить обе предложенные книги.' },
      { number: 3, name: 'Планируемые предметные результаты', content: 'Ученик знает содержание одного выбранного романа; соотносит его с основными этапами жизни и творчества Булгакова и историей создания; анализирует жанровую природу, композицию и многомерность исторического пространства; характеризует систему образов и нравственный/гражданский выбор; объясняет эпическую панораму и лиризм повествователя; строит доказательную интерпретацию финала.' },
      { number: 4, name: 'Навыки и микронавыки', content: 'PROPOSED.LIT11.PROSE.NARRATIVE_ANALYSIS — анализ прозы; локальные кандидаты: BULGAKOV.CREATION_HISTORY.SOURCE_CHECK; GENRE_AND_COMPOSITION; HISTORICAL_SPACE; IMAGE_SYSTEM; MORAL_AND_CIVIC_CHOICE; NARRATOR_AND_EPIC_PANORAMA; FINALE_INTERPRETATION. Локальные IDs остаются кандидатами до crosswalk с центральной библиотекой.' },
      { number: 5, name: 'Предварительные знания', content: 'Сюжет и композиция эпического произведения; автор/повествователь/персонаж; хронотоп; система образов; исторический контекст; жанровые признаки; умение подтверждать тезис текстовым эпизодом и отличать источник факта от интерпретации.' },
      { number: 6, name: 'Входная диагностика', content: 'Пять действий: (1) библиографически точно определить выбранный роман и редакцию; (2) обозначить исторический контекст и сформулировать, что именно требует проверки; (3) построить предварительную композиционную схему по прочитанному; (4) выделить один конфликт/вопрос и привести эпизод; (5) различить позицию персонажа, голос повествователя и авторскую организацию текста. Не оценивать скорость чтения.' },
      { number: 7, name: 'Интерпретация результатов диагностики', content: 'Раздельно фиксировать точность текстовой опоры; понимание композиции; историко-культурную проверку; анализ системы образов; различение автор/повествователь/персонаж; самостоятельность интерпретации; качество письменного/устного ответа. Биографический факт без связи с текстом — не доказательство интерпретации. Пересказ сюжета — не анализ композиции.' },
      { number: 8, name: 'Пошаговое объяснение', content: 'Проверить издание → определить историческое время и пространство → построить композиционную схему → исследовать жанровое взаимодействие → проследить систему образов и конфликты → различить повествовательные голоса → связать эпическую панораму/лирические размышления с целым → интерпретировать финал и проверить тезис контраргументом.' },
      { number: 9, name: 'Алгоритм выполнения', content: 'ИЗДАНИЕ И ЛОКАТОР → ИСТОРИЧЕСКИЙ КОНТЕКСТ → КОМПОЗИЦИЯ → ЖАНР → ИСТОРИЧЕСКОЕ ПРОСТРАНСТВО → СИСТЕМА ОБРАЗОВ → ПОЗИЦИЯ ПОВЕСТВОВАТЕЛЯ → НРАВСТВЕННЫЙ ВЫБОР → ФИНАЛ → ДОКАЗАТЕЛЬНЫЙ ВЫВОД.' },
      { number: 10, name: 'Упражнения от простого к сложному', content: 'A — карта действующих лиц и времени; B — схема композиции и повторяющихся мотивов; C — историко-культурный комментарий с проверкой источника; D — анализ нравственного выбора через сопоставление эпизодов; E — две альтернативные интерпретации финала с доказательствами и контраргументом.' },
      { number: 11, name: 'Самостоятельное применение', content: 'Подготовить самостоятельный аналитический ответ на вопрос о композиции, историческом пространстве или финале; использовать не менее двух точных локаторов из выбранного издания, объяснить их функцию и обозначить пределы контекстного источника.' },
      { number: 12, name: 'Перенос навыка', content: 'Применить алгоритм к незнакомому фрагменту того же выбранного романа; затем перенести его на незнакомый эпизод другого прозаического произведения только как метод анализа, не подменяя этим обязательное чтение выбранного романа.' },
      { number: 13, name: 'Типичные ошибки и причины', content: 'Читать оба романа как обязательные; пересказывать вместо анализа; сводить жанр к одному ярлыку; путать автора с героем/повествователем; превращать историческую справку в единственное толкование; считать музейный материал исчерпывающим источником; навязывать один смысл финала; игнорировать редакцию и структуру конкретного издания.' },
      { number: 14, name: 'Педагогическая коррекция', content: 'Недостаток контекста — карта хронологии и проверка двух типов источников. Слабая композиция — карта частей/глав и сюжетных линий. Путаница голосов — таблица «кто говорит / кому / на каком уровне». Сведение к одному прочтению — контраргумент и альтернативная гипотеза. Ошибки локаторов — библиографическая карточка и повторная сверка выбранного издания.' },
      { number: 15, name: 'Критерии освоения', content: 'Точность выбора и библиографической идентификации; обоснованный исторический контекст; анализ жанра и композиции; связь пространства и времени; функциональный анализ системы образов; различение повествовательных инстанций; доказательная трактовка финала; способность ответить на контраргумент. Критерии оцениваются раздельно.' },
      { number: 16, name: 'Повторная диагностика', content: 'Параллельный незнакомый фрагмент того же выбранного романа; проверяются композиция, повествовательный план, исторический контекст, доказательность и интерпретация. Учитывать иной тип задания, а не повторять тренировочный шаблон.' },
      { number: 17, name: 'Индивидуальный образовательный маршрут', content: 'Маршрут A — сюжет и хронология; B — композиция и жанр; C — историческое пространство и образы; D — нравственный выбор и повествователь; E — финал, альтернативные трактовки и самостоятельное сочинение. Ветвь маршрута привязана к одному выбранному роману.' },
      { number: 18, name: 'Комментарии учителю', content: 'Сначала зафиксировать, какой роман выбрали ученик и учитель; не выдавать второй роман за обязательную домашнюю работу. Сверить выбранное издание и локаторы. Исторические сведения проверять по источникам; художественный текст не использовать как прямой документ без оговорок. Не навязывать единственный ответ по финалу; отделять факт, исследовательскую гипотезу и интерпретацию. Урок 53 не включать в четыре часа.' },
      { number: 19, name: 'Материалы и подсказки ученику', content: 'Карточка выбранного издания; хронологическая карта; схема композиции; карта персонажей; таблица «исторический факт / художественное преобразование / исследовательская гипотеза»; шаблон анализа финала; матрица контраргумента; список источников с пределами их надёжности.' },
      { number: 20, name: 'Источники и нормативные основания', content: 'ФРП СОО «Литература», базовый уровень, 10–11 классы, 2025: тематический план, элемент 2.10, печатная стр. 74, 4 часа; поурочные уроки 49–52, урок 53 — развитие речи; кодификаторный элемент 2.10, печатная стр. 124. Дополнительное досье включает музейные материалы по истории текстов и рецензируемые исследования по каждой ветви. Научные трактовки — позиции для критического сопоставления, не обязательные ключи.' }
    ]
  },

  diagnostics: [
    {
      id: 'DIAG.LIT11.BULGAKOV.01',
      skillId: 'PROPOSED.LIT11.PROSE.NARRATIVE_ANALYSIS',
      stage: 'orientation_and_bibliographic_control',
      prompt: 'Укажи, какой один роман выбран — «Белая гвардия» или «Мастер и Маргарита». Запиши библиографические данные своего издания и объясни, какие сведения об издании, редакции или публикации важно проверить до анализа.',
      evidence: 'Однозначный выбор одного произведения, библиографическая запись и один вопрос для источниковой проверки.',
      scoring: ['точность выбора', 'библиографическая полнота', 'понимание границы между изданием и интерпретацией']
    },
    {
      id: 'DIAG.LIT11.BULGAKOV.02',
      skillId: 'PROPOSED.LIT11.BULGAKOV.CREATION_HISTORY.SOURCE_CHECK',
      stage: 'creation_history_and_source_criticism',
      prompt: 'Проверь одно утверждение об истории создания или публикации выбранного романа. Сопоставь два источника разных типов, укажи, что каждый из них подтверждает и где заканчиваются пределы его доказательности.',
      evidence: 'Таблица «утверждение — источник — подтверждение — ограничение» для двух источников.',
      scoring: ['происхождение источника', 'релевантность', 'корректность разграничения факта и гипотезы', 'точность вывода']
    },
    {
      id: 'DIAG.LIT11.BULGAKOV.03',
      skillId: 'PROPOSED.LIT11.BULGAKOV.GENRE_AND_COMPOSITION',
      stage: 'genre_and_composition',
      prompt: 'Построй краткую схему композиции выбранного романа. Отметь основные части/линии, временные переходы, вставные или параллельные повествования (если они есть) и объясни, как жанровые признаки взаимодействуют.',
      evidence: 'Композиционная схема с двумя-тремя текстовыми локаторами и объяснением их функции.',
      scoring: ['структурная точность', 'жанровая аргументация', 'функциональное объяснение', 'текстовая доказательность']
    },
    {
      id: 'DIAG.LIT11.BULGAKOV.04',
      skillId: 'PROPOSED.LIT11.BULGAKOV.HISTORICAL_SPACE',
      stage: 'historical_space_and_image_system',
      prompt: 'Объясни, как историческое время и пространство организуют выбранный роман. Проанализируй связь как минимум двух образов или персонажей с пространством/временным планом и отдели исторический факт от художественного преобразования.',
      evidence: 'Карта пространства и системы образов с текстовыми локаторами и контекстной ссылкой.',
      scoring: ['точность контекста', 'анализ пространственно-временной организации', 'функция образов', 'различение факта и художественной модели']
    },
    {
      id: 'DIAG.LIT11.BULGAKOV.05',
      skillId: 'PROPOSED.LIT11.BULGAKOV.MORAL_AND_CIVIC_CHOICE',
      stage: 'moral_and_civic_choice',
      prompt: 'Выбери эпизод, в котором персонаж принимает нравственное или гражданское решение. Сформулируй проблему, покажи не менее двух возможных оценок ситуации и обоснуй собственную позицию текстом.',
      evidence: 'Тезис, контраргумент и ответ на него с точными локаторами из выбранного романа.',
      scoring: ['точность ситуации', 'многоперспективность', 'аргументация', 'отсутствие подмены позиции героя авторской']
    },
    {
      id: 'DIAG.LIT11.BULGAKOV.06',
      skillId: 'PROPOSED.LIT11.BULGAKOV.FINALE_INTERPRETATION',
      stage: 'finale_and_transfer',
      prompt: 'Интерпретируй смысл финала выбранного романа, связав его с началом, композиционными линиями, системой образов и позицией повествователя. Приведи альтернативное прочтение и объясни, какие текстовые данные поддерживают или ограничивают его.',
      evidence: 'Самостоятельный аналитический ответ с двумя точными локаторами, альтернативной трактовкой и выводом.',
      scoring: ['целостность анализа', 'связь финала с композицией', 'точность локаторов', 'умение работать с альтернативой']
    }
  ],

  assessment: {
    dimensions: [
      'bibliographic_accuracy_and_source_quality',
      'genre_and_compositional_analysis',
      'historical_space_and_context',
      'image_system_and_moral_choice',
      'narrator_epic_panorama_and_finale',
      'argumentation_and_independent_transfer'
    ],
    scale: {
      min: 0,
      max: 3,
      descriptors: {
        0: 'Действие не проявлено или ответ не подтверждён текстом.',
        1: 'Есть отдельное наблюдение, но оно неточно или преимущественно пересказное.',
        2: 'Действие выполнено в целом верно; доказательства уместны, объяснение частично развёрнуто.',
        3: 'Самостоятельный точный анализ; функции деталей объяснены, учтена альтернатива и пределы контекста.'
      }
    },
    rule: 'Do not use one interpretation as a single correct key where the text admits multiple evidenced readings. Do not award a high score for plot summary without analysis.',
    weighting: 'No federal percentage weights or pass threshold are invented. Local weighting requires expert review and piloting.'
  },

  rightsAndSources: {
    rightsStatus: 'teacher_edition_review_required',
    policy: 'No full novels, extended quotations or unlicensed scans embedded. Teacher records the chosen legally accessible edition and text locators.',
    sourceKinds: ['official_FWP', 'official_bulgakov_museum', 'peer_reviewed_academic_article', 'library_or_archive_catalogue', 'teacher_selected_licensed_edition']
  }
};

export function validateGrade11BulgakovNovelModule(module = grade11BulgakovNovelModule) {
  const errors = [];
  const required = Array.from({ length: 20 }, (_, index) => index + 1);
  const fields = module?.module?.fields ?? [];
  const numbers = fields.map((field) => field.number);
  const lessons = module?.normativeBasis?.lessonPlan ?? [];
  const durationsValid = lessons.length === 4 && lessons.every((lesson) =>
    lesson.durationMinutes === 60 && lesson.phases.reduce((sum, phase) => sum + phase.minutes, 0) === 60
  );
  const selection = module?.manifest?.selectionRule;
  const options = module?.manifest?.novelOptions ?? [];
  if (!module?.manifest?.packageName) errors.push('manifest.packageName is required');
  if (module?.manifest?.grade !== 11) errors.push('module must target grade 11');
  if (module?.manifest?.durationHours !== 4) errors.push('normative duration must be four hours');
  if (module?.manifest?.normativeElement !== '2.10' || module?.manifest?.planningElement !== '2.10') errors.push('planning and content element 2.10 are required');
  if (selection !== 'ONE_NOVEL_ONLY' || options.length !== 2 || options[0] !== '«Белая гвардия»' || options[1] !== '«Мастер и Маргарита»') errors.push('exactly one of the two federal novel options must be available');
  if (module?.manifest?.normativeMinimum?.novels !== 1 || module?.manifest?.normativeMinimum?.bothNovelsRequired !== false) errors.push('module must not require both novels');
  if (module?.normativeBasis?.planning?.printedPage !== 74) errors.push('thematic plan printed page must be 74');
  if (module?.normativeBasis?.codifier?.printedPage !== 124) errors.push('codifier printed page must be 124');
  if (module?.normativeBasis?.planning?.hours !== 4) errors.push('thematic plan must allocate four hours');
  if (fields.length !== 20 || required.some((number) => !numbers.includes(number))) errors.push('all 20 methodic fields numbered 1–20 are required');
  if (fields.some((field) => !field.name?.trim() || !field.content?.trim())) errors.push('every methodic field needs a name and content');
  if (!durationsValid) errors.push('four 60-minute lessons with fully allocated phases are required');
  if (lessons.some((lesson, index) => lesson.number !== 49 + index)) errors.push('core lesson numbers must be 49–52');
  if (module?.normativeBasis?.relatedSpeechLesson?.number !== 53 || module?.normativeBasis?.relatedSpeechLesson?.countedInThematicHours !== false) errors.push('lesson 53 must remain outside the four thematic hours');
  if (module?.normativeBasis?.planning?.options?.length !== 2 || module?.normativeBasis?.planning?.bothRequired !== false) errors.push('thematic plan must retain one-of-two selection');
  if (module?.novelBranches?.whiteGuard?.selectionKey !== 'WHITE_GUARD' || module?.novelBranches?.masterAndMargarita?.selectionKey !== 'MASTER_AND_MARGARITA') errors.push('separate teaching branches for both novel choices are required');
  if ((module?.diagnostics?.length ?? 0) !== 6) errors.push('six diagnostic actions are required');
  if (module?.diagnostics?.some((item) => !item.id || !item.skillId || !item.prompt || !item.evidence || !Array.isArray(item.scoring))) errors.push('each diagnostic needs id, skillId, prompt, evidence and scoring');
  if (!module?.rightsAndSources?.policy?.includes('No full novels')) errors.push('copyright-safe source policy is required');
  if (module?.manifest?.status !== 'DRAFT / IN_REVIEW' || module?.module?.status !== 'DRAFT / IN_REVIEW') errors.push('new module must remain draft/in review');
  return { valid: errors.length === 0, errors };
}

export default grade11BulgakovNovelModule;
