export const GRADE11_GORKY_NORMATIVE_TRACE = Object.freeze({
  sourceTitle: 'Федеральная рабочая программа СОО «Литература», базовый уровень, 10–11 классы, 2025',
  officialUrl: 'https://edsoo.ru/wp-content/uploads/2025/07/frp_literatura_10_11-klassy_baza_2025.pdf',
  grade: 11,
  level: 'basic',
  thematicPlan: {
    code: '1.3',
    printedPage: 56,
    hours: 5,
    requirement: 'М. Горький. Рассказы (один по выбору). Пьеса «На дне».'
  },
  contentElement: {
    code: '1.3',
    printedPage: 123,
    requirement: 'М. Горький. Рассказы (один по выбору). Например, «Старуха Изергиль», «Макар Чудра», «Коновалов». Пьеса «На дне».',
    selectionRule: 'One Gorky story is selected; the listed titles are examples, not a mandatory closed list. The play «На дне» is a required part of this element.'
  },
  teachingContentPrintedPage: 8,
  lessonPlan: {
    listedLessons: [5, 6, 7, 8, 9, 10, 11],
    coreThematicLessons: [5, 6, 7, 8, 9],
    additionalSpeechDevelopmentLesson: 10,
    reserveLesson: 11,
    accountingRule: 'The thematic-plan allocation remains 5 hours. Lesson 10 is linked to the cross-section «Развитие речи»; lesson 11 is reserve time. Do not add them to the 5 thematic hours when reconciling the annual total.'
  },
  normativeFocus: [
    'Основные этапы жизни и творчества М. Горького',
    'Романтический пафос и суровая правда рассказов писателя',
    'Социально-философская драма «На дне»',
    'История создания и смысл названия пьесы',
    'Тематика, проблематика и система образов',
    '«Три правды» и их трагическое столкновение',
    'Новаторство Горького-драматурга',
    'Сценическая судьба пьесы'
  ]
});

export const GRADE11_GORKY_MODULE_ID = 'PROPOSED.LIT11.GORKY.STORY_AND_DRAMA.POETIC_WORLD';

const exampleStories = ['«Старуха Изергиль»', '«Макар Чудра»', '«Коновалов»'];

export const grade11GorkyStoryDramaModule = Object.freeze({
  manifest: {
    packageName: 'SLOVO_GPT3_RU11_gorky_story_drama_module',
    version: '0.1.0',
    developer: 'GPT-3',
    grade: 11,
    subject: 'literature',
    level: 'basic',
    normativeElement: '1.3',
    planningElement: '1.3',
    durationHours: 5,
    status: 'DRAFT / IN_REVIEW',
    moduleId: GRADE11_GORKY_MODULE_ID,
    normativeMinimum: {
      stories: 1,
      play: '«На дне»',
      selection: 'One story by M. Gorky selected by the teacher/learner; examples in the FWP are not a closed mandatory list.'
    },
    copyrightPolicy: 'Do not embed complete protected stories or the full play, or long quotations. The teacher selects a legally accessible edition and records bibliographic metadata.'
  },
  id: GRADE11_GORKY_MODULE_ID,
  grade: 11,
  subject: 'literature',
  level: 'basic',
  normativeTraceability: 'VERIFIED_AGAINST_OFFICIAL_FWP_2025_TEXT; external subject review still required',
  normativeSource: GRADE11_GORKY_NORMATIVE_TRACE,
  selectedStory: {
    selectionRequired: true,
    examples: exampleStories,
    examplesAreClosedList: false,
    selectedBy: 'teacher_or_learner_with_teacher_approval',
    title: null,
    bibliographicRecord: null
  },
  requiredPlay: {
    title: '«На дне»',
    author: 'М. Горький',
    bibliographicRecord: null,
    stageRecordingOrPerformance: 'optional supplementary interpretation; not a replacement for reading the dramatic text'
  },
  skillIds: [
    'PROPOSED.LIT11.GORKY.STORY.POETIC_METHOD',
    'PROPOSED.LIT11.GORKY.STORY.NARRATIVE_ANALYSIS',
    'PROPOSED.LIT11.GORKY.DRAMA.SOCIAL_PHILOSOPHICAL_CONFLICT',
    'PROPOSED.LIT11.GORKY.DRAMA.CHARACTER_SYSTEM',
    'PROPOSED.LIT11.GORKY.DRAMA.THREE_TRUTHS',
    'PROPOSED.LIT11.GORKY.DRAMA.STAGE_ACTION',
    'PROPOSED.LIT11.GORKY.CROSSGENRE.COMPARE',
    'LIT.INFERENCE.JUSTIFY',
    'LIT.EVIDENCE.EXPLAIN',
    'META.SOURCE.CORROBORATE'
  ],
  fields: [
    { number: 1, name: 'Название и идентичность темы', content: 'М. Горький: один самостоятельно выбранный рассказ и обязательная пьеса «На дне». Единый нормативный элемент 1.3 соединяет прозу и драматургию, но требует раздельного анализа их родо-жанровой организации.' },
    { number: 2, name: 'Возрастные особенности и место темы в программе', content: '11 класс, базовый уровень, 5 часов по тематическому плану. Ученик должен перейти от тематического пересказа к анализу художественного целого, авторской позиции, конфликта, персонажной системы и функции формы. Не предполагается исчерпывающее изучение всего творчества Горького.' },
    { number: 3, name: 'Планируемые предметные результаты', content: 'Ученик читает один рассказ по выбору и пьесу «На дне»; определяет проблематику и жанровую специфику каждого; анализирует романтический пафос и соотношение идеала с суровой правдой в выбранном рассказе; объясняет социально-философскую проблематику пьесы, смысл названия, систему образов, столкновение концепций правды, драматический конфликт и сценическую организацию; подтверждает интерпретацию текстом.' },
    { number: 4, name: 'Навыки и микронавыки', content: 'Различать повествовательную организацию рассказа и драматическое действие; анализировать рамочную/вставную структуру и повествовательные голоса выбранного рассказа, если это применимо; определять конфликт и систему персонажей; объяснять функцию реплик, пауз и ремарок; анализировать «три правды» как столкновение позиций, не сводя пьесу к единственной упрощённой схеме; сопоставлять прозу и драму по проблеме и художественному способу её раскрытия.' },
    { number: 5, name: 'Предварительные знания', content: 'Понятия рассказ, романтизм, реализм, повествователь, герой, композиция, сюжет, конфликт, драма, действие, диалог, монолог, ремарка, сценическое пространство; умение находить текстовое доказательство и различать автора, повествователя и персонажа.' },
    { number: 6, name: 'Входная диагностика', content: 'На коротком фрагменте прозы определить повествователя, точку зрения и конфликт; на фрагменте пьесы определить участников диалога, их цели, препятствие и функцию ремарки. Ответы краткие, без нормативного минимума слов. Отсутствие цитаты не всегда ошибка входа, но фиксируется как дефицит доказательности.' },
    { number: 7, name: 'Интерпретация результатов диагностики', content: 'Раздельно фиксировать: точность чтения повествовательной формы; понимание конфликта; различение авторского и персонажного голоса; анализ реплики/ремарки как действия; системность характеристики персонажей; доказательность; умение удерживать неоднозначность. Нельзя оценивать пьесу как обычный рассказ с пересказом «сюжета» без сценической специфики.' },
    { number: 8, name: 'Пошаговое объяснение', content: 'Для рассказа: автор и историко-литературный контекст → ситуация повествования → герой и его ценностная позиция → конфликт идеала и действительности → композиция и образная система → доказательный вывод. Для пьесы: исходная ситуация → цели персонажей → событие/препятствие → развитие действия → речевые действия и ремарки → система конфликтующих представлений о правде → смысл финала и сценический эффект.' },
    { number: 9, name: 'Алгоритм выполнения', content: 'Не смешивать два рода: отдельно разметить рассказ и пьесу; выписать ключевые проблемные вопросы; определить, как композиция, повествователь/диалог, персонажи и художественные детали создают смысл; затем сформулировать сравнительный тезис, учитывая различия формы.' },
    { number: 10, name: 'Упражнения от простого к сложному', content: 'A — выявить рассказчика/персонажа и исходный конфликт; B — объяснить функцию романтического образа или контраста в выбранном рассказе; C — разобрать драматическую ситуацию и речевое действие в сцене «На дне»; D — сопоставить две позиции о правде и проверить их текстовыми аргументами; E — сравнить, как одна проблема раскрывается в рассказе и драме разными средствами.' },
    { number: 11, name: 'Самостоятельное применение', content: 'Подготовить аналитический комментарий к выбранному рассказу и отдельный аргументированный ответ о конфликте в пьесе. Использовать короткие точные цитаты/локаторы из правомерного издания; не заменять анализ биографическим пересказом.' },
    { number: 12, name: 'Перенос навыка', content: 'Перенести алгоритм на незнакомый фрагмент другого рассказа Горького или другую сцену «На дне», не совпадающие с тренировочным материалом; определить, какие действия остаются общими, а какие обусловлены формой рассказа или драмы.' },
    { number: 13, name: 'Типичные ошибки и причины', content: 'Превращение романтического рассказа в пересказ биографии; отождествление автора и рассказчика; трактовка «трёх правд» как трёх лозунгов без анализа сцен; механическое закрепление одной позиции за одним героем; игнорирование ремарок; смешение драматического конфликта и внешнего сюжета; чтение пьесы как повествовательного текста; сведение социальных и философских вопросов к одной готовой морали.' },
    { number: 14, name: 'Педагогическая коррекция', content: 'Повествовательная трудность — схема «кто рассказывает/кому/откуда знает»; романтический пафос — сопоставление идеала и фактического мира рассказа; слабый анализ конфликта — карта целей/препятствий персонажей; «три правды» — таблица «позиция/аргумент/сцена/ограничение»; ремарки — чтение сцены с разными сценическими решениями; перенос — другой фрагмент без готовой метки.' },
    { number: 15, name: 'Критерии освоения', content: 'Ученик корректно различает прозу и драму; формулирует проблему каждого текста; объясняет функцию формы; анализирует систему персонажей и конфликт; использует точные текстовые основания; допускает аргументированные альтернативные интерпретации. Рубрика SLOVO является авторской и требует экспертизы.' },
    { number: 16, name: 'Повторная диагностика', content: 'Параллельные задания на новом рассказном и драматическом фрагментах. Сопоставлять профили раздельно: повествовательная организация, проблематика, драматический диалог/ремарка, система конфликта, доказательность и перенос.' },
    { number: 17, name: 'Индивидуальный образовательный маршрут', content: 'Маршрут рассказа: повествователь → композиция → герой/идеал → контраст с действительностью. Маршрут драмы: исходная ситуация → конфликт → цели → диалог/ремарки → позиции правды → сценическое решение. Интеграционный маршрут: сравнение двух форм без сведения их к одному приёму.' },
    { number: 18, name: 'Комментарии учителю', content: 'Один рассказ — выбор учителя/ученика в соответствии с ФРП; примеры ФРП не являются закрытым списком. Пьеса «На дне» обязательна в рамках элемента 1.3. Не навязывать единственную трактовку «трёх правд»; требовать текстовые основания. Учитывать редакцию текста и правообладательский статус используемых материалов.' },
    { number: 19, name: 'Материалы ученику', content: 'Карточка анализа рассказа; схема повествовательных уровней; карта драматической сцены; таблица «позиция/аргумент/сцена/ограничение»; чек-лист функции ремарки; сравнительная матрица «прозаическое повествование/драматическое действие».' },
    { number: 20, name: 'Источники и контроль качества', content: 'ФРП СОО «Литература», базовый уровень, 10–11 классы, 2025: тематический план, печатная стр. 56, 5 часов; содержание обучения, печатная стр. 8; кодификатор, печатная стр. 123, элемент 1.3. Поурочное планирование перечисляет уроки 5–11: уроки 5–9 образуют основную последовательность темы; урок 10 связан с подготовкой сочинения (развитие речи), урок 11 — резервный. Эти два пункта не прибавляются к 5 часам тематического плана.' }
  ],
  lessonPlan: {
    coreLessons: [
      { lesson: 5, thematicHour: 1, hoursCountedInThematicPlan: 1, focus: 'Основные этапы жизни и творчества М. Горького. Романтический пафос и суровая правда выбранного рассказа' },
      { lesson: 6, thematicHour: 2, hoursCountedInThematicPlan: 1, focus: 'Социально-философская драма «На дне»: история создания и смысл названия' },
      { lesson: 7, thematicHour: 3, hoursCountedInThematicPlan: 1, focus: 'Тематика, проблематика и система образов драмы «На дне»' },
      { lesson: 8, thematicHour: 4, hoursCountedInThematicPlan: 1, focus: '«Три правды» и их трагическое столкновение: позиции, аргументы, сцены' },
      { lesson: 9, thematicHour: 5, hoursCountedInThematicPlan: 1, focus: 'Новаторство Горького-драматурга и сценическая судьба пьесы' }
    ],
    linkedCrossSectionLessons: [
      { lesson: 10, block: 'Развитие речи', hoursCountedInThematicPlan: 0, focus: 'Подготовка к домашнему сочинению по пьесе «На дне»' },
      { lesson: 11, block: 'Резерв', hoursCountedInThematicPlan: 0, focus: 'Резервное занятие/подготовка к сочинению' }
    ]
  },
  diagnostics: [
    { id: 'DIAG.LIT11.GORKY.01', stage: 'narrative_orientation', skillId: 'PROPOSED.LIT11.GORKY.STORY.NARRATIVE_ANALYSIS', prompt: 'На фрагменте выбранного рассказа определи, кто рассказывает, как организовано повествование и в чём проявляется напряжение между идеалом и действительностью. Укажи два текстовых наблюдения.', evidence: ['narrator_or_story_frame', 'conflict_statement', 'two_textual_observations'] },
    { id: 'DIAG.LIT11.GORKY.02', stage: 'dramatic_situation', skillId: 'PROPOSED.LIT11.GORKY.DRAMA.SOCIAL_PHILOSOPHICAL_CONFLICT', prompt: 'Сформулируй исходную ситуацию и основной конфликт «На дне». Объясни, как пространство ночлежки влияет на отношения персонажей и смысл названия.', evidence: ['initial_situation', 'conflict', 'space_and_title_function'] },
    { id: 'DIAG.LIT11.GORKY.03', stage: 'character_system', skillId: 'PROPOSED.LIT11.GORKY.DRAMA.CHARACTER_SYSTEM', prompt: 'Сопоставь позиции двух персонажей по вопросу правды/человеческого достоинства. Найди аргумент каждой позиции в реплике или сценическом действии и укажи её ограничение.', evidence: ['two_positions', 'dialogue_evidence', 'limitation_or_counterargument'] },
    { id: 'DIAG.LIT11.GORKY.04', stage: 'three_truths', skillId: 'PROPOSED.LIT11.GORKY.DRAMA.THREE_TRUTHS', prompt: 'Объясни, как в пьесе сталкиваются разные представления о правде. Не ограничивайся перечислением формул: покажи, как каждая позиция влияет на конкретный выбор или действие персонажа, и обозначь возможную альтернативную трактовку.', evidence: ['position_map', 'scene_or_speech_evidence', 'consequence', 'alternative_reading'] },
    { id: 'DIAG.LIT11.GORKY.05', stage: 'cross_genre_transfer', skillId: 'PROPOSED.LIT11.GORKY.CROSSGENRE.COMPARE', prompt: 'Сопоставь выбранный рассказ и «На дне» по одной общей проблеме. Объясни, как повествовательная форма рассказа и драматическое действие по-разному раскрывают её. Подтверди вывод фрагментами обоих произведений.', evidence: ['shared_problem', 'prose_form_function', 'drama_form_function', 'evidence_from_both_texts'] }
  ],
  assessment: {
    dimensions: ['genre_and_form', 'theme_and_problem', 'conflict_and_character_system', 'function_of_detail_or_speech', 'textual_evidence', 'alternative_interpretation_and_transfer'],
    levels: { 0: 'Действие не проявлено или ответ не относится к задаче.', 1: 'Фрагментарное распознавание; основание не объяснено.', 2: 'В целом верное объяснение с релевантным текстовым доказательством; отдельные связи раскрыты неполно.', 3: 'Самостоятельный целостный анализ; функция формы объяснена; доказательства точны; альтернативы и ограничения учтены.' },
    weighting: 'Не является федеральной шкалой. Веса и пороги определяются после экспертной проверки и пилота.'
  },
  rightsAndSources: {
    rightsStatus: 'unknown_until_edition_review',
    policy: 'No full stories, play text or long quotations are embedded. Teacher selects an accessible edition and records bibliographic metadata.',
    sourceKinds: ['official_FWP', 'licensed_school_edition', 'academic_Gorky_biography', 'academic_literary_study', 'theatre_archive_or_programme']
  }
});

export function validateGrade11GorkyStoryDramaModule(module = grade11GorkyStoryDramaModule) {
  const errors = [];
  if (!module || typeof module !== 'object') return { valid: false, errors: ['module must be an object'] };
  if (module.id !== GRADE11_GORKY_MODULE_ID || !module.id.startsWith('PROPOSED.')) errors.push('module ID must remain PROPOSED');
  if (module.grade !== 11 || module.subject !== 'literature' || module.level !== 'basic') errors.push('module must target grade 11 basic literature');
  if (module.manifest?.normativeElement !== '1.3' || module.manifest?.planningElement !== '1.3') errors.push('normative and thematic plan codes must both be 1.3');
  if (module.manifest?.durationHours !== 5 || module.normativeSource?.thematicPlan?.hours !== 5) errors.push('thematic-plan allocation must remain 5 hours');
  if (module.normativeSource?.contentElement?.code !== '1.3' || module.normativeSource?.contentElement?.printedPage !== 123) errors.push('codifier content element 1.3 must be traced to printed page 123');
  if (module.normativeSource?.thematicPlan?.printedPage !== 56) errors.push('thematic planning must be traced to printed page 56');
  if (module.selectedStory?.selectionRequired !== true || module.selectedStory?.examplesAreClosedList !== false) errors.push('exactly one selected story is required; examples cannot become a closed list');
  if (module.requiredPlay?.title !== '«На дне»') errors.push('the play «На дне» must remain required');
  if (module.fields?.length !== 20 || module.fields.some((field, index) => field.number !== index + 1 || !field.name || !field.content)) errors.push('exactly 20 complete methodic fields are required');
  if (module.diagnostics?.length !== 5 || new Set(module.diagnostics.map((item) => item.id)).size !== 5) errors.push('five unique diagnostic actions are required');
  if (module.lessonPlan?.coreLessons?.length !== 5 || module.lessonPlan.coreLessons.some((item) => item.hoursCountedInThematicPlan !== 1)) errors.push('five core thematic lessons must reconcile to 5 hours');
  if (module.lessonPlan?.linkedCrossSectionLessons?.some((item) => item.hoursCountedInThematicPlan !== 0)) errors.push('linked speech-development/reserve lessons must not inflate thematic hours');
  if (module.normativeSource?.lessonPlan?.additionalSpeechDevelopmentLesson !== 10 || module.normativeSource?.lessonPlan?.reserveLesson !== 11) errors.push('lesson-plan cross-section links must be explicit');
  if (module.assessment?.levels?.[0] === undefined || module.assessment?.levels?.[3] === undefined) errors.push('analytic rubric descriptors 0–3 are required');
  if (!module.manifest?.copyrightPolicy?.includes('Do not embed complete protected')) errors.push('copyright-safe content policy is required');
  return { valid: errors.length === 0, errors };
}

export default grade11GorkyStoryDramaModule;
