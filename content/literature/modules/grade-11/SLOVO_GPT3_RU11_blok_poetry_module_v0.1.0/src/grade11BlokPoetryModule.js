export const grade11BlokPoetryModule = {
  manifest: {
    packageName: 'SLOVO_GPT3_RU11_blok_poetry_module',
    version: '0.1.0',
    developer: 'GPT-3',
    grade: 11,
    subject: 'literature',
    level: 'basic',
    normativeElement: '2.2',
    planningElement: '2.2',
    durationHours: 4,
    status: 'DRAFT / IN_REVIEW',
    moduleId: 'PROPOSED.LIT11.BLOCK.POETIC_WORLD_AND_TWELVE',
    normativeMinimum: {
      selectedPoems: 3,
      requiredLongWork: 'Поэма «Двенадцать»',
      selectionRule: 'At least three poems selected within the Federal Working Programme; the examples are not a closed list.',
      examplesAreClosedList: false
    },
    examplePoems: [
      '«Незнакомка»',
      '«Россия»',
      '«Ночь, улица, фонарь, аптека...»',
      '«Река раскинулась. Течет, грустит лениво...» (из цикла «На поле Куликовом»)',
      '«На железной дороге»',
      '«О доблестях, о подвигах, о славе...»',
      '«О, весна, без конца и без краю...»',
      '«О, я хочу безумно жить...»'
    ],
    recommendedSLOVOSelection: {
      poems: ['«О, весна, без конца и без краю...»', '«Россия»', '«На железной дороге»'],
      status: 'TEACHER_CHOICE_EXAMPLE_NOT_NORMATIVE_LIST'
    },
    skillIds: [
      'PROPOSED.LIT11.BLOCK.SYMBOLISM_AND_POETIC_WORLD',
      'PROPOSED.LIT11.BLOCK.LYRIC_MOTIF_AND_SUBJECT',
      'PROPOSED.LIT11.BLOCK.HOMELAND_AND_HISTORICAL_CONTEXT',
      'PROPOSED.LIT11.BLOCK.POEM_TWELVE.MULTIPLANE_ANALYSIS',
      'PROPOSED.LIT11.BLOCK.POEM_TWELVE.COMPOSITION_AND_FINAL',
      'PROPOSED.LIT11.BLOCK.POETIC_LANGUAGE_AND_RHYTHM',
      'PROPOSED.LIT11.BLOCK.TEXTUAL_EVIDENCE_AND_INTERPRETATION',
      'LIT.INFERENCE.JUSTIFY',
      'LIT.EVIDENCE.EXPLAIN',
      'META.SOURCE.CORROBORATE'
    ],
    copyrightPolicy: 'Do not embed full poems or long quotations. Teacher selects a legally accessible edition and records bibliographic metadata.'
  },

  normativeBasis: {
    sourceTitle: 'Федеральная рабочая программа СОО «Литература», базовый уровень, 10–11 классы, 2025',
    year: 2025,
    officialUrl: 'https://edsoo.ru/wp-content/uploads/2025/07/2025_soo_frp_literatura_10_11_baz.pdf',
    grade: 11,
    thematicPlan: {
      code: '2.2',
      printedPage: 61,
      hours: 4,
      exactRequirement: 'А.А. Блок. Стихотворения (не менее трех по выбору). Поэма «Двенадцать».',
      contentFocus: [
        'основные этапы жизни и творчества А.А. Блока',
        'поэт и символизм',
        'разнообразие мотивов лирики',
        'образ Прекрасной Дамы в поэзии',
        'образ «страшного мира» в лирике',
        'тема Родины',
        'поэт и революция',
        'история создания, многоплановость и сложность художественного мира поэмы «Двенадцать»',
        'герои, сюжет и композиция поэмы',
        'многозначность финала и художественное своеобразие языка'
      ]
    },
    contentCodifier: {
      code: '2.2',
      printedPage: 123,
      exactRequirement: 'А.А. Блок. Стихотворения (не менее трех по выбору). Поэма «Двенадцать».',
      examples: [
        '«Незнакомка»', '«Россия»', '«Ночь, улица, фонарь, аптека...»',
        '«Река раскинулась. Течет, грустит лениво...»', '«На железной дороге»',
        '«О доблестях, о подвигах, о славе...»', '«О, весна, без конца и без краю...»',
        '«О, я хочу безумно жить...»'
      ]
    },
    resultLinks: {
      status: 'module-level support, not proof of course-level mastery',
      codes: ['4', '5', '6', '7', '8', '9', '11', '12'],
      note: 'Result 8 is assessed cumulatively through the separate course tracker; result 12 essay length applies to relevant essay tasks, not short diagnostic responses.'
    },
    officialLessonSequence: [
      { number: 18, durationMinutes: 60, focus: 'Поэт и символизм; мотивы лирики; образ Прекрасной Дамы' },
      { number: 19, durationMinutes: 60, focus: 'Образ «страшного мира» и тема Родины' },
      { number: 20, durationMinutes: 60, focus: 'Поэт и революция; история создания и многоплановость поэмы «Двенадцать»' },
      { number: 21, durationMinutes: 60, focus: 'Герои, сюжет, композиция, многозначность финала и язык поэмы' }
    ],
    lessonPlanBoundary: 'Урок 31 «Развитие речи. Подготовка к домашнему сочинению по лирике А.А. Блока, В.В. Маяковского, С.А. Есенина» — межтематический блок развития речи; не включать его в четыре часа тематического элемента 2.2.'
  },

  module: {
    id: 'PROPOSED.LIT11.BLOCK.POETIC_WORLD_AND_TWELVE',
    title: 'А.А. Блок: символистская лирика, тема Родины и поэма «Двенадцать»',
    status: 'DRAFT / IN_REVIEW',
    fields: [
      { number: 1, name: 'Название и идентичность темы', content: 'Предметный модуль объединяет анализ не менее трёх выбранных стихотворений А.А. Блока и обязательное изучение поэмы «Двенадцать». Лирика и поэма рассматриваются как связанные, но жанрово разные художественные системы.' },
      { number: 2, name: 'Возрастные особенности и место темы в программе', content: '11 класс, базовый уровень, элемент 2.2, четыре часа. Ученики уже знакомы с основами анализа лирики; здесь углубляется работа с символизмом, мотивной динамикой, историческим контекстом, лирическим субъектом и многоплановостью поэмы. Сложность текста не должна превращаться в поиск одного «правильного» символического ключа.' },
      { number: 3, name: 'Планируемые предметные результаты', content: 'Ученик читает не менее трёх стихотворений по выбору и поэму «Двенадцать»; анализирует мотивы, образы и движение лирического высказывания; объясняет символистскую поэтику и тему Родины; соотносит поэму с историческим контекстом революции, исследует её повествовательную многоплановость, героев, сюжет, композицию и неоднозначность финала; аргументирует интерпретацию точными текстовыми деталями.' },
      { number: 4, name: 'Навыки и микронавыки', content: 'PROPOSED.LIT11.BLOCK.SYMBOLISM_AND_POETIC_WORLD: объяснять работу символа и образа в контексте целого. PROPOSED.LIT11.BLOCK.LYRIC_MOTIF_AND_SUBJECT: различать автора, лирического субъекта и адресата; прослеживать мотив. PROPOSED.LIT11.BLOCK.HOMELAND_AND_HISTORICAL_CONTEXT: анализировать образ Родины и историко-культурные опоры. PROPOSED.LIT11.BLOCK.POEM_TWELVE.MULTIPLANE_ANALYSIS: учитывать жанровые, повествовательные и речевые планы поэмы. PROPOSED.LIT11.BLOCK.POEM_TWELVE.COMPOSITION_AND_FINAL: исследовать сюжет, композицию и неоднозначность финала. PROPOSED.LIT11.BLOCK.POETIC_LANGUAGE_AND_RHYTHM: связывать лексику, синтаксис, звук и ритм с эффектом. PROPOSED.LIT11.BLOCK.TEXTUAL_EVIDENCE_AND_INTERPRETATION: проверять тезис текстовыми доказательствами. Все новые предметные ID остаются PROPOSED до внешней сверки.' },
      { number: 5, name: 'Предварительные знания', content: 'Понятия лирического субъекта, адресата, мотива, символа, образа, композиции и поэмы; базовые умения анализировать стихотворную речь и строить доказательный ответ; представление о событиях революции 1917 года на уровне, необходимом для контекстного чтения.' },
      { number: 6, name: 'Входная диагностика', content: '20–25 минут, без оценки скорости. На коротком фрагменте из выбранного учителем стихотворения: (1) определить ситуацию речи и предполагаемого адресата; (2) сформулировать ведущий мотив; (3) объяснить функцию одного образа или символической детали; (4) показать изменение интонации/смыслового движения; (5) назвать, какой историко-культурный факт действительно нужен для интерпретации и как его проверить. Полный текст стихотворения ученик читает из правомерно доступного издания.' },
      { number: 7, name: 'Интерпретация результатов диагностики', content: 'Раздельно фиксировать: различение автора и лирического субъекта; точность мотива; функциональное объяснение символа; целостность анализа; уместность исторического контекста; доказательность. Общее слово «символ» без функции — ограниченное свидетельство. Сведение поэмы к прямой иллюстрации революционных событий не является достаточным анализом её художественной многоплановости.' },
      { number: 8, name: 'Пошаговое объяснение', content: 'Для лирики: ситуация речи → субъект/адресат → мотив → образная система → композиционное движение → функция языка и ритма → интерпретационный тезис. Для «Двенадцати»: исторический контекст → повествовательные и речевые планы → герои и движение сюжета → композиционные контрасты и ритм → финал и диапазон трактовок → доказательный вывод.' },
      { number: 9, name: 'Алгоритм выполнения', content: 'Выбрать минимум три стихотворения внутри программы; зафиксировать издание; по каждому определить субъект, адресата, мотив, образ и композицию; сопоставить тематические линии без сведения к одному мотиву; отдельно прочитать «Двенадцать» как поэму; исследовать повествовательные планы, героев, сюжет, композицию и финал; оформить выводы с текстовыми опорами.' },
      { number: 10, name: 'Упражнения от простого к сложному', content: 'A — определить мотив и субъект на коротком фрагменте. B — объяснить функцию символической детали и образного контраста. C — сопоставить два стихотворения по теме Родины/«страшного мира» и движению лирической мысли. D — составить карту повествовательных голосов и композиционных переходов в «Двенадцати». E — сравнить две возможные трактовки финала, указав текстовые основания и пределы каждой.' },
      { number: 11, name: 'Самостоятельное применение', content: 'Подготовить аналитический ответ по одному выбранному стихотворению и отдельный развернутый комментарий к фрагменту «Двенадцати». В обоих ответах сформулировать тезис, привести точные наблюдения и объяснить функцию формы. Объём длинного сочинения не устанавливается этим коротким модулем; норматив 250 слов применяется в соответствующем задании ФРП, а не к каждому диагностическому ответу.' },
      { number: 12, name: 'Перенос навыка', content: 'Перенести анализ на четвёртое, ранее не разобранное стихотворение Блока либо незнакомый фрагмент поэмы. Ученик самостоятельно определяет ведущий мотив/план повествования, предлагает интерпретацию и проверяет её контрпримером из текста.' },
      { number: 13, name: 'Типичные ошибки и причины', content: 'Отождествление лирического субъекта с биографическим автором; символ как фиксированный шифр вне контекста; сведение лирики к биографическому пересказу; «страшный мир» как универсальный ярлык для любого стихотворения; чтение «Двенадцати» только как документальной хроники; смешение голосов и речевых планов; утверждение единственно допустимого толкования финала; перечисление средств без объяснения функции.' },
      { number: 14, name: 'Педагогическая коррекция', content: 'Субъект/адресат — речевая схема; мотив — карта повторов и смысловых изменений; символ — контекстная цепочка «деталь → функция → смысл»; исторический контекст — карточка источника и границ факта; многоплановость поэмы — цветовая/структурная карта речевых пластов; финал — сопоставление нескольких гипотез с текстовыми основаниями.' },
      { number: 15, name: 'Критерии освоения', content: 'Ученик выполняет нормативный выбор трёх стихотворений; точно различает субъект и автора; прослеживает мотив и образную динамику; анализирует форму функционально; читает «Двенадцать» как многоплановое художественное целое; объясняет роль сюжета и композиции; аргументирует неоднозначность финала; подтверждает выводы точными текстовыми наблюдениями. Пороговые баллы — авторская настройка SLOVO и требуют экспертизы.' },
      { number: 16, name: 'Повторная диагностика', content: 'Параллельное задание на другом выбранном стихотворении и новом фрагменте «Двенадцати». Сравнивать качество мотива, анализа формы, различения планов, текстовой доказательности и самостоятельности. Результат 8 оценивается в накопительном трекере курса, а не по одному чтению в этом модуле.' },
      { number: 17, name: 'Индивидуальный образовательный маршрут', content: 'Маршрут A — различение субъекта, адресата и автора. Маршрут B — мотивы и символическая образность. Маршрут C — историко-культурный контекст и образ Родины. Маршрут D — повествовательные планы и композиция «Двенадцати». Маршрут E — альтернативные трактовки финала и самостоятельная интерпретация.' },
      { number: 18, name: 'Комментарии учителю', content: 'Не выдавать рекомендованный комплект из трёх стихотворений SLOVO за закрытый федеральный список. Три стихотворения выбираются в рамках ФРП; «Двенадцать» рассматривается отдельно и обязательно. Не навязывать единственную трактовку символов и финала; проверять каждый вывод по тексту. Разделять уроки 18–21 (четыре тематических часа) и урок 31 по развитию речи для Блока, Маяковского и Есенина. Полные тексты и длинные цитаты в пакет не включены.' },
      { number: 19, name: 'Материалы ученику', content: 'Карточка «субъект — адресат — ситуация речи»; карта мотивов; таблица образов и функций; схема многоплановости «Двенадцати»; таблица «гипотеза финала — текстовые основания — ограничения»; шаблон доказательного интерпретационного комментария.' },
      { number: 20, name: 'Источники и нормативные основания', content: 'ФРП СОО «Литература», базовый уровень, 10–11 классы, 2025: тематический план, код 2.2, печатная стр. 61, четыре часа; поурочный план, уроки 18–21, печатные стр. 108–109; кодификатор элементов содержания, код 2.2, печатная стр. 123. Примеры произведений не являются закрытым списком. Диагностические задания и рубрика — авторская модель SLOVO.' }
    ]
  },

  lessons: [
    {
      number: 1,
      officialLesson: 18,
      durationMinutes: 60,
      focus: 'Поэт и символизм. Основные мотивы, образ Прекрасной Дамы и лирический субъект',
      phases: [
        { minutes: 8, title: 'Входная диагностика', action: 'Определить субъект, адресата и ведущий мотив на коротком фрагменте.' },
        { minutes: 12, title: 'Контекст и поэтическая система', action: 'Уточнить необходимые сведения о символизме и основных этапах творчества без подмены анализа биографией.' },
        { minutes: 25, title: 'Первое и второе стихотворения', action: 'Сопоставить выбранные тексты по мотиву, образной системе и интонационному движению.' },
        { minutes: 10, title: 'Функция символа', action: 'Проверить интерпретацию образа на контексте всего стихотворения.' },
        { minutes: 5, title: 'Выход', action: 'Сформулировать тезис и две текстовые опоры.' }
      ]
    },
    {
      number: 2,
      officialLesson: 19,
      durationMinutes: 60,
      focus: 'Образ «страшного мира» и тема Родины',
      phases: [
        { minutes: 8, title: 'Актуализация мотивов', action: 'Вернуться к мотивной карте без воспроизведения готовой трактовки.' },
        { minutes: 22, title: 'Третье стихотворение', action: 'Проанализировать образ Родины или «страшного мира» в зависимости от выбранного учителем текста.' },
        { minutes: 15, title: 'Сопоставление трёх текстов', action: 'Установить сходства и различия, не сводя произведения к одному мотиву.' },
        { minutes: 10, title: 'Историко-культурный контекст', action: 'Выделить только те сведения, которые действительно уточняют интерпретацию.' },
        { minutes: 5, title: 'Выход', action: 'Составить сравнительный тезис с доказательствами.' }
      ]
    },
    {
      number: 3,
      officialLesson: 20,
      durationMinutes: 60,
      focus: 'Поэт и революция. История создания и многоплановость «Двенадцати»',
      phases: [
        { minutes: 8, title: 'Исторический контекст', action: 'Обозначить подтверждённые обстоятельства создания; отделить факт от интерпретационной гипотезы.' },
        { minutes: 12, title: 'Первые уровни поэмы', action: 'Определить речевые планы, хронотоп и смену интонаций.' },
        { minutes: 20, title: 'Персонажи и сюжетное движение', action: 'Проследить группы голосов, композиционные переходы и конфликт.' },
        { minutes: 15, title: 'Язык и ритм', action: 'Связать звук, ритм, лексику и контрасты с художественной многоплановостью.' },
        { minutes: 5, title: 'Выход', action: 'Сформулировать вопрос, который поэма оставляет читателю.' }
      ]
    },
    {
      number: 4,
      officialLesson: 21,
      durationMinutes: 60,
      focus: 'Герои, композиция и многозначность финала поэмы «Двенадцать»',
      phases: [
        { minutes: 10, title: 'Композиционная карта', action: 'Восстановить последовательность эпизодов и смену речевых планов.' },
        { minutes: 15, title: 'Герои и система контрастов', action: 'Показать, как устроены персонажные и символические связи.' },
        { minutes: 20, title: 'Варианты прочтения финала', action: 'Сопоставить минимум две интерпретационные гипотезы, проверяя каждую по тексту.' },
        { minutes: 10, title: 'Самостоятельный вывод', action: 'Написать короткий доказательный комментарий и обозначить пределы своего прочтения.' },
        { minutes: 5, title: 'Рефлексия', action: 'Определить, какой вопрос к поэме остаётся открытым и почему.' }
      ]
    }
  ],

  diagnostics: [
    {
      id: 'DIAG.LIT11.BLOK.01',
      skillId: 'PROPOSED.LIT11.BLOCK.LYRIC_MOTIF_AND_SUBJECT',
      stage: 'orientation',
      prompt: 'В выбранном стихотворении обозначь ситуацию речи, лирического субъекта и возможного адресата. Подкрепи вывод двумя текстовыми деталями.',
      evidence: 'Различение автора и лирического субъекта; две релевантные опоры.',
      scoring: ['точность речевой ситуации', 'различение автора и субъекта', 'доказательность']
    },
    {
      id: 'DIAG.LIT11.BLOK.02',
      skillId: 'PROPOSED.LIT11.BLOCK.SYMBOLISM_AND_POETIC_WORLD',
      stage: 'functional_interpretation',
      prompt: 'Выбери образ или символ в одном из изученных стихотворений. Объясни, как его значение формируется контекстом и меняется по ходу текста; назови альтернативную трактовку, если она допустима.',
      evidence: 'Связка «образ → контекст → функция → смысл» с альтернативой или обоснованием её неприменимости.',
      scoring: ['точность контекстного наблюдения', 'функциональное объяснение', 'открытость к допустимой альтернативе']
    },
    {
      id: 'DIAG.LIT11.BLOK.03',
      skillId: 'PROPOSED.LIT11.BLOCK.HOMELAND_AND_HISTORICAL_CONTEXT',
      stage: 'comparative_analysis',
      prompt: 'Сопоставь два выбранных стихотворения по теме Родины, «страшного мира» или исторического переживания. Покажи не только сходство, но и различие в движении мысли и художественной форме.',
      evidence: 'Сравнительный тезис и текстовые основания из обоих стихотворений.',
      scoring: ['точность оси сравнения', 'учёт различий', 'доказательность по двум текстам']
    },
    {
      id: 'DIAG.LIT11.BLOK.04',
      skillId: 'PROPOSED.LIT11.BLOCK.POEM_TWELVE.MULTIPLANE_ANALYSIS',
      stage: 'poem_analysis',
      prompt: 'В выбранном фрагменте «Двенадцати» выдели не менее двух речевых или смысловых планов. Объясни, как их взаимодействие усложняет прямое прочтение событий.',
      evidence: 'Карта планов и объяснение взаимодействия с опорой на точные детали.',
      scoring: ['различение планов', 'объяснение взаимодействия', 'точность текстовой опоры']
    },
    {
      id: 'DIAG.LIT11.BLOK.05',
      skillId: 'PROPOSED.LIT11.BLOCK.POEM_TWELVE.COMPOSITION_AND_FINAL',
      stage: 'interpretation',
      prompt: 'Предложи две возможные трактовки финала «Двенадцати». Для каждой укажи текстовое основание и ограничение; объясни, почему финал не сводится к механическому однозначному ответу.',
      evidence: 'Две гипотезы, аргументы и пределы их применимости.',
      scoring: ['непротиворечивость гипотез', 'текстовая доказательность', 'учёт многозначности']
    },
    {
      id: 'DIAG.LIT11.BLOK.06',
      skillId: 'PROPOSED.LIT11.BLOCK.TEXTUAL_EVIDENCE_AND_INTERPRETATION',
      stage: 'transfer',
      prompt: 'На незнакомом стихотворении Блока или новом фрагменте «Двенадцати» сформулируй интерпретационный тезис и объясни функцию трёх деталей. Проверь тезис контрпримером из текста.',
      evidence: 'Самостоятельный комментарий; объём и жанр определяет учитель. Это диагностическая настройка SLOVO, а не нормативный минимум ФРП.',
      scoring: ['самостоятельность', 'три функционально объяснённые детали', 'проверка тезиса контрпримером', 'целостность вывода']
    }
  ],

  assessment: {
    dimensions: ['lyric_subject_and_motif', 'symbolic_context', 'historical_context', 'poetic_form_function', 'poem_multiplane_and_composition', 'textual_evidence_and_interpretation'],
    rubric: {
      scale: '0–3 по каждому измерению; авторская диагностическая рубрика SLOVO, не федеральная шкала',
      levels: {
        '0': 'Действие не проявлено или ответ не относится к заданию.',
        '1': 'Есть отдельное наблюдение, но оно неточно, не объяснено или не подкреплено текстом.',
        '2': 'Действие в основном выполнено верно; есть текстовая опора, но анализ неполон или не учитывает существенное различие/ограничение.',
        '3': 'Самостоятельное и точное действие; функция формы объяснена в контексте целого; альтернативы и границы вывода учтены.'
      }
    },
    rule: 'Do not award full analytical credit for naming a symbol, motif or device without explaining its function in context. Alternative readings are acceptable when supported by the text.',
    weighting: 'No federal score weights or mastery threshold are invented. Weights require subject-expert review and piloting.'
  },

  rightsAndSources: {
    rightsStatus: 'teacher_edition_review_required',
    officialSource: 'ФРП СОО «Литература», базовый уровень, 10–11 классы, 2025',
    officialUrl: 'https://edsoo.ru/wp-content/uploads/2025/07/2025_soo_frp_literatura_10_11_baz.pdf',
    policy: 'No complete poems or long quotations are embedded. Teacher selects a legally accessible edition and records bibliographic data.',
    sourceKinds: ['official_FWP', 'academic_blok_biography', 'academic_symbolism_research', 'library_catalogue', 'licensed_school_edition']
  }
};

export function validateGrade11BlokPoetryModule(module = grade11BlokPoetryModule) {
  const errors = [];
  const fields = module?.module?.fields ?? [];
  const nums = fields.map((x) => x.number);
  const required = Array.from({ length: 20 }, (_, i) => i + 1);
  const lessons = module?.lessons ?? [];
  if (module?.manifest?.grade !== 11 || module?.manifest?.subject !== 'literature') errors.push('module must target grade 11 literature');
  if (module?.manifest?.status !== 'DRAFT / IN_REVIEW') errors.push('module must remain in review');
  if (!module?.manifest?.moduleId?.startsWith('PROPOSED.')) errors.push('new module ID must remain PROPOSED');
  if (module?.manifest?.normativeElement !== '2.2' || module?.manifest?.planningElement !== '2.2') errors.push('thematic/content element 2.2 must be stored explicitly');
  if (module?.manifest?.durationHours !== 4) errors.push('thematic duration must equal four hours');
  if (module?.manifest?.normativeMinimum?.selectedPoems !== 3) errors.push('minimum three selected poems must be preserved');
  if (module?.manifest?.normativeMinimum?.requiredLongWork !== 'Поэма «Двенадцать»') errors.push('the poem Twelve is required separately');
  if (!module?.manifest?.normativeMinimum?.selectionRule?.includes('not a closed list') || module?.manifest?.normativeMinimum?.examplesAreClosedList !== false) errors.push('FWP examples must not become a closed list');
  if (fields.length !== 20 || required.some((n) => !nums.includes(n))) errors.push('all 20 methodic fields numbered 1–20 are required');
  if (fields.some((f) => !f.name?.trim() || !f.content?.trim())) errors.push('every methodic field requires a name and content');
  if (lessons.length !== 4) errors.push('four lesson plans are required');
  if (lessons.some((l) => l.durationMinutes !== 60 || l.phases.reduce((s, p) => s + p.minutes, 0) !== 60)) errors.push('each core lesson must account for 60 minutes');
  if (lessons.some((l, i) => l.officialLesson !== 18 + i)) errors.push('core lesson sequence must map to official lessons 18–21');
  if (module?.normativeBasis?.thematicPlan?.hours !== 4 || module?.normativeBasis?.contentCodifier?.code !== '2.2') errors.push('normative plan/codifier mismatch');
  if (module?.normativeBasis?.thematicPlan?.printedPage !== 61 || module?.normativeBasis?.contentCodifier?.printedPage !== 123) errors.push('normative printed page references must be 61 and 123');
  if (!module?.normativeBasis?.lessonPlanBoundary?.includes('не включать его в четыре часа')) errors.push('lesson 31 must remain a cross-section development-of-speech block');
  if ((module?.diagnostics?.length ?? 0) < 5) errors.push('at least five diagnostic actions are required');
  if (module?.diagnostics?.some((d) => !d.id || !d.skillId?.startsWith('PROPOSED.') && !['LIT.INFERENCE.JUSTIFY','LIT.EVIDENCE.EXPLAIN','META.SOURCE.CORROBORATE'].includes(d.skillId) || !d.prompt || !d.evidence)) errors.push('each diagnostic needs ID, proposed/stable skill ID, prompt and evidence');
  if (!module?.assessment?.rubric?.levels?.['0'] || !module?.assessment?.rubric?.levels?.['3']) errors.push('analytic rubric levels 0–3 are required');
  if (!module?.rightsAndSources?.policy?.includes('No complete poems or long quotations')) errors.push('copyright-safe poetry policy is required');
  if (module?.manifest?.skillIds?.some((id) => !id.startsWith('PROPOSED.') && !['LIT.INFERENCE.JUSTIFY','LIT.EVIDENCE.EXPLAIN','META.SOURCE.CORROBORATE'].includes(id))) errors.push('new module skill IDs must remain PROPOSED');
  return { valid: errors.length === 0, errors };
}

export default grade11BlokPoetryModule;
