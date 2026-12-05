import { existsSync, readFileSync } from 'node:fs';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import { badRequest, notFound } from './util.js';

const PROJECT_ROOT = resolve(process.cwd());
const CURRICULUM_DIR = resolve(
  process.env.SLOVO_CURRICULUM_DIR || resolve(PROJECT_ROOT, 'content', 'curriculum'),
);
const PROGRAMME_REGISTRY_FILE = resolve(CURRICULUM_DIR, 'programmes.json');
const PROGRAMME_ID = 'ru-rf';
const GRADE_RANGE = [1, 11];

function insideProject(file) {
  const rel = relative(PROJECT_ROOT, file);
  return Boolean(rel) && rel !== '..' && !rel.startsWith('..' + sep) && !isAbsolute(rel);
}

function readProgrammeRegistry() {
  let registry;
  try {
    registry = JSON.parse(readFileSync(PROGRAMME_REGISTRY_FILE, 'utf8'));
  } catch (error) {
    throw new Error('Не удалось прочитать реестр учебных программ: ' + error.message);
  }
  const programme = registry?.programme;
  if (registry?.schemaVersion !== 1 || !programme || programme.id !== PROGRAMME_ID) {
    throw new Error('Реестр SLOVO должен содержать единственную программу ru-rf.');
  }
  if (!Array.isArray(programme.gradeRange) || programme.gradeRange[0] !== 1 || programme.gradeRange[1] !== 11) {
    throw new Error('Для программы ru-rf допустим диапазон 1–11 классов.');
  }
  if (programme.cityProfile?.id !== 'moscow') {
    throw new Error('Профиль целевого региона должен быть указан как Москва.');
  }
  if (!Array.isArray(programme.federalWorkingProgrammes) || programme.federalWorkingProgrammes.length !== 3) {
    throw new Error('Необходимо указать три федеральные рабочие программы: НОО, ООО и СОО.');
  }
  for (const source of programme.federalWorkingProgrammes) {
    if (!/^https:\/\//i.test(source.url || '')) {
      throw new Error('Ссылка на федеральную рабочую программу должна использовать HTTPS.');
    }
  }
  return programme;
}

const PROGRAMME = readProgrammeRegistry();

function normalizeGrade(value) {
  const grade = Number(value);
  if (!Number.isInteger(grade) || grade < GRADE_RANGE[0] || grade > GRADE_RANGE[1]) {
    throw badRequest('Класс должен быть целым числом от 1 до 11.');
  }
  return grade;
}

export function validateCurriculumFrame(frame, expectedGrade) {
  const errors = [];
  if (!frame || typeof frame !== 'object' || Array.isArray(frame)) {
    throw new Error('Файл учебного плана должен содержать JSON-объект.');
  }
  if (Number(frame.grade) !== expectedGrade) {
    errors.push('Номер класса в файле не совпадает с именем файла.');
  }
  if (typeof frame.title !== 'string' || !frame.title.trim()) {
    errors.push('Не указано название учебного плана.');
  }
  if (!frame.normative || typeof frame.normative.title !== 'string' || !frame.normative.title.trim()) {
    errors.push('Не указана нормативная основа учебного плана.');
  }
  if (!Array.isArray(frame.topics) || frame.topics.length === 0) {
    errors.push('В учебном плане отсутствует непустой список тем.');
  } else {
    const seen = new Set();
    for (const topic of frame.topics) {
      if (!topic || typeof topic !== 'object' || Array.isArray(topic)) {
        errors.push('Каждая тема должна быть объектом.');
        continue;
      }
      if (!Number.isInteger(Number(topic.n)) || Number(topic.n) < 1) {
        errors.push('У каждой темы должен быть положительный номер.');
      } else if (seen.has(Number(topic.n))) {
        errors.push('Номера тем не должны повторяться.');
      } else {
        seen.add(Number(topic.n));
      }
      if (typeof topic.title !== 'string' || !topic.title.trim()) {
        errors.push('У каждой темы должно быть название.');
      }
      const hasKnowledge =
        (typeof topic.know === 'string' && topic.know.trim()) ||
        (Array.isArray(topic.knowList) && topic.knowList.length > 0);
      const hasAbilities =
        (typeof topic.can === 'string' && topic.can.trim()) ||
        (Array.isArray(topic.canList) && topic.canList.length > 0);
      if (!hasKnowledge) errors.push('У темы «' + (topic.title || topic.n) + '» не заполнено описание содержания.');
      if (!hasAbilities) errors.push('У темы «' + (topic.title || topic.n) + '» не заполнено описание умений.');
    }
  }
  if (errors.length) {
    throw new Error('Некорректный учебный план ' + expectedGrade + ' класса: ' + errors.join(' '));
  }
  return frame;
}

function readGradeFrame(grade) {
  const file = resolve(CURRICULUM_DIR, 'grade-' + String(grade).padStart(2, '0') + '.json');
  let raw;
  try {
    raw = readFileSync(file, 'utf8');
  } catch (error) {
    if (error?.code === 'ENOENT') return null;
    throw error;
  }

  let frame;
  try {
    frame = JSON.parse(raw);
  } catch (error) {
    throw new Error('Не удалось прочитать JSON учебного плана ' + grade + ' класса: ' + error.message);
  }
  return validateCurriculumFrame(frame, grade);
}

function topicRepresentation(frame) {
  const hasLists = frame.topics.some((topic) =>
    Array.isArray(topic.knowList) || Array.isArray(topic.canList),
  );
  const hasText = frame.topics.some((topic) =>
    (typeof topic.know === 'string' && topic.know.trim()) ||
    (typeof topic.can === 'string' && topic.can.trim()),
  );
  if (hasLists && hasText) return 'mixed';
  if (hasLists) return 'list_fields';
  return 'text_fields';
}

function sourceMappingInfo(frame) {
  const refs = Array.isArray(frame.sourceMappingFiles) ? frame.sourceMappingFiles : [];
  const missing = [];
  for (const ref of refs) {
    if (typeof ref !== 'string' || !ref.trim()) {
      missing.push(String(ref));
      continue;
    }
    const target = resolve(PROJECT_ROOT, ref);
    const rel = relative(PROJECT_ROOT, target);
    const outsideRoot = !rel || rel === '..' || rel.startsWith('..' + sep) || isAbsolute(rel);
    if (outsideRoot || !existsSync(target)) missing.push(ref);
  }
  return {
    declaredCount: refs.length,
    availableCount: refs.length - missing.length,
    missing,
  };
}

function qualityWarnings(frame) {
  const warnings = [];
  const mappings = sourceMappingInfo(frame);
  if (!frame.normative?.url) {
    warnings.push({
      code: 'NORMATIVE_URL_MISSING',
      message: 'Не указана прямая ссылка на федеральную рабочую программу.',
    });
  }
  if (mappings.declaredCount === 0) {
    warnings.push({
      code: 'SOURCE_MAPS_MISSING',
      message: 'Для класса не перечислены отдельные карты соответствия источникам.',
    });
  }
  if (mappings.missing.length > 0) {
    warnings.push({
      code: 'SOURCE_MAP_FILE_NOT_FOUND',
      missing: mappings.missing,
      message: 'Часть перечисленных карт соответствия не найдена в репозитории.',
    });
  }
  for (const topic of frame.topics) {
    if (topic.editorialReview?.status === 'needs_review') {
      warnings.push({
        code: 'TOPIC_EDITORIAL_REVIEW',
        topicNumber: topic.n,
        topicTitle: topic.title,
        message: 'В теме есть записи, которые требуют предметной классификации.',
      });
    }
  }
  return warnings;
}

function gradeSummary(frame) {
  const mappings = sourceMappingInfo(frame);
  return {
    grade: Number(frame.grade),
    title: frame.title,
    topicsCount: frame.topics.length,
    unitsCount: Array.isArray(frame.units) ? frame.units.length : 0,
    normativeTitle: frame.normative.title,
    normativeUrl: frame.normative.url || null,
    topicRepresentation: topicRepresentation(frame),
    sourceMappingsCount: mappings.declaredCount,
    sourceMappingsAvailableCount: mappings.availableCount,
    qualityWarnings: qualityWarnings(frame),
  };
}

function availableGrades() {
  return Array.from({ length: 11 }, (_, index) => index + 1).flatMap((grade) => {
    const frame = readGradeFrame(grade);
    return frame ? [gradeSummary(frame)] : [];
  });
}

function resolveProgrammeId(value) {
  const id = String(value ?? PROGRAMME_ID).trim();
  if (id !== PROGRAMME_ID) {
    throw badRequest('SLOVO работает по российской федеральной программе. Допустимый идентификатор: ru-rf.');
  }
  return id;
}

export function getCurriculumIndex({ programme: requestedProgramme } = {}) {
  resolveProgrammeId(requestedProgramme);
  const grades = availableGrades();
  const available = new Set(grades.map((item) => item.grade));
  return {
    programmes: [{
      ...PROGRAMME,
      availableGrades: grades,
      missingGrades: Array.from({ length: 11 }, (_, index) => index + 1).filter((grade) => !available.has(grade)),
    }],
  };
}

export function getCurriculumGrade(gradeValue, { programme: requestedProgramme = PROGRAMME_ID } = {}) {
  resolveProgrammeId(requestedProgramme);
  const grade = normalizeGrade(gradeValue);
  const frame = readGradeFrame(grade);
  if (!frame) throw notFound('Учебный план для ' + grade + ' класса не найден.');
  return {
    programme: {
      id: PROGRAMME.id,
      title: PROGRAMME.title,
      cityProfile: PROGRAMME.cityProfile,
    },
    metadata: {
      grade,
      region: PROGRAMME.cityProfile.id,
      contentStatus: 'present_review_required',
      normativeReferenceStatus: frame.normative.url ? 'url_present_not_independently_verified' : 'url_missing',
      topicRepresentation: topicRepresentation(frame),
      topicsCount: frame.topics.length,
      unitsCount: Array.isArray(frame.units) ? frame.units.length : 0,
      sourceMappings: sourceMappingInfo(frame),
      qualityWarnings: qualityWarnings(frame),
    },
    curriculum: frame,
  };
}
