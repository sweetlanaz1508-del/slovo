export const grade11AkhmatovaRequiemModule = {
  manifest: {
    packageName: 'SLOVO_GPT3_RU11_akhmatova_requiem_module',
    version: '0.1.0',
    developer: 'GPT-3',
    grade: 11,
    subject: 'literature',
    level: 'basic',
    normativeElement: '2.7',
    planningElement: '2.7',
    durationHours: 4,
    status: 'DRAFT / IN_REVIEW',
    moduleId: 'PROPOSED.LIT11.AKHMATOVA.LYRIC_WORLD_AND_REQUIEM',
    normativeMinimum: {
      selectedPoems: 3,
      requiredLongWork: 'Поэма «Реквием»',
      selectionRule: 'At least three poems selected within the Federal Working Programme; examples are illustrative and do not form a closed list.',
      examplesAreClosedList: false
    },
    examplePoems: [
      '«Песня последней встречи»',
      '«Сжала руки под темной вуалью…»',
      '«Смуглый отрок бродил по аллеям…»',
      '«Мне голос был. Он звал утешно…»',
      '«Не с теми я, кто бросил землю…»',
      '«Мужество»',
      '«Приморский сонет»',
      '«Родная земля»'
    ],
    recommendedSLOVOSelection: {
      poems: ['«Песня последней встречи»', '«Мне голос был. Он звал утешно…»', '«Мужество»'],
      status: 'TEACHER_CHOICE_EXAMPLE_NOT_NORMATIVE_LIST',
      rationale: 'The illustrative selection creates a contrast between intimate lyric, ethical-civic address and wartime/homeland themes; the teacher may select other programme poems.'
    },
    skillIds: [
      'PROPOSED.LIT11.AKHMATOVA.LOVE_LYRIC_AND_ADDRESS',
      'PROPOSED.LIT11.AKHMATOVA.CIVIC_VOICE_AND_HOMELAND',
      'PROPOSED.LIT11.AKHMATOVA.LYRIC_SPEAKER_AND_COLLECTIVE_VOICE',
      'PROPOSED.LIT11.AKHMATOVA.REQUIEM.COMPOSITION_AND_GENRE',
      'PROPOSED.LIT11.AKHMATOVA.REQUIEM.HISTORICAL_CONTEXT',
      'PROPOSED.LIT11.AKHMATOVA.POETIC_FORM_AND_SOUND',
      'PROPOSED.LIT11.AKHMATOVA.TEXTUAL_EVIDENCE_AND_INTERPRETATION',
      'PROPOSED.LIT11.AKHMATOVA.SOURCE_RESEARCH',
      'LIT.INFERENCE.JUSTIFY',
      'LIT.EVIDENCE.EXPLAIN',
      'META.SOURCE.CORROBORATE'
    ],
    copyrightPolicy: 'Do not embed complete protected poems or long quotations from Requiem. The teacher selects a legally accessible edition, records bibliographic metadata and provides the text through the authorised educational source.'
  },

  normativeBasis: {
    sourceTitle: 'Федеральная рабочая программа СОО «Литература», базовый уровень, 10–11 классы, 2025',
    year: 2025,
    officialUrl: 'https://edsoo.ru/wp-content/uploads/2025/07/2025_soo_frp_literatura_10_11_baz.pdf',
    grade: 11,
    thematicPlanning: {
      code: '2.7',
      printedPage: 69,
      hours: 4,
      exactRequirement: 'А.А. Ахматова. Стихотворения (не менее трех по выбору). Поэма «Реквием».',
      contentFocus: [
        'основные этапы жизни и творчества А.А. Ахматовой',
        'многообразие тематики лирики',
        'любовь как всепоглощающее чувство в лирике поэта',
        'гражданский пафос, тема Родины и судьбы в творчестве поэта',
        'история создания поэмы «Реквием»',
        'трагедия народа и поэта; смысл названия',
        'широта эпического обобщения и художественное своеобразие «Реквиема»'
      ]
    },
    contentCodifier: {
      code: '2.7',
      printedPage: 123,
      exactRequirement: 'А.А. Ахматова. Стихотворения (не менее трех по выбору). Поэма «Реквием».',
      examples: [
        '«Песня последней встречи»',
        '«Сжала руки под темной вуалью…»',
        '«Смуглый отрок бродил по аллеям…»',
        '«Мне голос был. Он звал утешно…»',
        '«Не с теми я, кто бросил землю…»',
        '«Мужество»',
        '«Приморский сонет»',
        '«Родная земля»'
      ],
      examplesAreClosedList: false
    },
    resultLinks: {
      status: 'module-level support, not proof of course-level mastery',
      codes: ['4', '5', '6', '7', '8', '9', '11', '12', '13'],
      note: 'Result 8 is assessed cumulatively through the separate course expressive-reading tracker (at least ten different works/fragments). Result 12 minimum 250 words applies to relevant essay tasks, not short diagnostics. Result 13 is evidenced through the separate course source-research portfolio. This module contributes evidence but does not close these course-level outcomes.'
    },
    officialLessonSequence: [
      { number: 36, durationMinutes: 60, focus: 'Основные этапы жизни и творчества; многообразие тематики лирики; любовь как всепоглощающее чувство' },
      { number: 37, durationMinutes: 60, focus: 'Гражданский пафос лирики; тема Родины и судьбы' },
      { number: 38, durationMinutes: 60, focus: 'История создания поэмы «Реквием»; трагедия народа и поэта; смысл названия' },
      { number: 39, durationMinutes: 60, focus: 'Широта эпического обобщения и художественное своеобразие поэмы «Реквием»' }
    ],
    lessonPlanBoundary: 'Уроки 40–41 посвящены подготовке и проведению контрольной работы по литературе первой половины XX века в целом. Это общий контрольный блок курса, не дополнительные тематические часы элемента 2.7.'
  },

  sourceReview: {
    status: 'PRELIMINARY_REFERENCES_FOR_TEACHER_REVIEW',
    sources: [
      {
        type: 'editorial_historical_study',
        author: 'О.Б. Василевская',
        title: '«…Под звон тюремных ключей». Ахматовский «Реквием»: из истории создания и издания',
        publication: 'Журнал «Наше наследие». № 102. 2012.',
        url: 'https://www.nn.media/magazine/102/504/',
        use: 'Documented account of the work’s creation, oral/memory transmission, clandestine circulation, foreign publication in 1963 and Soviet journal publications in 1987; the article notes textual and edition-history questions. Treat publication chronology as bibliographic evidence and verify any claim against the specific edition used.'
      },
      {
        type: 'archive_catalogue',
        organisation: 'Российский государственный архив литературы и искусства (РГАЛИ)',
        title: 'Ф. 13. Ахматова Анна Андреевна. Оп. 1. Ед. хр. 65. «Реквием. (1935–1940)»',
        url: 'https://rgali.ru/storage-unit/2396252',
        use: 'Archive catalogue describes a manuscript unit with date range 1935–1961. A catalogue card establishes the existence and metadata of an archival unit; it does not substitute for inspecting the manuscript or prove every textual variant.'
      },
      {
        type: 'national_library_catalogue',
        organisation: 'Российская государственная библиотека (РГБ)',
        title: 'А.А. Ахматова. «Реквием». Мюнхен: Товарищество зарубежных писателей, 1963. 23 с.',
        url: 'https://search.rsl.ru/ru/record/01000358432',
        use: 'Bibliographic record for the Munich 1963 book edition; use as an example of library-based verification and catalog citation.'
      },
      {
        type: 'peer_reviewed_academic_article',
        author: 'Е.Б. Дзапарова',
        title: 'Поэма А.А. Ахматовой «Реквием» в диалоге культур: проблемы перевода на осетинский язык',
        publication: 'Studia Litterarum. 2023. Т. 8. № 2. С. 220–241. DOI: 10.22455/2500-4247-2023-8-2-220-241.',
        url: 'https://doi.org/10.22455/2500-4247-2023-8-2-220-241',
        use: 'Research perspective for discussing translation, cultural transfer and limits of equivalence; it is not a normative teaching interpretation or a single answer key.'
      }
    ],
    interpretationPolicy: 'Do not reduce Requiem to a biographical document or one fixed formula. Distinguish the individual voice, the collective/memorial voice and the historical addressee; allow alternative genre and compositional readings when they are supported by the selected edition, text and verifiable context. Do not ask students to simulate or disclose family trauma.'
  },

  module: {
    id: 'PROPOSED.LIT11.AKHMATOVA.LYRIC_WORLD_AND_REQUIEM',
    title: 'А.А. Ахматова: любовная и гражданская лирика; поэма «Реквием»',
    status: 'DRAFT / IN_REVIEW',
    fields: [
      { number: 1, name: 'Название и идентичность темы', content: 'Предметный модуль объединяет не менее трёх стихотворений А.А. Ахматовой по выбору и обязательную поэму «Реквием». Лирические тексты и поэма рассматриваются как связанные, но композиционно и жанрово различные формы поэтического высказывания.' },
      { number: 2, name: 'Возрастные особенности и место темы в программе', content: '11 класс, базовый уровень, элемент 2.7, четыре часа. Учащиеся работают с многообразием лирических тем — от личного чувства до гражданской позиции и исторической памяти — и переходят к лиро-эпическому произведению, где индивидуальный голос соотносится с коллективным опытом.' },
      { number: 3, name: 'Планируемые предметные результаты', content: 'Ученик читает не менее трёх стихотворений Ахматовой по выбору и поэму «Реквием»; определяет идейно-эмоциональное содержание и ключевые проблемы; анализирует адресацию, мотивы любви, Родины и судьбы; объясняет художественные особенности лирического и лиро-эпического текста; раскрывает историю создания и публикации поэмы через проверяемые источники; анализирует композицию, многоголосие, эпическое обобщение и смысл названия; аргументирует интерпретацию текстом и различает факт, свидетельство и исследовательскую гипотезу.' },
      { number: 4, name: 'Навыки и микронавыки', content: 'PROPOSED.LIT11.AKHMATOVA.LOVE_LYRIC_AND_ADDRESS: анализировать ситуацию обращения, эмоциональное развитие и художественную деталь. PROPOSED.LIT11.AKHMATOVA.CIVIC_VOICE_AND_HOMELAND: раскрывать гражданский пафос и тему Родины/судьбы через текст. PROPOSED.LIT11.AKHMATOVA.LYRIC_SPEAKER_AND_COLLECTIVE_VOICE: различать индивидуальный лирический голос, коллективное «мы» и голос исторической памяти. PROPOSED.LIT11.AKHMATOVA.REQUIEM.COMPOSITION_AND_GENRE: анализировать композицию, жанровые признаки и эпическое обобщение. PROPOSED.LIT11.AKHMATOVA.REQUIEM.HISTORICAL_CONTEXT: проверять историю создания, передачи, публикации и редакции текста. PROPOSED.LIT11.AKHMATOVA.POETIC_FORM_AND_SOUND: объяснять функцию ритма, синтаксиса, повтора и интонации. PROPOSED.LIT11.AKHMATOVA.TEXTUAL_EVIDENCE_AND_INTERPRETATION: доказывать тезис текстовыми наблюдениями и учитывать альтернативные трактовки. PROPOSED.LIT11.AKHMATOVA.SOURCE_RESEARCH: использовать библиографические и архивные источники с указанием происхождения.' },
      { number: 5, name: 'Предварительные знания', content: 'Понятия лирического субъекта, адресата, мотива, композиции, лиро-эпического жанра, эпиграфа, посвящения, лирического цикла и поэмы; умение отличать биографический факт от художественного образа; начальные навыки поиска библиотечной и справочной информации.' },
      { number: 6, name: 'Входная диагностика', content: '20–25 минут, без оценки скорости. На коротких фрагментах из выбранных учителем стихотворений: (1) определить ситуацию речи и адресата; (2) объяснить развитие чувства через две детали; (3) различить личный и гражданский планы высказывания; (4) сформулировать проверяемый вопрос об историческом контексте; (5) указать, какой источник подходит для проверки библиографического утверждения. Фрагменты предоставляет учитель из правомерно доступного издания; полный текст «Реквиема» в пакет не встроен.' },
      { number: 7, name: 'Интерпретация результатов диагностики', content: 'Раздельно фиксируются: точность лирической ситуации; понимание адресации; анализ личного и гражданского планов; объяснение художественной формы; различение индивидуального и коллективного голоса; доказательность; источниковая грамотность. Называние темы без анализа формы — частичное свидетельство; биографический пересказ не заменяет интерпретацию; эмоциональная оценка исторического события не подменяет анализ поэмы.' },
      { number: 8, name: 'Пошаговое объяснение', content: 'Для стихотворения: ситуация речи → субъект и адресат → мотив/конфликт → образная система → интонация и композиция → функция ритма, синтаксиса и повтора → доказательный вывод. Для «Реквиема»: выбранное издание и его редакция → проверяемый исторический контекст → структура (эпиграф, прозаическая рамка, посвящение, вступление, центральная часть, эпилог — согласно конкретной редакции) → соотношение частного и коллективного голоса → мотив памяти/скорби/Родины → художественная форма и эпическое обобщение → вывод с обозначением границ источников.' },
      { number: 9, name: 'Алгоритм выполнения', content: 'Выбрать минимум три стихотворения по выбору учителя/ученика в пределах ФРП; зафиксировать издание; определить субъект, адресата, мотив и конфликт каждого текста; сопоставить личный и гражданский планы; прочитать «Реквием» по выбранному правомерному изданию; построить композиционную карту; проверить историю создания/публикации по двум разным типам источников; отделить установленный факт от воспоминания и исследовательской гипотезы; сформулировать интерпретацию с текстовыми основаниями.' },
      { number: 10, name: 'Упражнения от простого к сложному', content: 'A — определить лирическую ситуацию, адресата и ведущий мотив. B — объяснить функцию повтора, синтаксиса, ритма или образной детали. C — сопоставить любовную и гражданскую лирику без сведения к одной теме. D — разметить композицию «Реквиема» по выбранному изданию и исследовать переходы между индивидуальным и коллективным голосом. E — сравнить библиографические/архивные сведения о создании и публикации, обозначив пределы каждого источника.' },
      { number: 11, name: 'Самостоятельное применение', content: 'Подготовить аналитический ответ по одному выбранному стихотворению и «Реквиему»: тезис, текстовые доказательства, объяснение художественной функции, корректная историко-библиографическая опора. В рамках итогового сочинения по литературной теме выполнить соответствующий минимум ФРП 250 слов; этот объём не переносится на короткую диагностику.' },
      { number: 12, name: 'Перенос навыка', content: 'Перенести алгоритм на незнакомое стихотворение Ахматовой из доступного учителю издания или на незнакомый фрагмент поэмы. Ученик самостоятельно формулирует тезис, различает голоса, анализирует форму и проверяет необходимый контекст; альтернативное прочтение допустимо при доказательстве текстом.' },
      { number: 13, name: 'Типичные ошибки и причины', content: 'Сведение всей лирики к одной теме; отождествление биографического автора и лирического субъекта; прочтение коллективного голоса только как личной исповеди; пересказ исторического контекста вместо анализа; утверждение единственной «правильной» жанровой модели «Реквиема» без аргументов; смешение даты создания, восстановления, первой зарубежной публикации и публикации в советской периодике; опора на один недатированный интернет-пересказ; цитирование чужих воспоминаний как прямого авторского свидетельства.' },
      { number: 14, name: 'Педагогическая коррекция', content: 'При трудности с адресацией — карточка «кто говорит/кому/в какой ситуации»; при смешении автора и героя — сопоставить биографический факт и текстовую роль; при распаде темы — карта личного/гражданского/исторического планов; при трудности композиции — разметка частей по конкретному изданию; при источниковых ошибках — сопоставление каталога, архивной карточки и историко-литературного исследования; при перегрузке эмоционально тяжёлой темой — опора на форму, структуру и проверяемые факты без требуемого личного саморазоблачения ученика.' },
      { number: 15, name: 'Критерии освоения', content: 'Ученик соблюдает нормативный минимум чтения; точно определяет лирическую ситуацию и адресацию; анализирует разнообразие тем; различает индивидуальный и коллективный голос; объясняет композицию и художественное своеобразие «Реквиема»; проверяет историю текста по релевантным источникам; отделяет факт от гипотезы; строит доказательный вывод и допускает альтернативные интерпретации с основаниями.' },
      { number: 16, name: 'Повторная диагностика', content: 'Параллельное задание на другом стихотворении и новом участке «Реквиема»; повторно проверяются слабые микронавыки, источниковая точность и перенос. Повтор того же фрагмента с теми же подсказками не является независимым свидетельством.' },
      { number: 17, name: 'Индивидуальный образовательный маршрут', content: 'Маршрут A — ситуация речи и адресат; B — любовная лирика и эмоциональная композиция; C — гражданский пафос и тема Родины; D — голос, многоголосие и композиция «Реквиема»; E — источниковая проверка истории создания и публикации; продвинутый — сопоставление нескольких исследовательских трактовок жанра/композиции и текстологические вопросы конкретных изданий.' },
      { number: 18, name: 'Комментарии учителю', content: 'Не превращать примеры ФРП в закрытый список: нормативный минимум — три стихотворения по выбору плюс «Реквием». Не использовать поэму как повод требовать от ученика личного рассказа о семейных репрессиях или травме. Различать личную лирику, гражданскую позицию, голос матери и коллективную память. Историю создания и публикации преподавать по нескольким типам источников; точно разделять 1930-е годы создания, последующее восстановление/передачу текста, мюнхенское издание 1963 года и публикации в «Октябре»/«Неве» 1987 года. Указывать, что история списков и изданий создаёт текстологические вопросы; конкретный учебный текст привязывать к изданию.' },
      { number: 19, name: 'Материалы ученику', content: 'Карточка «субъект/адресат/мотив/ситуация»; карта тем любовной и гражданской лирики; схема композиции «Реквиема» по выбранному изданию; таблица «личный голос/коллективный голос/исторический адресат»; карточка проверки библиографического факта; сопоставление «источник — что подтверждает — предел доказательности».' },
      { number: 20, name: 'Источники и нормативные основания', content: 'ФРП СОО «Литература», базовый уровень, 10–11 классы, 2025: тематический план, код 2.7, 4 часа, печатная стр. 69; поурочное планирование, уроки 36–39, печатная стр. 110; кодификатор, элемент 2.7, печатная стр. 123. О.Б. Василевская, «…Под звон тюремных ключей», Наше наследие, №102, 2012 — история создания/издания; каталог РГАЛИ ф.13, оп.1, ед.хр.65 — архивная карточка «Реквием»; каталог РГБ — запись мюнхенского издания 1963 года; Е.Б. Дзапарова, Studia Litterarum, 2023, т.8, №2, с.220–241 — перевод и культурный диалог. Научные и библиографические источники дают проверяемые свидетельства, но не единственные ключи интерпретации.' }
    ]
  },

  lessons: [
    {
      number: 1,
      officialLesson: 36,
      durationMinutes: 60,
      focus: 'Основные этапы творчества и многообразие лирики: любовное чувство и лирический адресат',
      phases: [
        { minutes: 8, title: 'Входная диагностика', action: 'Определить ситуацию речи и адресата на коротком фрагменте выбранного стихотворения.' },
        { minutes: 12, title: 'Контекст', action: 'Установить минимальный проверяемый биографико-литературный контекст, не подменяя им чтение.' },
        { minutes: 18, title: 'Любовная лирика', action: 'Проследить развитие переживания и функцию художественной детали в одном или двух выбранных стихотворениях.' },
        { minutes: 17, title: 'Форма и интонация', action: 'Объяснить роль синтаксиса, повтора, ритма и композиции.' },
        { minutes: 5, title: 'Выход', action: 'Сформулировать тезис о своеобразии любовной лирики с текстовыми основаниями.' }
      ]
    },
    {
      number: 2,
      officialLesson: 37,
      durationMinutes: 60,
      focus: 'Гражданский пафос, тема Родины и судьбы',
      phases: [
        { minutes: 8, title: 'Актуализация', action: 'Развести личное переживание, гражданское обращение и исторический адресат.' },
        { minutes: 17, title: 'Стихотворения о Родине и судьбе', action: 'Сопоставить выбранные стихотворения по мотивам, субъекту и интонации.' },
        { minutes: 17, title: 'Гражданский голос', action: 'Исследовать, как художественная форма создаёт позицию и не сводится к декларации.' },
        { minutes: 13, title: 'Выразительное чтение', action: 'Обосновать интонацию, темп и паузы через смысловую структуру текста.' },
        { minutes: 5, title: 'Выход', action: 'Сформулировать доказательный вывод о теме Родины и судьбы.' }
      ]
    },
    {
      number: 3,
      officialLesson: 38,
      durationMinutes: 60,
      focus: 'История создания «Реквиема»: трагедия народа и поэта; смысл названия',
      phases: [
        { minutes: 8, title: 'Источниковая постановка', action: 'Сформулировать вопрос об истории создания/публикации и определить типы источников для проверки.' },
        { minutes: 15, title: 'Хронология текста', action: 'Различить даты создания отдельных частей, восстановления/передачи, зарубежного издания и публикации в советской периодике.' },
        { minutes: 17, title: 'Трагедия человека и народа', action: 'Проанализировать соотношение личного и коллективного плана без биографического редукционизма.' },
        { minutes: 15, title: 'Смысл названия', action: 'Сопоставить возможные смысловые уровни названия и жанровые ожидания реквиема.' },
        { minutes: 5, title: 'Выход', action: 'Отделить установленный факт от исследовательской интерпретации.' }
      ]
    },
    {
      number: 4,
      officialLesson: 39,
      durationMinutes: 60,
      focus: 'Широта эпического обобщения и художественное своеобразие «Реквиема»',
      phases: [
        { minutes: 8, title: 'Композиционная карта', action: 'Разметить структуру по выбранному изданию, включая эпиграф, рамочные части, центральную композицию и эпилог.' },
        { minutes: 16, title: 'Голоса и адресаты', action: 'Проследить переход между индивидуальным, материнским и коллективным голосом.' },
        { minutes: 16, title: 'Художественная форма', action: 'Исследовать интонацию, повторы, ритм, синтаксис, жанровые отсылки и эпическое обобщение.' },
        { minutes: 15, title: 'Интеграция', action: 'Связать лирику выбранных стихотворений с памятью, Родиной, судьбой и художественным миром поэмы.' },
        { minutes: 5, title: 'Выход', action: 'Сформулировать целостный тезис с доказательствами и оговоркой о выбранной редакции текста.' }
      ]
    }
  ],

  diagnostics: [
    {
      id: 'DIAG.LIT11.AKHMATOVA.01',
      skillId: 'PROPOSED.LIT11.AKHMATOVA.LOVE_LYRIC_AND_ADDRESS',
      stage: 'lyric_orientation',
      prompt: 'В выбранном стихотворении определи ситуацию речи и адресата. Проследи, как чувство развивается через две детали, синтаксическое решение или повтор.',
      evidence: 'Тезис о ситуации речи и эмоциональном движении; две текстовые опоры.',
      scoring: ['точность адресации', 'объяснение развития чувства', 'функциональный анализ детали/формы']
    },
    {
      id: 'DIAG.LIT11.AKHMATOVA.02',
      skillId: 'PROPOSED.LIT11.AKHMATOVA.CIVIC_VOICE_AND_HOMELAND',
      stage: 'civic_interpretation',
      prompt: 'В одном из выбранных стихотворений объясни гражданский план, тему Родины или судьбы. Не ограничивайся пересказом исторического контекста: покажи, как позиция создаётся художественной формой.',
      evidence: 'Тезис о гражданском/историческом плане и текстовые доказательства.',
      scoring: ['точность тематического вывода', 'связь позиции с формой', 'доказательность']
    },
    {
      id: 'DIAG.LIT11.AKHMATOVA.03',
      skillId: 'PROPOSED.LIT11.AKHMATOVA.REQUIEM.HISTORICAL_CONTEXT',
      stage: 'source_verification',
      prompt: 'Проверь два утверждения об истории создания и публикации «Реквиема» по двум разным типам источников (например, библиотечный каталог и историко-литературная статья). Укажи, что именно подтверждает каждый источник и какие границы у вывода.',
      evidence: 'Две библиографические записи/ссылки, даты обращения, сопоставление доказательств и ограничения.',
      scoring: ['происхождение и релевантность источников', 'точность хронологии', 'различение факта и гипотезы']
    },
    {
      id: 'DIAG.LIT11.AKHMATOVA.04',
      skillId: 'PROPOSED.LIT11.AKHMATOVA.REQUIEM.COMPOSITION_AND_GENRE',
      stage: 'long_poem_structure',
      prompt: 'Построй композиционную карту «Реквиема» по используемому изданию. Объясни, как соотносятся рамочные части, центральная последовательность и эпилог; отметь, если структура или нумерация в издании имеют особенности.',
      evidence: 'Композиционная карта с точными разделами/локаторами и объяснением их функций.',
      scoring: ['точность структуры по конкретной редакции', 'объяснение переходов', 'связь формы и эпического обобщения']
    },
    {
      id: 'DIAG.LIT11.AKHMATOVA.05',
      skillId: 'PROPOSED.LIT11.AKHMATOVA.LYRIC_SPEAKER_AND_COLLECTIVE_VOICE',
      stage: 'voice_and_memory',
      prompt: 'На выбранном фрагменте определи, кто говорит и к кому обращается текст. Объясни, как индивидуальный голос соотносится с коллективной памятью; приведи текстовые основания.',
      evidence: 'Различение говорящего/адресата и тезис о соотношении личного и коллективного голосов.',
      scoring: ['точность речевых ролей', 'понимание многоголосия', 'доказательность']
    },
    {
      id: 'DIAG.LIT11.AKHMATOVA.06',
      skillId: 'PROPOSED.LIT11.AKHMATOVA.POETIC_FORM_AND_SOUND',
      stage: 'transfer_and_synthesis',
      prompt: 'На незнакомом фрагменте «Реквиема» или ранее не разобранном стихотворении сформулируй тезис и объясни функцию двух формальных особенностей (ритм, синтаксис, повтор, интонация или композиция). Укажи, как они поддерживают смысл.',
      evidence: 'Самостоятельный аналитический комментарий с двумя текстовыми деталями и объяснением функции.',
      scoring: ['самостоятельность интерпретации', 'функциональный анализ формы', 'точность текстовых опор']
    }
  ],

  assessment: {
    dimensions: ['lyric_situation_and_address', 'love_lyric', 'civic_voice_and_homeland', 'requiem_composition_and_genre', 'historical_source_accuracy', 'textual_evidence_and_interpretation'],
    rubric: {
      scale: '0–3 по каждому измерению; авторская диагностическая рубрика SLOVO, не федеральная шкала',
      levels: {
        '0': 'Действие не проявлено или ответ не относится к заданию.',
        '1': 'Есть отдельное наблюдение, но оно неточно, не объяснено или не подтверждено источником/текстом.',
        '2': 'Действие в основном выполнено верно; есть релевантное основание, но анализ неполон или не учитывает существенное различие/ограничение.',
        '3': 'Точный самостоятельный анализ; функция формы объяснена; источник/издание указаны; вывод соразмерен доказательствам и допускает обоснованные альтернативы.'
      }
    },
    rule: 'A biography or historical summary does not substitute for close reading. Recitation alone does not establish interpretation. A correct source date does not prove a literary claim unless the source is relevant to that claim.',
    weighting: 'No federal numerical weighting or pass threshold is assigned by this module. Weights and mastery thresholds require subject-expert review and classroom piloting.'
  },

  rightsAndSources: {
    rightsStatus: 'unknown_until_edition_review',
    policy: 'Do not embed complete poems, complete Requiem, or long quotations. Teacher selects a legally accessible edition and records bibliographic metadata, version and page/section locator.',
    sourceKinds: ['official_FWP', 'archive_catalogue', 'national_library_catalogue', 'peer_reviewed_literary_research', 'editorial_historical_study', 'licensed_school_edition']
  }
};

export function validateGrade11AkhmatovaRequiemModule(module = grade11AkhmatovaRequiemModule) {
  const errors = [];
  const required = Array.from({ length: 20 }, (_, index) => index + 1);
  const fields = module?.module?.fields ?? [];
  const numbers = fields.map((field) => field.number);
  const lessons = module?.lessons ?? [];
  if (!module?.manifest?.packageName) errors.push('manifest.packageName is required');
  if (module?.manifest?.grade !== 11) errors.push('module must target grade 11');
  if (module?.manifest?.durationHours !== 4) errors.push('normative duration must be 4 hours');
  if (module?.manifest?.normativeMinimum?.selectedPoems !== 3) errors.push('minimum must include at least three selected poems');
  if (module?.manifest?.normativeMinimum?.requiredLongWork !== 'Поэма «Реквием»') errors.push('Requiem must remain a required long work');
  if (module?.manifest?.normativeMinimum?.examplesAreClosedList !== false) errors.push('illustrative poem list must remain open-choice');
  if (module?.normativeBasis?.thematicPlanning?.code !== '2.7') errors.push('thematic planning element 2.7 is required');
  if (module?.normativeBasis?.contentCodifier?.code !== '2.7') errors.push('content codifier element 2.7 is required');
  if (module?.normativeBasis?.thematicPlanning?.printedPage !== 69) errors.push('thematic planning printed page must be 69');
  if (module?.normativeBasis?.contentCodifier?.printedPage !== 123) errors.push('content codifier printed page must be 123');
  if (module?.normativeBasis?.thematicPlanning?.hours !== 4) errors.push('thematic planning hours must be 4');
  if (fields.length !== 20 || required.some((number) => !numbers.includes(number))) errors.push('all 20 methodic fields numbered 1–20 are required');
  if (fields.some((field) => !field.name?.trim() || !field.content?.trim())) errors.push('every methodic field must have a name and content');
  if (lessons.length !== 4) errors.push('four lesson plans are required for the four-hour block');
  if (lessons.some((lesson) => lesson.durationMinutes !== 60 || lesson.phases.reduce((sum, phase) => sum + phase.minutes, 0) !== 60)) errors.push('each core lesson must account for 60 minutes');
  if (JSON.stringify(lessons.map((lesson) => lesson.officialLesson)) !== JSON.stringify([36,37,38,39])) errors.push('core lesson sequence must match official lessons 36–39');
  if ((module?.diagnostics?.length ?? 0) !== 6) errors.push('six diagnostic actions are required');
  if (module?.diagnostics?.some((item) => !item.id || !item.skillId || !item.prompt || !item.evidence)) errors.push('each diagnostic item needs id, skillId, prompt and evidence');
  if (module?.normativeBasis?.lessonPlanBoundary?.includes('не дополнительные тематические часы') !== true) errors.push('lessons 40–41 must be marked as cross-course assessment, not extra hours');
  if (!module?.rightsAndSources?.policy?.includes('Do not embed complete poems')) errors.push('copyright-safe poetry policy is required');
  if (!module?.assessment?.rubric?.levels?.['0'] || !module?.assessment?.rubric?.levels?.['3']) errors.push('rubric must define levels 0–3');
  if (module?.assessment?.weighting?.includes('No federal numerical weighting') !== true) errors.push('must not invent a federal numerical weighting or pass threshold');
  if (module?.sourceReview?.sources?.length < 3) errors.push('at least three source types are required for the source review');
  if (module?.sourceReview?.sources?.some((source) => !source.type || !source.title || !source.url || !source.use)) errors.push('every source review entry needs type, title, URL and use');
  if (module?.sourceReview?.interpretationPolicy?.includes('Do not reduce Requiem to a biographical document') !== true) errors.push('Requiem must not be reduced to biography alone');
  if (!module?.normativeBasis?.resultLinks?.note?.includes('Result 8 is assessed cumulatively')) errors.push('expressive reading result must remain cumulative in the separate course tracker');
  return { valid: errors.length === 0, errors };
}

export default grade11AkhmatovaRequiemModule;
