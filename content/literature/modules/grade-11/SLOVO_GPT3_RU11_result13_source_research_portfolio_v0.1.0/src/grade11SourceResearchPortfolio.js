export const GRADE11_SOURCE_RESEARCH_REQUIREMENT = Object.freeze({
  grade: 11,
  subject: 'literature',
  subjectResultCode: '13',
  source: 'ФРП СОО «Литература», базовый уровень, 10–11 классы, 2025',
  printedPages: [122, 123],
  wordingSummary: 'Самостоятельная работа с разными информационными источниками, медиапространством и библиотечными системами.',
  normativeBoundary: 'ФРП формулирует качественный результат, но не устанавливает минимального количества источников, типов источников или обязательных цифровых платформ. Количественные ориентиры, рубрики и маршруты SLOVO являются авторскими средствами наблюдения, а не федеральными нормативами.',
  numericThreshold: null
});

export const GRADE11_SOURCE_RESEARCH_PORTFOLIO_ID = 'LIT11.COURSE.RESULT13.SOURCE_RESEARCH_PORTFOLIO';

export const REQUIRED_PORTFOLIO_MODULE_FIELDS = Object.freeze([
  'identity', 'normativeBasis', 'courseScope', 'priorKnowledge', 'entryDiagnostic',
  'diagnosticInterpretation', 'sourceSearchAlgorithm', 'sourceSelectionAlgorithm',
  'sourceEvaluationAlgorithm', 'citationAndBibliography', 'mediaAndLibrarySystems',
  'independentApplication', 'transferTask', 'commonErrors', 'correctionRoutes',
  'assessmentCriteria', 'teacherReview', 'learnerPrivacy', 'learnerMaterials', 'qualityAndLimitations'
]);

export const grade11SourceResearchPortfolio = Object.freeze({
  id: GRADE11_SOURCE_RESEARCH_PORTFOLIO_ID,
  title: 'Курсовой портфель самостоятельной работы с источниками, медиапространством и библиотечными системами',
  grade: 11,
  subject: 'literature',
  level: 'basic',
  status: 'DRAFT_IN_REVIEW',
  normative: GRADE11_SOURCE_RESEARCH_REQUIREMENT,
  fields: {
    identity: 'Курсный портфель доказательств предметного результата 13. Он собирает наблюдаемые действия ученика из разных тематических модулей и не дублирует локальные библиографические карточки.',
    normativeBasis: 'Предметный результат 13 ФРП СОО «Литература», базовый уровень, 10–11 классы, 2025; печатные страницы 122–123. Точная проверка формулировки и локального нормативного документа школы требуется перед утверждением.',
    courseScope: 'Источники по художественным произведениям, биографии и истории текста, историко-культурному контексту, литературной критике, переводам, библиотечным и медиаресурсам. Портфель объединяет задания из предметных модулей 11 класса, развития речи и самостоятельной работы.',
    priorKnowledge: 'Ученик умеет формулировать информационный вопрос, различает автора и организацию-издателя, понимает назначение каталога, словаря, справочника и научной публикации, может составить краткую библиографическую запись.',
    entryDiagnostic: 'На одном учебном запросе ученик находит два потенциально релевантных источника, определяет тип и происхождение каждого, объясняет, какой вопрос может подтвердить каждый источник и где нужны дополнительные данные. Источники и запрос выдаёт учитель; личные аккаунты ученика не требуются.',
    diagnosticInterpretation: 'Раздельно фиксируются: формулировка запроса; выбор канала поиска; идентификация происхождения; релевантность; проверка даты/издания; сопоставление подтверждений; описание ограничений; библиографическая фиксация; корректное использование материала. Само наличие URL или выдача поисковой системы не свидетельствует о надёжности.',
    sourceSearchAlgorithm: 'Вопрос к тексту → ключевые понятия и варианты имени/названия → выбор подходящего канала (каталог, научный ресурс, архивный справочник, энциклопедия, медиаресурс) → поиск → фиксация поискового запроса и даты доступа → сохранение библиографических метаданных.',
    sourceSelectionAlgorithm: 'Кто создал ресурс? Какова задача публикации? Есть ли редактор, издатель, учреждение или научный журнал? Какой тип источника перед нами? Соответствует ли материал конкретному вопросу? Какова дата/редакция? Какие сведения можно и нельзя из него вывести?',
    sourceEvaluationAlgorithm: 'Утверждение → источник, который его поддерживает → независимое подтверждение или сопоставление → различие между первичным документом, каталоговой записью, научной публикацией и редакторской перепечаткой → ограничения и остаточная неопределённость.',
    citationAndBibliography: 'Сохранить автора/организацию, название, тип публикации, издателя/платформу, год/дату, страницы или каталожный шифр, DOI/URL и дату обращения при наличии. Не подменять библиографическую запись пересказом поисковой сниппет-строки.',
    mediaAndLibrarySystems: 'Предусмотрены каталоги государственных и региональных библиотек, электронные библиотеки, научные журналы и репозитории, архивные/музейные каталоги, проверенные медиаресурсы и цифровые коллекции. Конкретный доступ зависит от учреждения и учебной задачи; платная подписка и личная регистрация не являются обязательными.',
    independentApplication: 'Ученик самостоятельно готовит источниковую карточку к выбранному произведению и обосновывает, какие именно положения интерпретации подтверждаются каждым источником, а какие остаются гипотезами.',
    transferTask: 'Новый автор или произведение, ранее не разобранный классом вопрос и другой тип источника. Ученик самостоятельно выбирает канал поиска, оформляет запись, сопоставляет сведения и объясняет ограничения.',
    commonErrors: 'Считать верхнюю строку поиска авторитетным источником; путать дату создания и публикации; принимать каталоговую запись за доказательство содержания; цитировать вторичную публикацию как первичный документ; игнорировать издательскую/переводческую редакцию; делать сильный вывод по одному неполному источнику.',
    correctionRoutes: 'Проблема поиска — сузить запрос и выбрать каталог/базу по типу вопроса. Проблема происхождения — разобрать издателя и тип ресурса. Проблема доказательности — таблица «утверждение/подтверждение/ограничение». Проблема цитирования — заполнить пропущенные библиографические поля. Проблема переноса — новый запрос и иной канал поиска.',
    assessmentCriteria: 'Аналитическая рубрика SLOVO по шести осям: постановка запроса; самостоятельность поиска; идентификация и релевантность источника; оценка достоверности/ограничений; точность библиографической фиксации; корректное использование/сопоставление сведений. Уровни 0–3 являются авторской диагностической шкалой, не шкалой ФРП.',
    teacherReview: 'Учитель подтверждает соответствие источников вопросу, правильность библиографической записи, корректность выводов и границ достоверности. Решение об освоении результата 13 остаётся человеческим и курсовым; число записей само по себе не переводит результат в «достигнут».',
    learnerPrivacy: 'Используется opaque learnerRef. Не сохранять ФИО, контакты, дату рождения, пароли, частные учётные записи, историю личного браузера и персональные переписки. В портфеле хранятся ссылки/метаданные и учебное описание использования, а не полные тексты защищённых произведений.',
    learnerMaterials: 'Карточка информационного вопроса; маршрут выбора каталога/базы; чек-лист происхождения источника; библиографический шаблон; матрица «утверждение — источник — что подтверждено — предел»; памятка по первичным/вторичным источникам.',
    qualityAndLimitations: 'ФРП не задаёт числового минимума источников или обязательного перечня платформ. Портфель является авторским инструментом SLOVO для накопления свидетельств; он требует проверки предметным экспертом, согласования политики данных, пилотирования и связи с реальными работами ученика.'
  }
});

export const REQUIRED_SOURCE_EVIDENCE_FIELDS = Object.freeze([
  'evidenceId', 'learnerRef', 'inquiryId', 'inquiryQuestion', 'useInStudy',
  'sourceType', 'creatorOrInstitution', 'title', 'publicationOrUpdateDate',
  'accessedOn', 'bibliographicRecord', 'claimChecked', 'whatSourceSupports',
  'sourceLimitations', 'learnerAction', 'teacherReview'
]);

const ALLOWED_SOURCE_TYPES = new Set([
  'library_catalogue', 'archive_or_museum_catalogue', 'primary_document',
  'academic_publication', 'reference_work', 'publisher_edition',
  'curated_digital_collection', 'media_publication', 'other'
]);
const ALLOWED_LEARNER_ACTIONS = new Set(['found', 'selected', 'evaluated', 'compared', 'used', 'cited']);
const ALLOWED_REVIEW_STATUSES = new Set(['pending', 'accepted', 'revision_required', 'rejected']);
const DIRECT_PERSONAL_DATA_KEYS = new Set(['name', 'fullName', 'email', 'phone', 'birthDate', 'address', 'studentName']);

function isDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
}

export function validateGrade11SourceEvidence(record) {
  const errors = [];
  if (!record || typeof record !== 'object' || Array.isArray(record)) return { valid: false, errors: ['record must be an object'] };
  for (const field of REQUIRED_SOURCE_EVIDENCE_FIELDS) {
    if (record[field] === undefined || record[field] === null || record[field] === '') errors.push(`${field} is required`);
  }
  if (record.sourceType && !ALLOWED_SOURCE_TYPES.has(record.sourceType)) errors.push('sourceType is not supported');
  if (record.accessedOn && !isDate(record.accessedOn)) errors.push('accessedOn must be YYYY-MM-DD');
  if (record.publicationOrUpdateDate && !isDate(record.publicationOrUpdateDate) && !/^\d{4}$/.test(record.publicationOrUpdateDate)) errors.push('publicationOrUpdateDate must be YYYY or YYYY-MM-DD');
  if (record.learnerAction && (!Array.isArray(record.learnerAction) || record.learnerAction.length === 0 || record.learnerAction.some((item) => !ALLOWED_LEARNER_ACTIONS.has(item)))) errors.push('learnerAction must contain supported actions');
  if (record.teacherReview && (!ALLOWED_REVIEW_STATUSES.has(record.teacherReview.status) || !record.teacherReview.reviewerRef)) errors.push('teacherReview needs a supported status and reviewerRef');
  if (record.sourceType === 'library_catalogue' && !record.bibliographicRecord?.catalogueId && !record.bibliographicRecord?.callNumber) errors.push('library catalogue evidence needs catalogueId or callNumber');
  if (record.sourceType === 'archive_or_museum_catalogue' && !record.bibliographicRecord?.catalogueId && !record.bibliographicRecord?.collectionReference) errors.push('archive/museum evidence needs a catalogue or collection reference');
  if (record.sourceType !== 'library_catalogue' && record.sourceType !== 'archive_or_museum_catalogue' && record.url && !/^https?:\/\//.test(record.url)) errors.push('url must be http(s)');
  for (const key of Object.keys(record)) if (DIRECT_PERSONAL_DATA_KEYS.has(key)) errors.push(`direct personal-data field is forbidden: ${key}`);
  if (!record.sourceLimitations || !String(record.sourceLimitations).trim()) errors.push('sourceLimitations must be explicit');
  return { valid: errors.length === 0, errors };
}

export function validateGrade11SourceResearchPortfolio(portfolio = grade11SourceResearchPortfolio) {
  const errors = [];
  if (portfolio?.grade !== 11 || portfolio?.subjectResultCode !== undefined && portfolio.subjectResultCode !== '13') errors.push('portfolio must target grade 11 literature result 13');
  if (!portfolio?.id?.startsWith('LIT11.COURSE.RESULT13.')) errors.push('portfolio ID must use the result 13 course namespace');
  const fields = portfolio?.fields ?? {};
  for (const field of REQUIRED_PORTFOLIO_MODULE_FIELDS) if (!String(fields[field] ?? '').trim()) errors.push(`module field is missing: ${field}`);
  if (portfolio?.normative?.subjectResultCode !== '13') errors.push('normative subject result code 13 is required');
  if (portfolio?.normative?.numericThreshold !== null) errors.push('do not invent a numeric normative threshold');
  return { valid: errors.length === 0, errors, checks: { filledFields: REQUIRED_PORTFOLIO_MODULE_FIELDS.filter((field) => String(fields[field] ?? '').trim()).length } };
}

export function summarizeGrade11SourcePortfolio(records = []) {
  const validation = records.map((record) => validateGrade11SourceEvidence(record));
  const allValid = records.length > 0 && validation.every((item) => item.valid);
  const accepted = records.filter((record) => record?.teacherReview?.status === 'accepted').length;
  const pending = records.filter((record) => record?.teacherReview?.status === 'pending').length;
  const withLimitations = records.filter((record) => typeof record?.sourceLimitations === 'string' && record.sourceLimitations.trim().length > 0).length;
  return {
    resultCode: '13',
    recordCount: records.length,
    validRecordCount: validation.filter((item) => item.valid).length,
    teacherAcceptedRecordCount: accepted,
    pendingReviewRecordCount: pending,
    evidenceState: records.length === 0 ? 'NO_EVIDENCE' : allValid ? (accepted > 0 ? 'VERIFIED_EVIDENCE_PRESENT' : 'EVIDENCE_AWAITING_TEACHER_REVIEW') : 'PORTFOLIO_HAS_INVALID_RECORDS',
    courseDecision: 'PENDING_HUMAN_COURSE_REVIEW',
    normativeNumericThreshold: null,
    sourceLimitationsRecorded: withLimitations,
    masteryClaimAllowed: false
  };
}

export function validateGrade11SourcePortfolio(records = []) {
  const errors = [];
  const ids = records.map((record) => record?.evidenceId).filter(Boolean);
  if (new Set(ids).size !== ids.length) errors.push('evidenceId values must be unique');
  records.forEach((record, index) => {
    const result = validateGrade11SourceEvidence(record);
    for (const error of result.errors) errors.push(`record[${index}]: ${error}`);
  });
  const summary = summarizeGrade11SourcePortfolio(records);
  if (summary.masteryClaimAllowed !== false) errors.push('portfolio must never claim mastery automatically');
  return { valid: errors.length === 0, errors, summary };
}
