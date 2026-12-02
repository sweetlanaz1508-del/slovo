import contentElements from '../data/content-elements.json' with { type: 'json' };
import registry from '../data/package-registry.json' with { type: 'json' };

export const grade11LiteratureNormativePlan = Object.freeze({
  source: {
    title: 'Федеральная рабочая программа СОО «Литература», базовый уровень, 10–11 классы',
    year: 2025,
    url: 'https://edsoo.ru/wp-content/uploads/2025/07/frp_literatura_10_11-klassy_baza_2025.pdf',
    thematicPlanningPrintedPages: [53, 101],
    codifierPrintedPages: [121, 126]
  },
  grade: 11,
  contentSections: [
    { section: '1', title: 'Литература конца XIX — начала XX века', hours: 11, codes: ['1.1', '1.2', '1.3', '1.4'] },
    { section: '2', title: 'Литература XX века', hours: 60, codes: Array.from({ length: 23 }, (_, i) => `2.${i + 1}`) },
    { section: '3', title: 'Проза второй половины XX — начала XXI века', hours: 3, codes: ['3.1'] },
    { section: '4', title: 'Поэзия второй половины XX — начала XXI века', hours: 2, codes: ['3.2'] },
    { section: '5', title: 'Драматургия второй половины XX — начала XXI века', hours: 1, codes: ['3.3'] },
    { section: '6', title: 'Литература народов России', hours: 2, codes: ['4'] },
    { section: '7', title: 'Зарубежная литература', hours: 4, codes: ['5.1', '5.2', '5.3'] }
  ],
  crossSectionBlocks: [
    { title: 'Развитие речи', hours: 7 },
    { title: 'Внеклассное чтение', hours: 2 },
    { title: 'Итоговые контрольные работы', hours: 4 },
    { title: 'Подготовка и защита проектов', hours: 4 },
    { title: 'Резервное время', hours: 2 }
  ],
  annualTotal: 102,
  subjectResults: [
    { code: 1, summary: 'Соотнесение литературы конца XIX — начала XXI века с общественной жизнью и культурой; историческая преемственность.' },
    { code: 2, summary: 'Осознание взаимосвязи языкового, литературного, интеллектуального и духовно-нравственного развития личности.' },
    { code: 3, summary: 'Приобщение к отечественному литературному наследию и понимание места русской литературы в мировом процессе.' },
    { code: 4, summary: 'Знание содержания и ключевых проблем произведений русской, зарубежной литературы и литературы народов России.' },
    { code: 5, summary: 'Учёт историко-культурного контекста, времени создания, традиции, связи с современностью и сквозных тем.' },
    { code: 6, summary: 'Выявление образов, тем, идей и проблем; аргументированные устные и письменные высказывания и участие в дискуссии.' },
    { code: 7, summary: 'Самостоятельное осмысление художественной картины жизни в единстве эмоционального восприятия и интеллектуального понимания.' },
    { code: 8, summary: 'Выразительное чтение, в том числе наизусть, не менее 10 произведений и/или фрагментов.' },
    { code: 9, summary: 'Самостоятельный анализ формы и содержания, подтекста и неоднозначности; применение литературоведческих понятий.' },
    { code: 10, summary: 'Самостоятельное сопоставление русской и зарубежной литературы и её интерпретаций в других видах искусства.' },
    { code: 11, summary: 'Представление о языке художественной литературы как эстетической системе и изобразительно-выразительных возможностях русского языка.' },
    { code: 12, summary: 'Самостоятельное устное и письменное истолкование; информационная переработка текстов; сочинение не менее 250 слов и редактирование.' },
    { code: 13, summary: 'Самостоятельная работа с разными информационными источниками, медиапространством и библиотечными системами.' }
  ],
  auditFindings: [
    { id: 'AUDIT-01', severity: 'high', code: '2.13', issue: 'Расхождение минимального числа авторов в разных частях ФРП.', thematicPlan: 'Не менее трёх писателей по выбору (печатная стр. 79).', codifier: 'Не менее двух писателей по выбору (печатная стр. 125).', handling: 'Сохранять конфликт; для консервативного тематического планирования предусматривать не менее трёх авторов до официального разъяснения.' },
    { id: 'AUDIT-02', severity: 'high', issue: 'Одиннадцать предметных пакетов зарегистрированы как черновики; для остальных элементов нет авторо-/произведенчески-специфического пакета.', handling: 'Не считать общие навыковые модули заменой конкретному предметному модулю.' },
    { id: 'AUDIT-03', severity: 'medium', issue: 'Коды тематического плана и кодификатора местами различаются.', handling: 'Сохранять planCode и contentCode отдельно; например, блоки поэзии/драматургии 2-й половины XX века имеют тематические коды 4.1/5.1 и кодификаторные 3.2/3.3.' },
    { id: 'AUDIT-04', severity: 'medium', code: '8', issue: 'Накопительная норма выразительного чтения не менее 10 произведений и/или фрагментов.', handling: 'Вести отдельный годовой трекер; наличие пакета не доказывает достижение учеником порога.' },
    { id: 'AUDIT-05', severity: 'medium', code: '10', issue: 'Сопоставление русской и зарубежной литературы с другими видами искусства — курсный результат.', handling: 'Один сравнительный модуль даёт только одно свидетельство; использовать отдельный курсный реестр результата 10.' },
    { id: 'AUDIT-06', severity: 'medium', code: '12', issue: 'Минимум 250 слов относится к соответствующему сочинению, а не к коротким диагностическим ответам.', handling: 'Проверять в релевантных письменных заданиях; не применять к коротким входным/выходным диагностикам.' }
  ]
});

const specific = registry.contentSpecificModules;
const routeModules = registry.contentRouteModules;
const crossModules = registry.crossCuttingModules;
const genericModules = registry.genericSkillModules;

function buildRow(item) {
  const specificModule = specific[item.code] ?? null;
  const availableGenericSkillModules = (item.skillFamilies ?? [])
    .filter((family) => genericModules[family])
    .map((family) => genericModules[family]);
  const availableContentRouteModules = Object.values(routeModules)
    .filter((module) => module.contentCodes.includes(item.code));
  const availableCrossCuttingModules = Object.values(crossModules)
    .filter((module) => module.relatedContentCodes?.includes(item.code));

  let contentSpecificStatus = 'REQUIRED_NOT_YET_REGISTERED';
  if (specificModule) contentSpecificStatus = 'REGISTERED_DRAFT_IN_REVIEW';
  else if (availableContentRouteModules.length) contentSpecificStatus = 'ROUTE_AVAILABLE_CONTENT_SPECIFIC_WORK_NOT_VERIFIED';
  else if (availableCrossCuttingModules.length) contentSpecificStatus = 'CROSS_CUTTING_SUPPORT_ONLY_SPECIFIC_MODULE_REQUIRED';

  return {
    ...item,
    contentSpecificModule: specificModule
      ? { ...specificModule, status: contentSpecificStatus, completion: 'NOT_COMPLETE_AWAITING_EXPERT_REVIEW' }
      : { status: contentSpecificStatus, completion: 'NOT_COMPLETE', note: 'Generic skills, route packages and cross-cutting modules do not imply a complete author/work-specific package.' },
    availableGenericSkillModules,
    availableContentRouteModules,
    availableCrossCuttingModules,
    sourceConflict: item.code === '2.13' ? {
      status: 'CONFLICT_IN_OFFICIAL_FRP',
      thematicPlanMinimumAuthors: 3,
      codifierMinimumAuthors: 2,
      handling: 'Preserve the discrepancy; conservatively use at least three authors for thematic planning until official clarification.'
    } : null
  };
}

export function buildGrade11LiteratureCoverageReport() {
  const rows = contentElements.map(buildRow);
  const plannedContentHours = rows.reduce((sum, row) => sum + row.hours, 0);
  const crossSectionHours = grade11LiteratureNormativePlan.crossSectionBlocks.reduce((sum, block) => sum + block.hours, 0);
  const registeredSpecificDrafts = rows.filter((row) => row.contentSpecificModule.status === 'REGISTERED_DRAFT_IN_REVIEW').length;
  const availableRoutes = rows.filter((row) => row.availableContentRouteModules.length > 0).length;
  const crossCuttingSupported = rows.filter((row) => row.availableCrossCuttingModules.length > 0).length;
  const genericSupported = rows.filter((row) => row.availableGenericSkillModules.length > 0).length;
  const missingSpecific = rows.filter((row) => !specific[row.code]).length;

  return {
    schemaVersion: '1.0.0',
    release: '0.1.11',
    grade: 11,
    subject: 'Литература',
    level: 'basic',
    source: grade11LiteratureNormativePlan.source,
    totals: {
      contentElements: rows.length,
      plannedContentHours,
      crossSectionHours,
      annualHours: plannedContentHours + crossSectionHours,
      genericSkillSupportedElements: genericSupported,
      elementsWithContentRoutePackages: availableRoutes,
      elementsWithCrossCuttingSupport: crossCuttingSupported,
      registeredDraftContentSpecificModules: registeredSpecificDrafts,
      completedContentSpecificModules: 0,
      unregisteredContentSpecificModules: missingSpecific,
      requiredContentSpecificModules: rows.length
    },
    resultCoverage: {
      subjectResults: grade11LiteratureNormativePlan.subjectResults,
      independentRequirements: {
        result8: { ...registry.courseEvidenceModules.expressiveReading, mastery: 'PENDING_REAL_LEARNER_RECORDS_AND_TEACHER_VERIFICATION' },
        result10: { ...registry.courseEvidenceModules.subjectResult10Ledger, comparisonModule: crossModules.comparativeLiteratureFilm, mastery: 'COURSE_LEVEL_REPEATED_EVIDENCE_AND_HUMAN_REVIEW_REQUIRED' },
        result12: { code: 12, minimumEssayWords: 250, status: 'ASSESS_IN_RELEVANT_WRITING_TASKS', appliesToShortEntryDiagnostics: false },
        result13: { ...registry.courseEvidenceModules.sourceResearchResult13, mastery: 'PENDING_REAL_LEARNER_EVIDENCE_AND_TEACHER_VERIFICATION', automaticMastery: false }
      }
    },
    registries: registry,
    auditFindings: grade11LiteratureNormativePlan.auditFindings,
    content: rows
  };
}

export function validateGrade11LiteratureCoverageReport(report = buildGrade11LiteratureCoverageReport()) {
  const errors = [];
  const rows = report?.content ?? [];
  const codes = rows.map((row) => row.code);
  if (report?.grade !== 11) errors.push('grade must be 11');
  if (rows.length !== 34) errors.push('exactly 34 content elements are required');
  if (new Set(codes).size !== 34) errors.push('content codes must be unique');
  if (report?.totals?.plannedContentHours !== 83) errors.push('content-section hours must equal 83');
  if (report?.totals?.crossSectionHours !== 19) errors.push('cross-section hours must equal 19');
  if (report?.totals?.annualHours !== 102) errors.push('annual hours must equal 102');
  if (report?.totals?.registeredDraftContentSpecificModules !== 15) errors.push('15 content-specific draft modules must be registered');
  if (report?.totals?.completedContentSpecificModules !== 0) errors.push('draft modules must not be counted complete');
  if (report?.totals?.unregisteredContentSpecificModules !== 19) errors.push('19 content elements must remain without a content-specific package');
  if (report?.registries?.contentSpecificModules?.['2.13']) errors.push('2.13 must not be falsely assigned a single-author content-specific module');
  if (report?.registries?.contentSpecificModules?.['2.9']?.hours !== 4) errors.push('Sholokhov module for 2.9 must match the four-hour thematic allocation');
  if (report?.registries?.contentSpecificModules?.['2.9']?.minimumChapterCount !== null) errors.push('Sholokhov module must not invent a numeric chapter minimum');
  if (report?.registries?.contentSpecificModules?.['2.9']?.wholeNovelRequiredByThisElement !== false) errors.push('selected chapters must not be misrepresented as compulsory full-novel reading');
  if (report?.registries?.contentSpecificModules?.['2.9']?.editionMapRequired !== true) errors.push('Sholokhov selected chapters must be mapped to a teacher-selected edition');
  if (JSON.stringify(report?.registries?.contentSpecificModules?.['2.9']?.coreLessonNumbers) !== JSON.stringify([44,45,46,47])) errors.push('Sholokhov core lessons 44–47 must account for the four thematic hours');
  if (report?.registries?.contentSpecificModules?.['2.9']?.relatedSpeechLesson?.countedInThematicHours !== false) errors.push('Sholokhov lesson 48 development of speech must not be counted in the four hours');
  if (report?.registries?.contentSpecificModules?.['2.9']?.relatedEssayLesson?.countedInThematicHours !== false) errors.push('Sholokhov/Bulgakov essay preparation lesson 53 must not be counted in the four hours');
  if (report?.registries?.contentSpecificModules?.['1.3']?.hours !== 5) errors.push('Gorky module for 1.3 must match the five-hour thematic allocation');
  if (report?.registries?.contentSpecificModules?.['1.3']?.status !== 'REGISTERED_DRAFT_IN_REVIEW') errors.push('Gorky module for 1.3 must remain draft pending expert review');
  if (report?.registries?.contentSpecificModules?.['2.2']?.hours !== 4) errors.push('Blok module for 2.2 must match the four-hour thematic allocation');
  if (report?.registries?.contentSpecificModules?.['2.2']?.minimumPoems !== 3) errors.push('Blok module must retain the minimum of three selected poems');
  if (report?.registries?.contentSpecificModules?.['2.2']?.requiredLongWork !== '«Двенадцать»') errors.push('Blok poem Twelve must remain a required long work');
  if (report?.registries?.contentSpecificModules?.['2.2']?.status !== 'REGISTERED_DRAFT_IN_REVIEW') errors.push('Blok module for 2.2 must remain draft pending expert review');
  if (report?.registries?.contentSpecificModules?.['2.2']?.relatedSpeechLesson?.countedInThematicHours !== false) errors.push('cross-section speech lesson 31 must not be counted in the four thematic hours');
  if (report?.registries?.contentSpecificModules?.['2.3']?.hours !== 4) errors.push('Mayakovsky module for 2.3 must match the four-hour thematic allocation');
  if (report?.registries?.contentSpecificModules?.['2.3']?.minimumPoems !== 3) errors.push('Mayakovsky module must retain the minimum of three selected poems');
  if (report?.registries?.contentSpecificModules?.['2.3']?.requiredLongWork !== '«Облако в штанах»') errors.push('Mayakovsky poem Cloud in Trousers must remain a required long work');
  if (report?.registries?.contentSpecificModules?.['2.3']?.status !== 'REGISTERED_DRAFT_IN_REVIEW') errors.push('Mayakovsky module for 2.3 must remain draft pending expert review');
  if (report?.registries?.contentSpecificModules?.['2.3']?.relatedSpeechLesson?.countedInThematicHours !== false) errors.push('cross-section speech lesson 31 must not be counted in the four Mayakovsky thematic hours');
  if (report?.registries?.contentSpecificModules?.['2.7']?.hours !== 4) errors.push('Akhmatova module for 2.7 must match the four-hour thematic allocation');
  if (report?.registries?.contentSpecificModules?.['2.7']?.minimumPoems !== 3) errors.push('Akhmatova module must retain the minimum of three selected poems');
  if (report?.registries?.contentSpecificModules?.['2.7']?.requiredLongWork !== '«Реквием»') errors.push('Akhmatova poem Requiem must remain a required long work');
  if (report?.registries?.contentSpecificModules?.['2.7']?.status !== 'REGISTERED_DRAFT_IN_REVIEW') errors.push('Akhmatova module for 2.7 must remain draft pending expert review');
  if (JSON.stringify(report?.registries?.contentSpecificModules?.['2.7']?.coreLessonNumbers) !== JSON.stringify([36,37,38,39])) errors.push('Akhmatova core lessons 36–39 must account for the four thematic hours');
  if (report?.registries?.contentSpecificModules?.['2.7']?.relatedAssessmentBlock?.countedInThematicHours !== false) errors.push('course-control lessons 40–41 must not be counted in the four Akhmatova thematic hours');
  if (JSON.stringify(report?.registries?.contentSpecificModules?.['2.3']?.coreLessonNumbers) !== JSON.stringify([24,25,26,27])) errors.push('Mayakovsky core lessons 24–27 must account for the four content hours');
  const war = rows.find((row) => row.code === '2.13');
  if (war?.sourceConflict?.status !== 'CONFLICT_IN_OFFICIAL_FRP' || war?.sourceConflict?.thematicPlanMinimumAuthors !== 3 || war?.sourceConflict?.codifierMinimumAuthors !== 2) errors.push('2.13 official discrepancy must be preserved');
  for (const code of Object.keys(specific)) {
    const row = rows.find((item) => item.code === code);
    if (!row || row.contentSpecificModule.id !== specific[code].id) errors.push(`specific module mapping mismatch for ${code}`);
    if (row?.contentSpecificModule?.status !== 'REGISTERED_DRAFT_IN_REVIEW') errors.push(`specific module ${code} must remain draft`);
    if (row?.contentSpecificModule?.completion !== 'NOT_COMPLETE_AWAITING_EXPERT_REVIEW') errors.push(`specific module ${code} cannot be marked complete`);
    if (row?.hours !== specific[code].hours) errors.push(`module hours mismatch for ${code}`);
    if (specific[code].status !== 'REGISTERED_DRAFT_IN_REVIEW') errors.push(`specific module ${code} must remain draft`);
    if (!specific[code].dropboxContentHash || !specific[code].fileId || !specific[code].size) errors.push(`package provenance missing for ${code}`);
  }
  for (const code of ['4', '5.1', '5.2', '5.3']) {
    const row = rows.find((item) => item.code === code);
    if (!row?.availableContentRouteModules.length) errors.push(`content route package missing for ${code}`);
    if (row?.contentSpecificModule.status === 'REGISTERED_DRAFT_IN_REVIEW') errors.push(`route package must not be counted as author-specific package for ${code}`);
  }
  for (const code of ['2.11', '5.1']) {
    const row = rows.find((item) => item.code === code);
    if (!row?.availableCrossCuttingModules.some((m) => m.subjectResultCode === '10')) errors.push(`result 10 cross-topic module link missing for ${code}`);
  }
  if (report?.resultCoverage?.independentRequirements?.result8?.minimumDistinctWorksOrFragments !== 10) errors.push('result 8 cumulative reading requirement missing');
  if (report?.resultCoverage?.independentRequirements?.result10?.subjectResultCode !== '10') errors.push('result 10 course ledger missing');
  if (report?.resultCoverage?.independentRequirements?.result12?.minimumEssayWords !== 250 || report.resultCoverage.independentRequirements.result12.appliesToShortEntryDiagnostics !== false) errors.push('result 12 250-word requirement boundary missing');
  const result13 = report?.resultCoverage?.independentRequirements?.result13;
  if (result13?.subjectResultCode !== '13') errors.push('result 13 course-level source portfolio must be registered');
  if (result13?.id !== registry.courseEvidenceModules.sourceResearchResult13?.id) errors.push('result 13 portfolio ID mismatch');
  if (result13?.normativeNumericThreshold !== null) errors.push('result 13 must not invent a numeric source-count threshold');
  if (result13?.automaticMastery !== false || result13?.mastery !== 'PENDING_REAL_LEARNER_EVIDENCE_AND_TEACHER_VERIFICATION') errors.push('result 13 mastery must remain pending human verification');
  if (!registry.courseEvidenceModules.sourceResearchResult13?.fileId || !registry.courseEvidenceModules.sourceResearchResult13?.dropboxContentHash) errors.push('result 13 package provenance missing');
  if (!report?.auditFindings?.some((item) => item.id === 'AUDIT-01')) errors.push('2.13 discrepancy audit finding missing');
  if (report?.totals?.completedContentSpecificModules !== 0) errors.push('no draft package may be reported as complete');
  return { valid: errors.length === 0, errors };
}

export const grade11LiteratureCoverageReport = buildGrade11LiteratureCoverageReport();
