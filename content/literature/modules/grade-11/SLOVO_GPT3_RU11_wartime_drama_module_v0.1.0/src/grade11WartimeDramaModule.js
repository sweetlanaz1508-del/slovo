export const grade11WartimeDramaModule = {
  manifest: {
    packageName: 'SLOVO_GPT3_RU11_wartime_drama_module',
    version: '0.1.0',
    developer: 'GPT-3',
    grade: 11,
    subject: 'literature',
    level: 'basic',
    normativeElement: '2.17',
    planningElement: '2.17',
    durationHours: 1,
    status: 'DRAFT / IN_REVIEW',
    moduleId: 'PROPOSED.LIT11.WAR_DRAMA.STAGE_ACTION',
    normativeMinimum: {
      plays: 1,
      selection: 'one play by choice within the Federal Working Programme',
    },
    exampleWorks: ['В.С. Розов «Вечно живые»'],
    skillIds: [
      'PROPOSED.LIT11.WAR_DRAMA.CONFLICT_ACTION',
      'PROPOSED.LIT11.WAR_DRAMA.DIALOGUE_SUBTEXT',
      'PROPOSED.LIT11.WAR_DRAMA.REMARK_STAGE_SPACE',
      'PROPOSED.LIT11.WAR_DRAMA.HISTORICAL_CONTEXT',
      'PROPOSED.LIT11.WAR_DRAMA.STAGE_INTERPRETATION',
      'LIT.INFERENCE.JUSTIFY',
      'LIT.EVIDENCE.EXPLAIN',
      'META.SOURCE.CORROBORATE'
    ],
    copyrightPolicy: 'Do not embed full protected plays or long excerpts. Use a legally accessible edition selected by the teacher and record bibliographic metadata.'
  },

  normativeBasis: {
    sourceTitle: 'Федеральная рабочая программа СОО «Литература», базовый уровень, 10–11 классы',
    year: 2025,
    officialUrl: 'https://edsoo.ru/wp-content/uploads/2025/07/2025_soo_frp_literatura_10_11_baz.pdf',
    grade: 11,
    planning: {
      code: '2.17',
      printedPage: 81,
      hours: 1,
      exactRequirement: 'Драматургия о Великой Отечественной войне. Пьесы (одно произведение по выбору).',
      example: 'В.С. Розов «Вечно живые»',
      focus: [
        'художественное своеобразие драматургии о Великой Отечественной войне',
        'сценическое воплощение драматического произведения'
      ]
    },
    codifier: {
      code: '2.17',
      printedPage: 125,
      exactRequirement: 'Драматургия о Великой Отечественной войне. Пьесы (одно произведение по выбору). Например, В.С. Розов «Вечно живые».'
    },
    distinction: 'Thematic planning and codifier are stored separately, even when the printed element number matches.',
    subjectResultsMapping: {
      status: 'provisional; exact result-code mapping requires a line-by-line check against the official results section',
      rationale: [
        'analysis of dramatic conflict and stage action',
        'interpretation of dialogue, subtext, remarks and dramatic form',
        'argumentation with evidence from the literary text',
        'historical-context commentary with source verification'
      ]
    },
    normativeBoundary: 'The Federal Working Programme fixes the one-hour block and the requirement to study one play of choice. The 60-minute scenario, diagnostic actions, rubrics and individual routes are SLOVO author decisions.'
  },

  module: {
    id: 'PROPOSED.LIT11.WAR_DRAMA.STAGE_ACTION',
    title: 'Драматургия о Великой Отечественной войне: конфликт, сценическое действие и художественная память',
    status: 'DRAFT / IN_REVIEW',
    fields: [
      { number: 1, name: 'Название и идентичность темы', content: 'Изучение одной пьесы о Великой Отечественной войне по выбору. Центральное действие ученика — читать драматический текст как произведение, организованное через конфликт, сценическое действие, диалог, ремарки и предполагаемое сценическое пространство. Внутренний ID остаётся PROPOSED до сверки с общей библиотекой.' },
      { number: 2, name: 'Возрастные особенности и место в программе', content: '11 класс, базовый уровень, тематический элемент 2.17, один час. Учащиеся могут соотносить литературное произведение с историческим контекстом и анализировать художественную форму, но нуждаются в различении персонажа, автора, исторического лица и сценической интерпретации. Не требовать предварительного просмотра спектакля и личных семейных рассказов о войне.' },
      { number: 3, name: 'Планируемые предметные результаты', content: 'Ученик формулирует исходную ситуацию и драматический конфликт; объясняет, как реплики и ремарки развивают действие; различает сказанное персонажем и возможный подтекст, подтверждая вывод текстом; анализирует роль пространства, паузы, предметной детали и композиции; соотносит художественное изображение войны с проверяемым контекстом; формулирует доказательный вывод о художественном своеобразии пьесы. Точные коды предметных результатов требуют отдельной построчной нормативной проверки.' },
      { number: 4, name: 'Навыки и микронавыки', content: 'PROPOSED.LIT11.WAR_DRAMA.CONFLICT_ACTION: определять исходную ситуацию, цели персонажей, препятствия и изменения действия. PROPOSED.LIT11.WAR_DRAMA.DIALOGUE_SUBTEXT: анализировать речевые действия, паузы, умолчания и подтекст. PROPOSED.LIT11.WAR_DRAMA.REMARK_STAGE_SPACE: интерпретировать ремарки, пространство, предметы и сценическое движение. PROPOSED.LIT11.WAR_DRAMA.HISTORICAL_CONTEXT: отделять исторический факт от художественного решения. PROPOSED.LIT11.WAR_DRAMA.STAGE_INTERPRETATION: сравнивать текстовую основу и конкретное постановочное решение, если доступен легальный источник. Используются стабильные LIT.INFERENCE.JUSTIFY, LIT.EVIDENCE.EXPLAIN и META.SOURCE.CORROBORATE.' },
      { number: 5, name: 'Предварительные знания', content: 'Понимание драматического рода, сцены и действия; базовые понятия «конфликт», «персонаж», «реплика», «диалог», «ремарка»; умение выделять текстовое доказательство; начальное представление о Великой Отечественной войне. Входная диагностика выявляет фактические предпосылки и не предполагает их автоматически сформированными.' },
      { number: 6, name: 'Входная диагностика', content: 'Пять действий на выбранном фрагменте пьесы: (1) определить ситуацию и событие; (2) сформулировать цели двух персонажей и препятствие; (3) определить, что делает персонаж своей репликой; (4) объяснить функцию одной ремарки или сценической детали; (5) отделить один проверяемый исторический факт от художественного допущения и указать подходящий источник. Учитель заранее предоставляет фрагмент из правомерно доступного издания.' },
      { number: 7, name: 'Интерпретация результатов диагностики', content: 'Профили фиксируются отдельно: понимание ситуации; отслеживание изменения действия; анализ целей/препятствий; функциональное чтение реплики; интерпретация ремарки; доказательность; источниковая точность. Пересказ вместо анализа указывает на трудность выявления действия; приписывание персонажу неподтверждённого мотива — на слабость текстового обоснования; трактовка ремарки как декоративной пометы — на нераспознавание её сценической функции. Один ответ не является устойчивым диагнозом.' },
      { number: 8, name: 'Пошаговое объяснение', content: 'Шаг 1: зафиксировать название, автора, издание и место фрагмента в пьесе. Шаг 2: определить исходную ситуацию и событие, которое нарушает равновесие. Шаг 3: установить цели персонажей и препятствия. Шаг 4: прочитать реплики как речевые действия, учитывая адресата, паузу и подтекст. Шаг 5: определить, как ремарки, пространство и предметные детали организуют сценическое действие. Шаг 6: проследить изменение конфликта и последствие сцены. Шаг 7: отдельно проверить историко-культурные сведения. Шаг 8: сформулировать тезис о художественной функции сцены с текстовыми доказательствами.' },
      { number: 9, name: 'Алгоритм выполнения', content: 'СИТУАЦИЯ → СОБЫТИЕ → ЦЕЛИ ПЕРСОНАЖЕЙ → ПРЕПЯТСТВИЯ → РЕЧЕВЫЕ ДЕЙСТВИЯ → РЕМАРКИ/ПРОСТРАНСТВО → ИЗМЕНЕНИЕ КОНФЛИКТА → ДОКАЗАТЕЛЬНЫЙ ВЫВОД. Для исторического комментария отдельно: утверждение → источник → что именно он подтверждает → граница достоверности.' },
      { number: 10, name: 'Упражнения от простого к сложному', content: 'Уровень A: маркировать персонажей, реплики и ремарки; отделять ремарку от произнесённого текста. Уровень B: сопоставить цели двух персонажей в одном эпизоде. Уровень C: объяснить функцию паузы, недоговорённости или предметной детали. Уровень D: составить карту изменения конфликта по фрагменту и доказать, почему сцена меняет ход действия. Если доступна постановка, добавить сопоставление одного сценического решения с ремаркой; просмотр не обязателен.' },
      { number: 11, name: 'Самостоятельное применение', content: 'Ученик самостоятельно готовит краткий анализ сцены: тезис о конфликте или действии, два-три точных текстовых доказательства и объяснение функции реплик/ремарок. В выводе указывает, что следует непосредственно из текста, а что является интерпретацией.' },
      { number: 12, name: 'Перенос навыка', content: 'Перенести алгоритм на новый фрагмент той же пьесы или на сцену другой пьесы о войне, предоставленную учителем. Ученик без готовой схемы определяет ситуацию, цели, препятствия, речевые действия и функцию ремарок. Альтернативные прочтения допустимы, если подтверждены текстом.' },
      { number: 13, name: 'Типичные ошибки и причины', content: 'Пересказ вместо анализа действия; сведение конфликта к общему тезису «война — зло» без доказательств; отождествление автора с персонажем; трактовка каждой реплики буквально без учёта речевого действия; игнорирование ремарок и пауз; приписывание подтекста без текстовых оснований; подмена авторской пьесы режиссёрской трактовкой; использование исторического сведения без проверки; ожидание от сцены документальной точности во всех деталях.' },
      { number: 14, name: 'Педагогическая коррекция', content: 'При трудности с конфликтом — карта «цель → препятствие → выбор → последствие». При трудности с репликой — разметка «что сказано → что делает персонаж → как отвечает партнёр». При игнорировании ремарок — чтение сцены с фиксацией каждого сценического указания. При слабом обосновании — шаблон «тезис → реплика/ремарка → функция → вывод». При ошибках контекста — отдельная карточка проверки факта и происхождения источника.' },
      { number: 15, name: 'Критерии освоения', content: 'Ученик точно определяет ситуацию и изменение действия; различает цели персонажей и препятствия; объясняет функцию реплики и ремарки; приводит релевантные текстовые доказательства; разграничивает исторический факт и художественное решение; формулирует целостный вывод. Критерии оцениваются раздельно. Пороговые баллы и веса — авторская настройка SLOVO, требуют экспертизы и апробации.' },
      { number: 16, name: 'Повторная диагностика', content: 'Параллельный вариант на другом фрагменте выбранной пьесы. Сохраняются типы действий, но меняются персонажи, конфликтная ситуация и сценические детали. Проверяются ранее слабые микронавыки, затем выполняется короткая целостная интерпретация сцены.' },
      { number: 17, name: 'Индивидуальный образовательный маршрут', content: 'Маршрут A — ориентировка: ситуация, событие, персонажи. Маршрут B — конфликт: цели, препятствия, выбор и последствия. Маршрут C — речевое действие: реплика, пауза, подтекст. Маршрут D — сценический анализ: ремарки, пространство и предметная деталь. Маршрут E — источниковая работа и самостоятельная интерпретация. Продвинутый маршрут — сопоставление авторского текста и выбранной постановки при наличии доступного источника.' },
      { number: 18, name: 'Комментарии учителю', content: 'Нормативный блок составляет один час; не превращать его в обзор всей военной драматургии. Одна пьеса выбирается в рамках ФРП; пример Розова «Вечно живые» не является единственным допустимым текстом. Не требовать просмотра спектакля как условия выполнения. Если используется постановка, фиксировать режиссёра, театр, год/версию и конкретное сценическое решение. Не требовать от ученика личных историй о войне или утрате.' },
      { number: 19, name: 'Материалы ученику', content: 'Карточка сцены «ситуация → событие → изменение»; карта персонажей «цель → препятствие → действие»; карточка реплики «что сказано → что делает говорящий → ответ партнёра»; карточка ремарки «указание → сценический эффект → функция»; чек-лист доказательного комментария. Полный текст пьесы не включён в пакет.' },
      { number: 20, name: 'Источники и нормативные основания', content: 'ФРП СОО «Литература», базовый уровень, 10–11 классы, 2025: тематический план, элемент 2.17, печатная стр. 81, 1 час; кодификатор, элемент 2.17, печатная стр. 125. Официальный PDF: https://edsoo.ru/wp-content/uploads/2025/07/2025_soo_frp_literatura_10_11_baz.pdf. Пример пьесы в ФРП — В.С. Розов «Вечно живые». Диагностические задания, рубрики, алгоритмы и 60-минутный сценарий — авторские разработки SLOVO.' }
    ]
  },

  lesson: {
    durationMinutes: 60,
    focus: 'Драматический конфликт и сценическое действие в одной пьесе о Великой Отечественной войне',
    phases: [
      { minutes: 7, title: 'Вход и постановка задачи', action: 'Развести драматический персонаж, историческое лицо, авторскую позицию и сценическую интерпретацию; обозначить цель анализа сцены.' },
      { minutes: 10, title: 'Исходная ситуация и конфликт', action: 'Определить обстоятельства эпизода, событие, цели персонажей и препятствие.' },
      { minutes: 15, title: 'Реплика и речевое действие', action: 'Разметить реплики как действия персонажей; объяснить одну паузу, умолчание или изменение речевой стратегии.' },
      { minutes: 15, title: 'Ремарка и сценическое пространство', action: 'Разобрать функцию ремарки, предметной детали или пространственного решения; проследить их вклад в изменение действия.' },
      { minutes: 8, title: 'Исторический контекст и доказательства', action: 'Отделить проверяемый контекстный факт от художественного решения и подкрепить интерпретацию текстом.' },
      { minutes: 5, title: 'Выходная диагностика', action: 'Сформулировать тезис о функции сцены и подтвердить его двумя текстовыми свидетельствами.' }
    ]
  },

  diagnostics: [
    {
      id: 'DIAG.LIT11.WAR_DRAMA.01',
      skillId: 'PROPOSED.LIT11.WAR_DRAMA.CONFLICT_ACTION',
      stage: 'orientation',
      prompt: 'Определи исходную ситуацию сцены, событие, которое меняет её ход, и одну цель персонажа. Укажи текстовое основание.',
      evidence: 'Краткая карта ситуации и действия с точной ссылкой на реплику или ремарку.',
      scoring: ['точность ситуации', 'выделение события', 'текстовая доказательность']
    },
    {
      id: 'DIAG.LIT11.WAR_DRAMA.02',
      skillId: 'PROPOSED.LIT11.WAR_DRAMA.CONFLICT_ACTION',
      stage: 'analysis',
      prompt: 'Сопоставь цели двух персонажей и назови препятствие, из-за которого конфликт развивается.',
      evidence: 'Схема «цель — препятствие — действие — последствие».',
      scoring: ['различение целей', 'понимание препятствия', 'объяснение динамики']
    },
    {
      id: 'DIAG.LIT11.WAR_DRAMA.03',
      skillId: 'PROPOSED.LIT11.WAR_DRAMA.DIALOGUE_SUBTEXT',
      stage: 'functional_analysis',
      prompt: 'Выбери реплику и объясни не только её буквальное содержание, но и речевое действие персонажа в данном контексте.',
      evidence: 'Объяснение «реплика — адресат — действие — реакция партнёра».',
      scoring: ['точность цитирования', 'учёт контекста', 'обоснованность интерпретации']
    },
    {
      id: 'DIAG.LIT11.WAR_DRAMA.04',
      skillId: 'PROPOSED.LIT11.WAR_DRAMA.REMARK_STAGE_SPACE',
      stage: 'stage_analysis',
      prompt: 'Объясни, как одна ремарка, пауза, предмет или пространственное указание влияет на сценическое действие и смысл эпизода.',
      evidence: 'Связка «ремарка/деталь — сценический эффект — функция».',
      scoring: ['точность наблюдения', 'сценическая функция', 'связь с конфликтом']
    },
    {
      id: 'DIAG.LIT11.WAR_DRAMA.05',
      skillId: 'META.SOURCE.CORROBORATE',
      stage: 'source_verification',
      prompt: 'Проверь одно внешнее утверждение об историческом контексте пьесы или её создания. Укажи источник и предел того, что он подтверждает.',
      evidence: 'Библиографическая запись и сформулированная граница достоверности.',
      scoring: ['происхождение источника', 'релевантность', 'отсутствие избыточного вывода']
    }
  ],

  assessment: {
    dimensions: ['conflict_and_action', 'character_goals', 'dialogue_and_subtext', 'remarks_and_stage_space', 'historical_source_accuracy', 'textual_evidence'],
    rule: 'Keep dimensions separate. Correct factual context does not substitute for dramatic analysis; fluent retelling does not establish interpretation.',
    weighting: 'No normative fixed percentages. Weighting and mastery thresholds require subject review and piloting.'
  },

  teacherSafety: {
    doNotRequire: [
      'personal family stories about war, loss or trauma',
      'public disclosure of grief or traumatic experience',
      'a prescribed emotional reaction to the play',
      'agreement with one mandatory interpretation'
    ],
    do: [
      'offer analytical distance and text-based alternatives',
      'distinguish fictional characters from historical persons',
      'distinguish the play text from a director’s production choices',
      'accept alternative interpretations when supported by the text'
    ]
  },

  rightsAndSources: {
    rightsStatus: 'unknown_until_edition_review',
    policy: 'Do not embed the full play or long excerpts. Record edition metadata and use a legally accessible edition selected by the teacher.',
    sourceKinds: ['official_FWP', 'licensed_school_edition', 'library_catalogue', 'academic_research', 'recorded_or_live_production_with_verified_provenance']
  }
};

export function validateGrade11WartimeDramaModule(module = grade11WartimeDramaModule) {
  const errors = [];
  const required = Array.from({ length: 20 }, (_, index) => index + 1);
  const fields = module?.module?.fields ?? [];
  const numbers = fields.map((field) => field.number);
  if (!module?.manifest?.packageName) errors.push('manifest.packageName is required');
  if (module?.manifest?.grade !== 11) errors.push('module must target grade 11');
  if (module?.manifest?.durationHours !== 1) errors.push('normative duration must be 1 hour');
  if (module?.normativeBasis?.planning?.code !== '2.17') errors.push('planning element 2.17 is required');
  if (module?.normativeBasis?.codifier?.code !== '2.17') errors.push('codifier element 2.17 is required');
  if (module?.normativeBasis?.planning?.printedPage !== 81) errors.push('planning printed page must be 81');
  if (module?.normativeBasis?.codifier?.printedPage !== 125) errors.push('codifier printed page must be 125');
  if (module?.normativeBasis?.planning?.hours !== 1) errors.push('planning hours must be 1');
  if (module?.manifest?.normativeMinimum?.plays !== 1) errors.push('minimum must include one play');
  if (fields.length !== 20 || required.some((number) => !numbers.includes(number))) errors.push('all 20 methodic fields numbered 1–20 are required');
  if (fields.some((field) => !field.name?.trim() || !field.content?.trim())) errors.push('every methodic field must have a name and content');
  if (module?.lesson?.durationMinutes !== 60) errors.push('lesson duration must be 60 minutes');
  if (module?.lesson?.phases?.reduce((sum, phase) => sum + phase.minutes, 0) !== 60) errors.push('lesson phases must sum to 60 minutes');
  if ((module?.diagnostics?.length ?? 0) < 5) errors.push('at least five diagnostic actions are required');
  if (module?.diagnostics?.some((item) => !item.id || !item.skillId || !item.prompt || !item.evidence)) errors.push('each diagnostic item needs id, skillId, prompt and evidence');
  if (!module?.rightsAndSources?.policy?.includes('Do not embed the full play')) errors.push('copyright-safe play-text policy is required');
  if (!module?.teacherSafety?.doNotRequire?.some((item) => item.includes('family stories'))) errors.push('trauma-aware learner safety guard is required');
  return { valid: errors.length === 0, errors };
}

export default grade11WartimeDramaModule;
