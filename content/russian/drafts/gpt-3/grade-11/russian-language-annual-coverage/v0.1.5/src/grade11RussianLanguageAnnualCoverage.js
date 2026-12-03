/**
 * SLOVO annual coverage audit for grade 11 Russian language (basic level).
 * This is a planning/traceability registry, not evidence of learner mastery.
 * Normative thematic codes, subject-result codes and content-element codes
 * are intentionally stored in separate fields.
 */
export const grade11RussianLanguageAnnualCoverage = Object.freeze({
  manifest: {
    packageName: 'SLOVO_GPT3_RU11_russian_language_annual_coverage',
    version: '0.1.5',
    developer: 'GPT-3',
    grade: 11,
    subject: 'russian_language',
    level: 'basic',
    status: 'DRAFT / IN_REVIEW',
    annualHours: 68,
    normativeSource: {
      title: 'ФРП СОО «Русский язык», базовый уровень, 10–11 классы',
      year: 2025,
      url: 'https://edsoo.ru/wp-content/uploads/2025/07/2025_soo_frp_russkij-yazyk_10_11.pdf',
      thematicPlanningPrintedPages: [49, 64],
      codifierPrintedPages: [81, 84]
    }
  },
  codeLayers: {
    subjectResults: {
      ecology: ['1.1', '1.2'],
      syntax: ['2.1.1', '2.1.2', '2.1.3', '2.1.4'],
      punctuation: ['2.2.1', '2.2.2', '2.2.3'],
      functionalStylistics: ['3.1', '3.2', '3.3', '3.4']
    },
    contentElements: {
      ecology: ['1.1', '1.2'],
      syntax: ['2.1.1', '2.1.2', '2.1.3', '2.1.4', '2.1.5', '2.1.6', '2.1.7', '2.1.8', '2.1.9', '2.1.10'],
      punctuation: ['2.2.1', '2.2.2', '2.2.3', '2.2.4', '2.2.5', '2.2.6', '2.2.7', '2.2.8', '2.2.9', '2.2.10', '2.2.11', '2.2.12'],
      functionalStylistics: ['3.1', '3.2', '3.3', '3.4', '3.5', '3.6', '3.7']
    }
  },
  annualAreas: [
    {
      key: 'languageEcology',
      title: 'Общие сведения о языке: экология языка и культура речи',
      hours: 2,
      thematicPlanCodes: ['1.1'],
      subjectResultCodes: ['1.1', '1.2'],
      contentElementCodes: ['1.1', '1.2'],
      packageStatus: 'REGISTERED_DRAFT_IN_REVIEW',
      package: 'SLOVO_GPT3_RU11_language_ecology_module_v0.1.0.zip',
      evidenceNote: 'Черновой пакет зарегистрирован: контекстная оценка речевой среды, уместности сниженной/разговорной лексики и заимствований, речевого этикета; требуется экспертная вычитка и апробация.'
    },
    {
      key: 'syntax',
      title: 'Синтаксис и синтаксические нормы',
      hours: 17,
      thematicPlanCodes: ['2.1', '2.2', '2.3', '2.4', '2.5', '2.6', '2.7', '2.8'],
      subjectResultCodes: ['2.1.1', '2.1.2', '2.1.3', '2.1.4'],
      contentElementCodes: ['2.1.1', '2.1.2', '2.1.3', '2.1.4', '2.1.5', '2.1.6', '2.1.7', '2.1.8', '2.1.9', '2.1.10'],
      packageStatus: 'REGISTERED_DRAFT_IN_REVIEW',
      package: 'SLOVO_GPT3_RU11_syntax_norms_module_v0.1.0.zip',
      evidenceNote: 'Исполняемый методический пакет имеется; предметная экспертиза и апробация не проведены.'
    },
    {
      key: 'punctuation',
      title: 'Пунктуация и основные правила пунктуации',
      hours: 17,
      thematicPlanCodes: ['3.1', '3.2', '3.3', '3.4', '3.5', '3.6', '3.7', '3.8', '3.9'],
      subjectResultCodes: ['2.2.1', '2.2.2', '2.2.3'],
      contentElementCodes: ['2.2.1', '2.2.2', '2.2.3', '2.2.4', '2.2.5', '2.2.6', '2.2.7', '2.2.8', '2.2.9', '2.2.10', '2.2.11', '2.2.12'],
      packageStatus: 'REGISTERED_DRAFT_IN_REVIEW',
      package: 'SLOVO_GPT3_RU11_punctuation_module_v0.1.0.zip',
      evidenceNote: 'Отдельный от синтаксиса пакет; структурные предпосылки и пунктуационный выбор диагностируются раздельно.'
    },
    {
      key: 'functionalStylistics',
      title: 'Функциональная стилистика и культура речи',
      hours: 21,
      thematicPlanCodes: ['4.1', '4.2', '4.3', '4.4', '4.5', '4.6', '4.7', '4.8', '4.9'],
      subjectResultCodes: ['3.1', '3.2', '3.3', '3.4'],
      contentElementCodes: ['3.1', '3.2', '3.3', '3.4', '3.5', '3.6', '3.7'],
      packageStatus: 'REGISTERED_DRAFT_IN_REVIEW',
      package: 'SLOVO_GPT3_RU11_functional_stylistics_module_v0.1.0.zip',
      evidenceNote: 'Предметные результаты 3.1–3.4 и элементы 3.1–3.7 раздельны; минимум 150 слов не переносится на каждую короткую диагностику.'
    },
    {
      key: 'revision',
      title: 'Повторение и интеграция навыков 10 класса',
      hours: 6,
      thematicPlanCodes: ['REVISION'],
      subjectResultCodes: [],
      contentElementCodes: [],
      packageStatus: 'REGISTERED_DRAFT_IN_REVIEW',
      package: 'SLOVO_GPT3_RU11_revision_module_v0.1.0.zip',
      evidenceNote: 'Черновой пакет зарегистрирован: входной профиль предпосылок и интеграционное повторение на новом материале; требуется экспертная проверка и апробация.'
    },
    {
      key: 'finalControl',
      title: 'Итоговый контроль годовых результатов',
      hours: 5,
      thematicPlanCodes: ['FINAL_CONTROL'],
      subjectResultCodes: ['1.1', '1.2', '2.1.1', '2.1.2', '2.1.3', '2.1.4', '2.2.1', '2.2.2', '2.2.3', '3.1', '3.2', '3.3', '3.4'],
      contentElementCodes: ['1.1', '1.2', '2.1.1', '2.1.2', '2.1.3', '2.1.4', '2.1.5', '2.1.6', '2.1.7', '2.1.8', '2.1.9', '2.1.10', '2.2.1', '2.2.2', '2.2.3', '2.2.4', '2.2.5', '2.2.6', '2.2.7', '2.2.8', '2.2.9', '2.2.10', '2.2.11', '2.2.12', '3.1', '3.2', '3.3', '3.4', '3.5', '3.6', '3.7'],
      packageStatus: 'REGISTERED_DRAFT_IN_REVIEW',
      package: 'SLOVO_GPT3_RU11_final_control_module_v0.1.1.zip',
      evidenceNote: 'Пятичасовая спецификация и полные тексты параллельных форм A/B с ориентирами ответа созданы; структурная проверка пройдена. Требуются независимая экспертиза, эмпирическая модерация сложности/тайминга, локальное решение об оценивании и апробация.'
    }
  ],
  interpretation: {
    plannedHoursCheck: 'The six annual areas must sum to 68 hours.',
    statusBoundary: 'A registered draft module is not approved, integrated, or evidence of a learner having mastered the relevant outcome.',
    remainingHours: 0,
    unpackagedAreas: [],
    courseMastery: 'PENDING_HUMAN_REVIEW_AND_CLASSROOM_PILOT'
  }
});

export function buildGrade11RussianLanguageAnnualCoverage(audit = grade11RussianLanguageAnnualCoverage) {
  const areas = audit.annualAreas ?? [];
  const totalHours = areas.reduce((sum, area) => sum + (Number.isFinite(area.hours) ? area.hours : 0), 0);
  const packagedHours = areas.filter((area) => area.packageStatus === 'REGISTERED_DRAFT_IN_REVIEW').reduce((sum, area) => sum + area.hours, 0);
  const unPackaged = areas.filter((area) => area.packageStatus === 'REQUIRED_NOT_PACKAGED');
  return {
    grade: audit.manifest.grade,
    subject: audit.manifest.subject,
    level: audit.manifest.level,
    annualHours: audit.manifest.annualHours,
    plannedHours: totalHours,
    packagedDraftHours: packagedHours,
    unpackagedHours: unPackaged.reduce((sum, area) => sum + area.hours, 0),
    hourBalanceValid: totalHours === audit.manifest.annualHours,
    areaCount: areas.length,
    registeredDraftAreas: areas.filter((area) => area.packageStatus === 'REGISTERED_DRAFT_IN_REVIEW').map((area) => area.key),
    missingPackages: unPackaged.map((area) => ({ key: area.key, hours: area.hours, note: area.evidenceNote })),
    codeLayersRemainSeparate: Boolean(audit.codeLayers?.subjectResults && audit.codeLayers?.contentElements),
    courseMastery: audit.interpretation.courseMastery,
    packageStatus: audit.manifest.status
  };
}

export function validateGrade11RussianLanguageAnnualCoverage(audit = grade11RussianLanguageAnnualCoverage) {
  const errors = [];
  const areaKeys = (audit.annualAreas ?? []).map((area) => area.key);
  const packageStatuses = new Set(['REGISTERED_DRAFT_IN_REVIEW', 'REQUIRED_NOT_PACKAGED']);
  const sumHours = (audit.annualAreas ?? []).reduce((sum, area) => sum + (Number.isFinite(area.hours) ? area.hours : 0), 0);
  if (audit.manifest?.grade !== 11 || audit.manifest?.subject !== 'russian_language' || audit.manifest?.level !== 'basic') errors.push('Audit must target grade 11 basic-level Russian language');
  if (audit.manifest?.annualHours !== 68 || sumHours !== 68) errors.push('Annual hours must sum to 68');
  if (areaKeys.length !== 6 || new Set(areaKeys).size !== 6) errors.push('Exactly six unique annual areas are required');
  if ((audit.annualAreas ?? []).some((area) => !packageStatuses.has(area.packageStatus))) errors.push('Unknown package status');
  if ((audit.annualAreas ?? []).some((area) => area.packageStatus === 'REGISTERED_DRAFT_IN_REVIEW' && !area.package)) errors.push('Registered draft area must name an existing package');
  if ((audit.annualAreas ?? []).some((area) => area.packageStatus === 'REQUIRED_NOT_PACKAGED' && area.package !== null)) errors.push('Unpackaged area must not claim a package');
  if (!audit.interpretation?.courseMastery?.includes('PENDING_HUMAN_REVIEW')) errors.push('Course mastery must remain pending human review');
  if (audit.manifest?.status !== 'DRAFT / IN_REVIEW') errors.push('Annual audit must remain draft/in review');
  if (audit.annualAreas?.some((area) => area.packageStatus === 'REGISTERED_DRAFT_IN_REVIEW' && /APPROVED|INTEGRATED|VERIFIED/.test(area.packageStatus))) errors.push('Draft packages cannot be treated as approved or integrated');
  if (!audit.codeLayers?.subjectResults || !audit.codeLayers?.contentElements) errors.push('Result and content code layers must remain separate');
  return { valid: errors.length === 0, errors, areaCount: areaKeys.length, sumHours };
}
