import { grade11LiteratureNormativeAudit, validateGrade11LiteratureNormativeAudit } from './grade11LiteratureNormativeAudit.js';
import { grade11ForeignLiteratureModule, validateGrade11ForeignLiteratureModule } from './grade11ForeignLiteratureModule.js';
import { grade11HistoricalMemoryModule, validateGrade11HistoricalMemoryModule } from './grade11HistoricalMemoryModule.js';
import { grade11FadeyevYoungGuardModule, validateGrade11FadeyevYoungGuardModule } from './grade11FadeyevYoungGuardModule.js';
import { grade11BogomolovMomentOfTruthModule, validateGrade11BogomolovMomentOfTruthModule } from './grade11BogomolovMomentOfTruthModule.js';

/**
 * Coverage index for SLOVO grade 11 literature (v0.1.3).
 * It deliberately distinguishes reusable reading skills from author/work-specific
 * methodic packages. A generic skill module never marks a content element complete.
 */
export const grade11SkillModuleRegistry = {
  prose: {
    id: 'PROPOSED.LIT11.PROSE.NARRATIVE_ANALYSIS',
    title: 'Универсальный анализ прозаического произведения',
    version: 'v0.3.3',
    status: 'AVAILABLE_GENERIC_SKILL',
    sourcePackage: 'SLOVO_GPT3_RU11_prose_module_v0.3.3.zip'
  },
  poetry: {
    id: 'PROPOSED.LIT11.POETRY.INTERPRETATION',
    title: 'Универсальная интерпретация поэтического текста',
    version: 'v0.3.1',
    status: 'AVAILABLE_GENERIC_SKILL',
    sourcePackage: 'SLOVO_GPT3_RU11_poetry_module_v0.3.1.zip'
  },
  drama: {
    id: 'PROPOSED.LIT11.DRAMA.INTERPRETATION',
    title: 'Универсальный анализ драматургического произведения',
    version: 'v0.1.1',
    status: 'AVAILABLE_GENERIC_SKILL',
    sourcePackage: 'SLOVO_GPT3_RU11_drama_module_v0.1.1.zip'
  },
  peoplesLiterature: {
    id: 'PROPOSED.LIT11.PEOPLES_LITERATURE.READING',
    title: 'Чтение литературы народов России в художественном и культурном контексте',
    version: 'v0.1.0',
    status: 'AVAILABLE_GENERIC_SKILL',
    sourcePackage: 'SLOVO_GPT3_RU11_peoples_literature_module_v0.1.0.zip'
  },
  foreignLiterature: {
    id: grade11ForeignLiteratureModule.id,
    title: grade11ForeignLiteratureModule.title,
    version: 'v0.1.0',
    status: 'AVAILABLE_GENERIC_SKILL',
    sourcePackage: 'SLOVO_GPT3_RU11_foreign_literature_module_v0.1.0.zip'
  },
  historicalMemory: {
    id: grade11HistoricalMemoryModule.id,
    title: grade11HistoricalMemoryModule.title,
    version: 'v0.1.0',
    status: 'AVAILABLE_GENERIC_SKILL',
    sourcePackage: 'SLOVO_GPT3_RU11_historical_memory_module_v0.1.0.zip'
  },
  fadeyevYoungGuard: {
    id: grade11FadeyevYoungGuardModule.id,
    title: grade11FadeyevYoungGuardModule.title,
    version: 'v0.1.0',
    status: 'REGISTERED_DRAFT_IN_REVIEW',
    sourcePackage: 'SLOVO_GPT3_RU11_fadeyev_young_guard_module_v0.1.0.zip'
  },
  bogomolovMomentOfTruth: {
    id: grade11BogomolovMomentOfTruthModule.id,
    title: grade11BogomolovMomentOfTruthModule.title,
    version: 'v0.1.0',
    status: 'REGISTERED_DRAFT_IN_REVIEW',
    sourcePackage: 'SLOVO_GPT3_RU11_bogomolov_moment_of_truth_module_v0.1.0.zip'
  }
};

const SKILL_TOKEN_MAP = [
  { match: /^generic prose/i, key: 'prose' },
  { match: /^generic poetry/i, key: 'poetry' },
  { match: /^generic drama/i, key: 'drama' },
  { match: /historical memory/i, key: 'historicalMemory' },
  { match: /peoples-literature/i, key: 'peoplesLiterature' },
  { match: /foreign literature/i, key: 'foreignLiterature' }
];

function parseSkillFamilies(raw = '') {
  return SKILL_TOKEN_MAP
    .filter(({ match }) => match.test(raw))
    .map(({ key }) => key);
}

function toCoverageRow(item) {
  const families = parseSkillFamilies(item.skillModule ?? '');
  const availableFamilies = families.filter((key) => grade11SkillModuleRegistry[key]?.status === 'AVAILABLE_GENERIC_SKILL');
  const missingFamilies = families.filter((key) => grade11SkillModuleRegistry[key]?.status !== 'AVAILABLE_GENERIC_SKILL');

  const specificModuleRegistry = {
    '2.14': grade11SkillModuleRegistry.fadeyevYoungGuard,
    '2.15': grade11SkillModuleRegistry.bogomolovMomentOfTruth
  };
  const registeredModule = specificModuleRegistry[item.code];
  const specificModule = registeredModule
    ? {
        status: 'REGISTERED_DRAFT_IN_REVIEW',
        id: registeredModule.id,
        version: registeredModule.version,
        sourcePackage: registeredModule.sourcePackage,
        note: 'Предметный модуль зарегистрирован как черновик; он не считается завершённым до предметной экспертизы и сверки ID с GPT-1.'
      }
    : {
        status: 'REQUIRED_NOT_YET_REGISTERED',
        note: 'Универсальный модуль навыка не заменяет предметный пакет по выбранному автору/произведению.'
      };

  return {
    contentCode: item.code,
    thematicPlanCode: item.planCode,
    title: item.title,
    hours: item.hours,
    selectionRequirement: item.choice,
    examples: item.examples ?? [],
    skillFamilies: families,
    availableGenericSkillModules: availableFamilies.map((key) => grade11SkillModuleRegistry[key].id),
    missingSkillFamilies: missingFamilies,
    contentSpecificModule: specificModule,
    sourceConflict: item.code === '2.13'
      ? 'CONFLICT_ACROSS_OFFICIAL_FRP_SECTIONS: содержание обучения (стр. 8) — минимум два писателя; тематический план (стр. 79) — три; кодификатор (стр. 125) — два.'
      : null
  };
}

export function buildGrade11LiteratureCoverageReport(audit = grade11LiteratureNormativeAudit) {
  const auditValidation = validateGrade11LiteratureNormativeAudit(audit);
  const foreignValidation = validateGrade11ForeignLiteratureModule();
  const historicalMemoryValidation = validateGrade11HistoricalMemoryModule();
  const fadeyevValidation = validateGrade11FadeyevYoungGuardModule();
  const bogomolovValidation = validateGrade11BogomolovMomentOfTruthModule();
  const rows = (audit.contentElements ?? []).map(toCoverageRow);
  const completeContentSpecificModules = rows.filter((row) => row.contentSpecificModule.status === 'COMPLETE').length;
  const registeredDraftContentSpecificModules = rows.filter((row) => row.contentSpecificModule.status === 'REGISTERED_DRAFT_IN_REVIEW').length;
  const unregisteredContentSpecificModules = rows.filter((row) => row.contentSpecificModule.status === 'REQUIRED_NOT_YET_REGISTERED').length;
  const genericSupported = rows.filter((row) => row.availableGenericSkillModules.length > 0).length;
  const withMissingSkillFamily = rows.filter((row) => row.missingSkillFamilies.length > 0).length;

  return {
    grade: 11,
    subject: 'Литература',
    level: 'basic',
    generatedFrom: {
      normativeAudit: audit.source,
      foreignModuleId: grade11ForeignLiteratureModule.id,
      historicalMemoryModuleId: grade11HistoricalMemoryModule.id,
      fadeyevYoungGuardModuleId: grade11FadeyevYoungGuardModule.id,
      bogomolovMomentOfTruthModuleId: grade11BogomolovMomentOfTruthModule.id
    },
    validation: {
      normativeAuditValid: auditValidation.valid,
      foreignModuleValid: foreignValidation.valid,
      historicalMemoryModuleValid: historicalMemoryValidation.valid,
      fadeyevYoungGuardModuleValid: fadeyevValidation.valid,
      bogomolovMomentOfTruthModuleValid: bogomolovValidation.valid,
      valid: auditValidation.valid && foreignValidation.valid && historicalMemoryValidation.valid && fadeyevValidation.valid && bogomolovValidation.valid
    },
    totals: {
      contentElements: rows.length,
      plannedContentHours: auditValidation.checks.itemHours,
      crossSectionHours: auditValidation.checks.supplementaryHours,
      annualHours: audit.plannedHours.annualTotal,
      genericSkillSupportedElements: genericSupported,
      elementsWithMissingSkillFamily: withMissingSkillFamily,
      registeredDraftContentSpecificModules,
      completedContentSpecificModules: completeContentSpecificModules,
      unregisteredContentSpecificModules,
      requiredContentSpecificModules: rows.length - completeContentSpecificModules
    },
    independentRequirements: {
      expressiveReading: {
        status: 'SEPARATE_CUMULATIVE_TRACKER_REQUIRED',
        subjectResultCode: 8,
        minimumWorksOrFragments: 10
      },
      writtenComposition: {
        status: 'ASSESS_IN_RELEVANT_WRITING_TASKS',
        subjectResultCode: 12,
        minimumWords: 250,
        appliesToShortEntryDiagnostics: false
      }
    },
    unresolvedAuditFindings: audit.auditFindings ?? [],
    content: rows
  };
}

export function validateGrade11LiteratureCoverageReport(report = buildGrade11LiteratureCoverageReport()) {
  const errors = [];
  if (report?.grade !== 11) errors.push('grade must be 11');
  if (report?.content?.length !== report?.totals?.contentElements) errors.push('content row count mismatch');
  const codes = (report?.content ?? []).map((row) => row.contentCode);
  if (new Set(codes).size !== codes.length) errors.push('duplicate content codes');
  if (report?.totals?.completedContentSpecificModules !== 0) {
    errors.push('content-specific completion must not be inferred from draft or generic modules');
  }
  if (report?.totals?.registeredDraftContentSpecificModules !== 2) {
    errors.push('exactly two draft content-specific modules (2.14 and 2.15) must be registered');
  }
  if (report?.totals?.unregisteredContentSpecificModules !== report?.totals?.contentElements - 2) {
    errors.push('unregistered content-specific module count mismatch');
  }
  if (report?.totals?.annualHours !== 102) errors.push('annual hours must remain 102');
  const foreignRows = ['5.1', '5.2', '5.3'].map((code) => report.content.find((row) => row.contentCode === code));
  if (foreignRows.some((row) => !row?.availableGenericSkillModules.includes(grade11ForeignLiteratureModule.id))) {
    errors.push('foreign literature rows must link the foreign genre-routes module');
  }
  const fadeyevRow = report?.content?.find((row) => row.contentCode === '2.14');
  if (fadeyevRow?.contentSpecificModule?.status !== 'REGISTERED_DRAFT_IN_REVIEW' || fadeyevRow.contentSpecificModule.id !== grade11FadeyevYoungGuardModule.id) {
    errors.push('content element 2.14 must link the registered Fadeyev draft package');
  }
  const bogomolovRow = report?.content?.find((row) => row.contentCode === '2.15');
  if (bogomolovRow?.contentSpecificModule?.status !== 'REGISTERED_DRAFT_IN_REVIEW' || bogomolovRow.contentSpecificModule.id !== grade11BogomolovMomentOfTruthModule.id) {
    errors.push('content element 2.15 must link the registered Bogomolov draft package');
  }
  if (report?.validation?.bogomolovMomentOfTruthModuleValid !== true) errors.push('Bogomolov source module must pass validation');
  const warRow = report?.content?.find((row) => row.contentCode === '2.13');
  if (!warRow?.sourceConflict?.includes('тематический план') || !warRow?.sourceConflict?.includes('кодификатор')) {
    errors.push('official source conflict for 2.13 must be preserved');
  }
  return { valid: errors.length === 0, errors };
}

export const grade11LiteratureCoverageReport = buildGrade11LiteratureCoverageReport();
