/**
 * SLOVO grade 11 cross-curriculum module for subject result 10.
 * Compares Platonov's The Foundation Pit, Bradbury's Fahrenheit 451,
 * and Truffaut's 1966 film adaptation of Bradbury's novel.
 * No protected literary passages, film frames, or clips are embedded.
 */

export const grade11ComparativeLiteratureFilmModule = {
  manifest: {
    packageName: 'SLOVO_GPT3_RU11_comparative_literature_film_module',
    version: '0.1.0',
    developer: 'GPT-3',
    grade: 11,
    subject: 'literature',
    level: 'basic',
    status: 'DRAFT / IN_REVIEW',
    moduleId: 'PROPOSED.LIT11.COMPARATIVE.PLATONOV_BRADBURY_TRUFFAUT',
    subjectResultCode: '10',
    normativeContentElements: ['2.11', '5.1'],
    courseLevel: true,
    additionalFederalHours: 0,
    durationModel: 'Integrated cross-topic sequence embedded in existing Platonov and foreign-prose study; teacher schedules comparison without adding hours to the 102-hour FPR allocation.',
    copyrightPolicy: 'No complete novels, long quotations, film files, or film clips are embedded. Teacher uses legally accessible editions and authorized film access; metadata and analysis prompts only.'
  },

  normativeBasis: {
    sourceTitle: 'Федеральная рабочая программа СОО «Литература», базовый уровень, 10–11 классы',
    year: 2025,
    officialUrl: 'https://edsoo.ru/wp-content/uploads/2025/07/2025_soo_frp_literatura_10_11_baz.pdf',
    grade: 11,
    subjectResult: {
      code: '10',
      printedPage: 122,
      exactRequirement: 'Умение самостоятельно сопоставлять произведения русской и зарубежной литературы и сравнивать их с художественными интерпретациями в других видах искусств (графика, живопись, театр, кино, музыка и другие).'
    },
    contentElements: [
      {
        code: '2.11',
        printedPage: 124,
        title: 'А.П. Платонов. Рассказы и повести',
        selection: 'Одно произведение по выбору; «Котлован» указан ФРП как пример.',
        lessonAnchors: [54, 55],
        note: 'ФРП examples are open, not a compulsory closed list.'
      },
      {
        code: '5.1',
        printedPage: 126,
        title: 'Зарубежная проза XX века',
        selection: 'Одно произведение по выбору; «451 градус по Фаренгейту» Р. Брэдбери указан ФРП как пример.',
        lessonAnchors: [96, 97],
        note: 'Bradbury is one example in the open selection.'
      }
    ],
    boundaries: [
      'Subject result code 10 is a course-level result, not a new content element and not a replacement for content elements 2.11 or 5.1.',
      'The selected Platonov/Bradbury pair is a SLOVO pilot choice. The FPR does not prescribe this exact pair or Truffaut’s film.',
      'The film is an adaptation of Bradbury, not of Platonov. Compare both literary works with each other, then compare Bradbury’s novel with its own film adaptation.',
      'The integrated activity is scheduled within existing course study; it does not add a federal hour or reallocate the annual 102-hour total by itself.'
    ]
  },

  sourceDossier: {
    platonov: {
      work: 'А.П. Платонов. «Котлован»',
      fprPosition: 'FPR content element 2.11; one Platonov work by choice, the novel is an example.',
      scholarlySource: {
        title: 'A Companion to Andrei Platonov’s The Foundation Pit',
        author: 'Thomas Seifrid',
        publisher: 'Academic Studies Press',
        year: 2009,
        url: 'https://www.jstor.org/stable/j.ctt1zxsjhv',
        use: 'Scholarly framework for the utopian project, first Five-Year Plan and collectivization context, and the text’s tension between utopian aspiration and despair.',
        limitation: 'Critical lens, not a ready-made answer or substitute for close reading.'
      },
      secondaryArticle: {
        title: 'Scatology and Eschatology: The Recovery of the Flesh in Andrei Platonov’s Happy Moscow',
        author: 'Keith Livers',
        journal: 'Slavic Review',
        volume: 59,
        issue: 1,
        year: 2000,
        pages: '154–182',
        doi: '10.2307/2696908',
        url: 'https://www.cambridge.org/core/journals/slavic-review/article/abs/scatology-and-eschatology-the-recovery-of-the-flesh-in-andrei-platonovs-happy-moscow/9F25BC7AB682D1B3AAEEA8D03F39D46A',
        use: 'Contextual example of academic discussion of Platonov’s literary treatment of utopian projects.',
        limitation: 'The article’s primary work is Happy Moscow; do not present it as an article exclusively about The Foundation Pit.'
      }
    },
    bradbury: {
      work: 'Рэй Брэдбери. «451 градус по Фаренгейту»',
      fprPosition: 'FPR content element 5.1; one work of twentieth-century foreign prose by choice; Bradbury is an example.',
      sourcePolicy: 'Use a legally accessible school or library edition. Bibliographic and translation data must be recorded for the selected edition; do not treat translations as interchangeable.'
    },
    film: {
      title: 'Fahrenheit 451',
      director: 'François Truffaut',
      year: 1966,
      adaptedFrom: 'Ray Bradbury, Fahrenheit 451',
      authoritativeCatalogue: {
        institution: 'Bibliothèque nationale de France',
        url: 'https://catalogue.bnf.fr/ark:/12148/cb13562115g',
        use: 'Confirms the film as a 1966 British fiction film directed by François Truffaut and adapted from Bradbury’s novel.',
        limitation: 'A catalogue authority record confirms identity/attribution, not interpretation or all production details.'
      },
      scholarlyChapter: {
        title: 'Fahrenheit 451 (1966)',
        author: 'Anne Gillain',
        book: 'Totally Truffaut: 23 Films for Understanding the Man and the Filmmaker',
        publisher: 'Oxford University Press',
        year: 2021,
        pages: '67–76',
        doi: '10.1093/oso/9780197536308.003.0007',
        url: 'https://academic.oup.com/book/41541/chapter-abstract/352990892',
        use: 'Scholarly starting point for analysis of fairy-tale style, simplified characterization, colour design and recurring visual motifs.',
        limitation: 'One critical interpretation; learners should develop and justify their own reading from the selected scenes.'
      }
    },
    sourceRules: [
      'Use scholarship as a critical perspective that students can test, not as a single correct interpretation.',
      'Differentiate the literary work, translation, film adaptation, catalogue record, scholarly argument and the student’s own interpretation.',
      'Do not infer direct influence from one work to another unless a reliable source supports it.',
      'Do not collapse The Foundation Pit and Fahrenheit 451 into the same genre or historical situation. Comparison must identify differences as carefully as similarities.',
      'Cite scene/timecode and the version of the film used; timecodes may differ between editions.',
      'Check the precise school/library editions and rights status before distributing extracts or screenings.'
    ]
  },

  module: {
    id: 'PROPOSED.LIT11.COMPARATIVE.PLATONOV_BRADBURY_TRUFFAUT',
    title: 'От утопического проекта к контролю над чтением: «Котлован», «451 градус по Фаренгейту» и киноинтерпретация Трюффо',
    status: 'DRAFT / IN_REVIEW',
    fields: [
      { number: 1, name: 'Название и идентичность темы', content: 'Межтематический модуль сопоставления одного русского и одного зарубежного литературного произведения и художественной интерпретации зарубежного произведения в кино. Кандидат ID остаётся PROPOSED.' },
      { number: 2, name: 'Возрастные особенности и место в программе', content: '11 класс, базовый уровень. Опирается на изучение Платонова по элементу 2.11 (уроки 54–55) и зарубежной прозы по элементу 5.1 (уроки 96–97). Модуль собирает эти две самостоятельные позиции вокруг предметного результата 10; он не добавляет часов к ФРП и не заменяет отдельное изучение каждого произведения.' },
      { number: 3, name: 'Планируемые результаты', content: 'Ученик самостоятельно формулирует основание сопоставления, находит доказательства в двух литературных текстах, выявляет сходство и различие их художественных миров, затем сопоставляет роман Брэдбери с фильмом Трюффо как отдельной интерпретацией того же романа и объясняет, как средства кино создают смысл.' },
      { number: 4, name: 'Навыки и микронавыки', content: 'Формулировать сравнительный вопрос; различать эпоху, жанр, повествовательную оптику и авторскую стратегию; анализировать мотивы коллективного проекта, социального устройства, контроля/знания и человеческого достоинства; объяснять композицию и речевую организацию прозы; анализировать кадр, мизансцену, цвет, монтаж, звук и актёрское исполнение; различать адаптацию и иллюстрацию; подтверждать выводы точными текстовыми и визуальными наблюдениями.' },
      { number: 5, name: 'Предварительные знания', content: 'Знакомство с выбранными произведениями; базовые понятия композиции, повествователя, образа, мотива, жанра; базовые понятия киноязыка (кадр, план, мизансцена, монтаж, звук). Если учащийся не читал одно из произведений, сначала организуется чтение, а не имитация сравнения по кратким пересказам.' },
      { number: 6, name: 'Входная диагностика', content: 'Ученик формулирует, что можно и чего нельзя сравнивать в двух произведениях, предлагает одну гипотезу о сходстве/различии и называет необходимое текстовое доказательство. Отдельно определяет, какие признаки фильма относятся к киноформе, а какие к фабуле.' },
      { number: 7, name: 'Интерпретация результатов диагностики', content: 'Раздельно фиксируются: самостоятельность основания сравнения; точность понимания обоих произведений; текстовая доказательность; внимание к различиям; понимание адаптации; анализ киноформы; корректность источников. Общая тема «контроль общества» без анализа исторических и художественных различий не считается полноценным сравнением.' },
      { number: 8, name: 'Пошаговое объяснение', content: 'Шаг 1: определить, какие два литературных произведения сопоставляются и почему. Шаг 2: кратко зафиксировать контекст каждой работы. Шаг 3: выбрать сравнительную ось, не приписывая произведениям одинаковую эпоху, жанр или идеологический контекст. Шаг 4: собрать по каждой работе текстовые доказательства. Шаг 5: сформулировать сходства и различия. Шаг 6: отдельно сравнить роман Брэдбери с фильмом Трюффо. Шаг 7: установить, что изменено, опущено или визуально переосмыслено. Шаг 8: создать итоговый доказательный вывод.' },
      { number: 9, name: 'Алгоритм выполнения', content: 'СРАВНИТЕЛЬНЫЙ ВОПРОС → ОСЬ СРАВНЕНИЯ → КОНТЕКСТ A/B → ТЕКСТОВОЕ СВИДЕТЕЛЬСТВО A/B → СХОДСТВО → РАЗЛИЧИЕ → ФИЛЬМ КАК АДАПТАЦИЯ → КИНОЯЗЫК → ВЫВОД С ГРАНИЦАМИ.' },
      { number: 10, name: 'Упражнения от простого к сложному', content: 'Уровень A: составить две карточки произведений без оценочных ярлыков. Уровень B: сравнить мотив коллективного проекта/устройства общества на основе выбранных эпизодов. Уровень C: объяснить различие повествовательной оптики и языковой организации. Уровень D: сопоставить один эпизод романа Брэдбери с соответствующей сценой фильма, указав различия средств. Уровень E: защитить самостоятельный сравнительный тезис с доказательствами.' },
      { number: 11, name: 'Самостоятельное применение', content: 'Ученик самостоятельно выбирает одну ось сравнения и собирает по два доказательства из каждого литературного текста. Для фильма выбирает сцену, записывает версию и таймкод, затем анализирует минимум два средства киноязыка и их эффект.' },
      { number: 12, name: 'Перенос навыка', content: 'На новом фрагменте одного из произведений или другой сцене адаптации ученик переносит алгоритм: устанавливает основание сравнения, находит доказательство и объясняет различие выразительных средств. Нельзя оценивать перенос только по запоминанию сюжета.' },
      { number: 13, name: 'Типичные ошибки и причины', content: 'Сведение двух произведений к одному жанру/историческому контексту; сравнение только по общей теме; трактовка фильма как буквального пересказа; подмена анализа кадра пересказом сцены; приписывание автору/режиссёру неподтверждённых намерений; игнорирование перевода и редакции; использование критической статьи как единственного ключа.' },
      { number: 14, name: 'Педагогическая коррекция', content: 'При поверхностном сходстве — таблица «общий мотив / различный исторический контекст / разные художественные решения». При пересказе — шаблон «наблюдение → форма → эффект → вывод». При слабом киноанализе — стоп-кадр и схема «кадр/звук/монтаж/мизансцена». При недоказанном контексте — источник-карточка с пределами подтверждения. При навязанной трактовке — две альтернативные гипотезы с проверкой по произведению.' },
      { number: 15, name: 'Критерии освоения', content: 'Ученик сам задаёт ось сравнения; точно опирается на оба литературных произведения; анализирует сходства и различия; рассматривает кино как самостоятельную интерпретацию; объясняет минимум два элемента киноязыка; отличает источник и свою трактовку; строит связный итоговый тезис. Авторская рубрика 0–3 по каждому измерению не является федеральной шкалой.' },
      { number: 16, name: 'Повторная диагностика', content: 'На новой сцене фильма или новом отрывке из одного литературного текста ученик самостоятельно повторяет цикл сравнения. Сопоставление должно включать два разных литературных источника и одну художественную интерпретацию в другом виде искусства; оценивается именно способ, а не узнавание примера.' },
      { number: 17, name: 'Индивидуальный образовательный маршрут', content: 'Маршрут A — чтение и понимание первого произведения; B — чтение и понимание второго; C — сравнительный анализ с готовой осью; D — самостоятельный выбор основания сравнения; E — сопоставление текста и киноформы; продвинутый маршрут — мини-исследование изменений повествовательной перспективы и визуальной символики в адаптации.' },
      { number: 18, name: 'Комментарии учителю', content: 'Не показывать фильм вместо чтения романа Брэдбери. Не использовать короткий трейлер вместо полноценной художественной интерпретации. Не приравнивать Платонова к антиутопии Брэдбери без аргументации. Уточнить издание романа, перевод, версию фильма и таймкоды выбранных сцен. Предусмотреть возможность сравнения с другой законно доступной экранной версией или произведением искусства, если выбранная версия Трюффо недоступна.' },
      { number: 19, name: 'Учебные материалы', content: 'Карточка произведения А.П. Платонова; карточка произведения Р. Брэдбери с данными перевода; таблица сравнения; карта историко-культурного контекста; лист анализа киноэпизода; карточка проверки источников; рубрика; шаблон итогового ответа. Полные тексты, кадры и видеоклипы в архив не включаются.' },
      { number: 20, name: 'Источники и нормативные основания', content: 'ФРП базового уровня, 2025: предметный результат 10, печатная стр. 122; Платонов, элемент 2.11, стр. 124, уроки 54–55; зарубежная проза, элемент 5.1, стр. 126, уроки 96–97. Внешние источники: BnF catalogue authority for Truffaut 1966 film and Bradbury adaptation; Anne Gillain, Oxford University Press 2021 chapter; Thomas Seifrid, A Companion to Andrei Platonov’s The Foundation Pit, Academic Studies Press, 2009. These are context and bibliography, not mandatory interpretations.' }
    ]
  },

  comparisonAxes: [
    {
      id: 'AXIS_UTOPIA_SOCIAL_ORDER',
      label: 'Проект будущего и устройство общества',
      questions: ['Какой общественный проект формулируется или подразумевается?', 'Какие обещания он даёт?', 'Какие человеческие последствия видны в тексте?', 'Как художественная форма усложняет оценку?'],
      caution: 'Do not equate Platonov’s historical and literary setting with Bradbury’s speculative fictional society.'
    },
    {
      id: 'AXIS_KNOWLEDGE_LANGUAGE',
      label: 'Знание, язык и контроль',
      questions: ['Как распределяется доступ к знанию?', 'Как язык организует или ограничивает мысль?', 'Как персонажи соотносятся с книгой, речью и памятью?'],
      caution: 'Compare specific textual mechanisms, not only the general theme of censorship.'
    },
    {
      id: 'AXIS_HUMAN_AGENCY',
      label: 'Личность и коллектив',
      questions: ['Что происходит с индивидуальным опытом внутри коллективной задачи?', 'Как показаны сомнение, выбор и несогласие?', 'Какие человеческие детали сопротивляются абстрактной схеме?'],
      caution: 'Avoid reducing either novel to a single political slogan.'
    },
    {
      id: 'AXIS_NARRATIVE_FORM',
      label: 'Повествование и язык',
      questions: ['Кто организует читательское восприятие?', 'Какие особенности языка и композиции влияют на дистанцию/сочувствие?', 'Как образность и ирония меняют смысл?'],
      caution: 'Platonov’s distinctive syntax and Bradbury’s narrative techniques must be analyzed separately before comparison.'
    }
  ],

  filmAnalysisGuide: {
    filmIdentity: 'Fahrenheit 451 (1966), directed by François Truffaut; adapted from Ray Bradbury’s novel.',
    sceneSelection: 'Teacher selects two or three scenes from an authorized copy and records edition, timecode, and duration.',
    dimensions: [
      { id: 'FRAMING', label: 'Кадр и план', prompt: 'Что зритель видит и чего не видит? Как кадр распределяет внимание?' },
      { id: 'MISE_EN_SCENE', label: 'Мизансцена и пространство', prompt: 'Как расположение людей и предметов в кадре задаёт отношения и власть?' },
      { id: 'COLOUR_LIGHT', label: 'Цвет и свет', prompt: 'Как цвет/свет создаёт эмоциональный или символический эффект?' },
      { id: 'EDITING', label: 'Монтаж и темп', prompt: 'Как соединение планов организует время, напряжение и смысл?' },
      { id: 'SOUND_MUSIC', label: 'Звук и музыка', prompt: 'Что добавляют речь, шум, тишина и музыка по сравнению с чтением?' },
      { id: 'PERFORMANCE', label: 'Актёрское исполнение', prompt: 'Какие значения создаются жестом, взглядом, паузой и интонацией?' }
    ],
    adaptationQuestions: [
      'Что фильм сохраняет из романа?',
      'Что сокращено, переставлено или визуально переосмыслено?',
      'Какие смыслы становятся сильнее или слабее в киноформе?',
      'Какой эффект создают именно киноязык и исполнение, а не только сюжет?',
      'Какую альтернативную трактовку сцены можно обосновать?'
    ]
  },

  diagnostics: [
    { id: 'DIAG.LIT11.COMP.01', stage: 'orientation', prompt: 'Сформулируй основание, по которому «Котлован» и «451 градус по Фаренгейту» можно сопоставить. Назови одно существенное различие, которое нельзя стирать.', evidence: 'Сравнительный вопрос и начальная гипотеза с явным различием.', scoring: ['самостоятельность вопроса', 'корректность различий', 'точность формулировки'] },
    { id: 'DIAG.LIT11.COMP.02', stage: 'textual_analysis', prompt: 'На выбранном эпизоде «Котлована» объясни, как художественная деталь, композиция или языковая особенность соотносится с изображённым общественным проектом.', evidence: 'Тезис с двумя конкретными текстовыми наблюдениями и объяснением их функции.', scoring: ['точность чтения', 'анализ формы', 'доказательность'] },
    { id: 'DIAG.LIT11.COMP.03', stage: 'textual_analysis', prompt: 'На выбранном эпизоде романа Брэдбери объясни, как устроен контроль над знанием/чтением и как повествование показывает реакцию человека.', evidence: 'Тезис с двумя наблюдениями из романа; различение сюжета и формы.', scoring: ['понимание романа', 'текстовые основания', 'учёт повествовательной формы'] },
    { id: 'DIAG.LIT11.COMP.04', stage: 'comparative_synthesis', prompt: 'Сопоставь два романа по выбранной оси. Укажи сходство, не менее двух различий и объясни, почему их историко-культурные ситуации нельзя отождествлять.', evidence: 'Сравнительная матрица: тезис, свидетельства A/B, сходство, различия, граница аналогии.', scoring: ['самостоятельность оси', 'точность обоих текстов', 'объяснение различий'] },
    { id: 'DIAG.LIT11.COMP.05', stage: 'media_analysis', prompt: 'Сопоставь выбранную сцену фильма Трюффо с соответствующим эпизодом романа Брэдбери. Проанализируй минимум два средства киноязыка и одно изменение адаптации.', evidence: 'Название версии, таймкод, описание наблюдения, эффект кадра/монтажа/звука/мизансцены и связь с романом.', scoring: ['точность идентификации сцены', 'анализ киноформы', 'сопоставление с исходным текстом'] },
    { id: 'DIAG.LIT11.COMP.06', stage: 'transfer', prompt: 'На новой сцене или новом фрагменте самостоятельно сформулируй сравнительный тезис и докажи его, используя литературное и визуальное свидетельства.', evidence: 'Самостоятельный устный или письменный вывод с указанием версии, локатора/таймкода и границ вывода.', scoring: ['перенос алгоритма', 'разные типы доказательств', 'точность и самостоятельность'] }
  ],

  rubric: {
    scale: '0–3 per dimension; SLOVO author-designed, not an official FPR scale.',
    dimensions: [
      { id: 'COMPARISON_QUESTION', levels: ['Нет основания сравнения.', 'Основание общее и неоперациональное.', 'Основание ясное, но не полностью самостоятельное.', 'Самостоятельный вопрос и точные границы аналогии.'] },
      { id: 'LITERARY_EVIDENCE', levels: ['Нет текстовых опор.', 'Есть пересказ или общие ссылки.', 'Есть конкретные опоры из обоих текстов.', 'Опоры объяснены и связаны с аргументом.'] },
      { id: 'DIFFERENCE_AND_CONTEXT', levels: ['Различия отсутствуют или искажены.', 'Названо различие без объяснения.', 'Различия в целом верны и соотнесены с контекстом.', 'Различия раскрывают разные художественные стратегии и исторические условия.'] },
      { id: 'FILM_LANGUAGE', levels: ['Фильм пересказан.', 'Назван приём без функции.', 'Объяснены два средства киноязыка.', 'Показано взаимодействие киноформы и смысла адаптации.'] },
      { id: 'SOURCE_ACCURACY', levels: ['Нет проверяемых источников/локаторов.', 'Источник назван без ограничения вывода.', 'Указаны издание и локаторы/таймкоды.', 'Происхождение, версия, перевод и пределы данных обозначены точно.'] },
      { id: 'SYNTHESIS', levels: ['Вывод отсутствует.', 'Вывод повторяет тему.', 'Вывод опирается на сравнение.', 'Самостоятельный вывод показывает сходство, различия и предел аналогии.'] }
    ],
    masteryRule: 'No numeric cut score until expert review and classroom piloting. A high total cannot compensate for absent evidence from either literary work or absence of film-form analysis.'
  },

  expectedEvidence: [
    'A comparison question chosen by the student rather than copied from a prompt.',
    'At least two text-based observations from each novel.',
    'A written explanation of one similarity and at least two meaningful differences.',
    'Film version and scene timecode, with analysis of at least two film-language elements.',
    'A synthesis explaining what the film changes in the adaptation and what the comparison does not prove.'
  ]
};

export function validateGrade11ComparativeLiteratureFilmModule(module = grade11ComparativeLiteratureFilmModule) {
  const errors = [];
  const fields = module?.module?.fields ?? [];
  const expectedFieldNumbers = Array.from({ length: 20 }, (_, i) => i + 1);
  const fieldNumbers = fields.map((field) => field.number);
  const diagnostics = module?.diagnostics ?? [];
  const diagnosticIds = diagnostics.map((item) => item.id);
  const axes = module?.comparisonAxes ?? [];
  const elements = module?.normativeBasis?.contentElements ?? [];

  if (module?.manifest?.grade !== 11 || module?.normativeBasis?.grade !== 11) errors.push('Module must target grade 11.');
  if (module?.manifest?.subject !== 'literature' || module?.normativeBasis?.subjectResult?.code !== '10') errors.push('Module must map to literature subject result code 10.');
  if (module?.manifest?.status !== 'DRAFT / IN_REVIEW' || module?.module?.status !== 'DRAFT / IN_REVIEW') errors.push('Module must remain in draft review status.');
  if (!String(module?.manifest?.moduleId ?? '').startsWith('PROPOSED.')) errors.push('Module ID must remain proposed until cross-GPT ID review.');
  if (module?.manifest?.additionalFederalHours !== 0) errors.push('Cross-topic module must not add federal hours.');
  if (!module?.manifest?.courseLevel) errors.push('Subject result 10 must be treated as a course-level result.');
  if (!elements.some((item) => item.code === '2.11') || !elements.some((item) => item.code === '5.1')) errors.push('Both content elements 2.11 and 5.1 must be present.');
  if (elements.some((item) => !item.lessonAnchors?.length)) errors.push('Both literature blocks require FPR lesson anchors.');
  if (fields.length !== 20 || expectedFieldNumbers.some((number) => !fieldNumbers.includes(number))) errors.push('All 20 methodic fields numbered 1–20 are required.');
  if (new Set(fieldNumbers).size !== 20) errors.push('Methodic field numbers must be unique.');
  if (fields.some((field) => !field.name?.trim() || !field.content?.trim())) errors.push('Each methodic field needs a non-empty name and content.');
  if (diagnostics.length !== 6 || new Set(diagnosticIds).size !== 6) errors.push('Exactly six unique diagnostic actions are required.');
  if (diagnostics.some((item) => !item.id || !item.prompt || !item.evidence || !Array.isArray(item.scoring) || item.scoring.length < 2)) errors.push('Each diagnostic needs prompt, evidence and scoring indicators.');
  if (!axes.some((axis) => axis.id === 'AXIS_UTOPIA_SOCIAL_ORDER') || !axes.some((axis) => axis.id === 'AXIS_KNOWLEDGE_LANGUAGE')) errors.push('At least the core comparison axes must be present.');
  if (!module?.filmAnalysisGuide?.dimensions || module.filmAnalysisGuide.dimensions.length < 4) errors.push('A specific film-language analysis guide is required.');
  if (!module?.sourceDossier?.film?.authoritativeCatalogue?.url || !module?.sourceDossier?.film?.scholarlyChapter?.url) errors.push('Film identity and scholarly source references are required.');
  if (!module?.manifest?.copyrightPolicy?.includes('No complete novels')) errors.push('Copyright-safe source policy is required.');
  if (module?.manifest?.moduleId !== 'PROPOSED.LIT11.COMPARATIVE.PLATONOV_BRADBURY_TRUFFAUT') errors.push('Unexpected or unreviewed module ID.');
  if (module?.normativeBasis?.subjectResult?.printedPage !== 122) errors.push('Subject result 10 must reference printed page 122.');
  if (elements.find((item) => item.code === '2.11')?.printedPage !== 124) errors.push('Platonov content reference must point to printed page 124.');
  if (elements.find((item) => item.code === '5.1')?.printedPage !== 126) errors.push('Foreign prose content reference must point to printed page 126.');

  return { valid: errors.length === 0, errors, counts: { methodicFields: fields.length, diagnostics: diagnostics.length, comparisonAxes: axes.length, subjectResultCode: module?.normativeBasis?.subjectResult?.code } };
}

export default grade11ComparativeLiteratureFilmModule;
