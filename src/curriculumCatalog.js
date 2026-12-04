import { existsSync, readFileSync } from 'node:fs';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import { badRequest, notFound } from './util.js';

const PROJECT_ROOT = resolve(process.cwd());
const CURRICULUM_DIR = resolve(
  process.env.SLOVO_CURRICULUM_DIR || resolve(PROJECT_ROOT, 'content', 'curriculum'),
);
const PROGRAMME_REGISTRY_FILE = resolve(CURRICULUM_DIR, 'programmes.json');

function readProgrammeRegistry() {
  let registry;
  try {
    registry = JSON.parse(readFileSync(PROGRAMME_REGISTRY_FILE, 'utf8'));
  } catch (error) {
    throw new Error('Не удалось прочитать реестр учебных программ: ' + error.message);
  }
  if (registry?.schemaVersion !== 1 || !Array.isArray(registry.programmes)) {
    throw new Error('Реестр учебных программ имеет неподдерживаемую структуру.');
  }

  const ids = new Set();
  for (const programme of registry.programmes) {
    if (!programme || typeof programme.id !== 'string' || !programme.id.trim()) {
      throw new Error('У каждой программы должен быть стабильный идентификатор.');
    }
    if (ids.has(programme.id)) throw new Error('Идентификаторы программ не должны повторяться.');
    ids.add(programme.id);
    if (programme.type === 'group') {
      if (!Array.isArray(programme.tracks) || programme.tracks.length === 0) {
        throw new Error('Группа программ должна содержать отдельные подпрограммы.');
      }
      for (const track of programme.tracks) {
        if (!track || typeof track.id !== 'string' || !track.id.trim() || ids.has(track.id)) {
          throw new Error('Идентификаторы подпрограмм должны быть уникальными.');
        }
        ids.add(track.id);
        validateGradeRange(track.gradeRange, track.id);
        if (track.primarySource?.url && !/^https:\\/\\//i.test(track.primarySource.url)) {
          throw new Error('Ссылка на первичный документ должна использовать HTTPS.');
        }
      }
    } else if (programme.type === 'single') {
      validateGradeRange(programme.gradeRange, programme.id);
    } else {
      throw new Error('Неизвестный тип учебной программы: ' + programme.id);
    }
  }
  return registry;
}

function validateGradeRange(range, id) {
  if (!Array.isArray(range) || range.length !== 2 ||
      !Number.isInteger(range[0]) || !Number.isInteger(range[1]) ||
      range[0] < 1 || range[1] > 12 || range[1] < range[0]) {
    throw new Error('Некорректный диапазон классов у программы ' + id + '.');
  }
}

const PROGRAMME_REGISTRY = readProgrammeRegistry();
const PROGRAMMES = PROGRAMME_REGISTRY.programmes;
const ALL_GRADE_MAX = 12;

function gradeList(range) {
  return Array.from({ length: range[1] - range[0] + 1 }, (_, index) => range[0] + index);
}

function programmeById(value) {
  const id = String(value ?? 'ru-rf').trim();
  const programme = PROGRAMMES.find((item) => item.id === id);
  if (programme) return programme;

  for (const group of PROGRAMMES.filter((item) => item.type === 'group')) {
    const track = group.tracks.find((item) => item.id === id);
    if (track) return { ...track, type: 'track', parentProgrammeId: group.id, parentProgrammeTitle: group.title };
  }

  const known = PROGRAMMES.flatMap((item) => [
    item.id,
    ...(item.tracks ?? []).map((track) => track.id),
  ]).join(', ');
  throw badRequest('Неизвестная учебная программа. Допустимые значения: ' + known + '.');
}

function normalizeGrade(value, range = [1, 11]) {
  const grade = Number(value);
  if (!Number.isInteger(grade) || grade < range[0] || grade > range[1]) {
    throw badRequest('Для выбранной программы допустимы классы ' + range[0] + '–' + range[1] + '.');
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
  const sourceMappings = sourceMappingInfo(frame);
  if (!frame.normative?.url) {
    warnings.push({
      code: 'NORMATIVE_URL_MISSING',
      message: 'В файле указано название нормативного документа, но нет прямой ссылки на него.',
    });
  }
  if (sourceMappings.declaredCount === 0) {
    warnings.push({
      code: 'SOURCE_MAPS_MISSING',
      message: 'Для класса не перечислены отдельные карты соответствия источникам.',
    });
  }
  if (sourceMappings.missing.length > 0) {
    warnings.push({
      code: 'SOURCE_MAP_FILE_NOT_FOUND',
      missing: sourceMappings.missing,
      message: 'Часть перечисленных карт соответствия не найдена в репозитории.',
    });
  }
  for (const topic of frame.topics) {
    if (topic.editorialReview?.status === 'needs_review') {
      warnings.push({
        code: 'TOPIC_EDITORIAL_REVIEW',
        topicNumber: topic.n,
        topicTitle: topic.title,
        message: 'В теме есть перенесённые из поля умений записи, которые требуют предметной классификации.',
      });
    }
  }
  return warnings;
}

function gradeSummary(frame) {
  const sourceMappings = sourceMappingInfo(frame);
  const warnings = qualityWarnings(frame);
  return {
    grade: Number(frame.grade),
    title: frame.title,
    topicsCount: frame.topics.length,
    unitsCount: Array.isArray(frame.units) ? frame.units.length : 0,
    normativeTitle: frame.normative.title,
    normativeUrl: frame.normative.url || null,
    topicRepresentation: topicRepresentation(frame),
    sourceMappingsCount: sourceMappings.declaredCount,
    sourceMappingsAvailableCount: sourceMappings.availableCount,
    qualityWarnings: warnings,
  };
}

function availableGrades(programmeId = 'ru-rf') {
  if (programmeId !== 'ru-rf') return [];
  return Array.from({ length: 11 }, (_, index) => index + 1).flatMap((grade) => {
    const frame = readGradeFrame(grade);
    if (!frame) return [];
    if (!/ФРП/i.test(frame.normative?.title || '')) return [];
    return [gradeSummary(frame)];
  });
}

function programmeIndexEntry(programme) {
  if (programme.type === 'group') {
    return {
      ...programme,
      availableGrades: [],
      missingGrades: [],
      tracks: programme.tracks.map((track) => ({
        ...track,
        availableGrades: [],
        missingGrades: gradeList(track.gradeRange),
      })),
    };
  }

  if (programme.type === 'track') {
    return {
      ...programme,
      availableGrades: [],
      missingGrades: gradeList(programme.gradeRange),
    };
  }

  const grades = availableGrades(programme.id);
  const available = new Set(grades.map((item) => item.grade));
  return {
    ...programme,
    availableGrades: grades,
    missingGrades: gradeList(programme.gradeRange).filter((grade) => !available.has(grade)),
  };
}

export function getCurriculumIndex({ programme: requestedProgramme } = {}) {
  const selected = requestedProgramme ? [programmeById(requestedProgramme)] : PROGRAMMES;
  return { programmes: selected.map(programmeIndexEntry) };
}

export function getCurriculumGrade(gradeValue, { programme: requestedProgramme = 'ru-rf' } = {}) {
  const programme = programmeById(requestedProgramme);
  if (programme.type === 'group') {
    throw badRequest('Для Республики Молдова выберите конкретную подпрограмму: md-ru-native или md-ru-national.');
  }
  const range = programme.gradeRange ?? [1, 11];
  const grade = normalizeGrade(gradeValue, range);

  if (programme.id !== 'ru-rf') {
    throw notFound(
      'Подпрограмма найдена в реестре, но её учебные единицы ещё не импортированы. Статус: ' +
      (programme.approvalStatus || programme.availability || 'требуется проверка') + '.',
    );
  }

  const frame = readGradeFrame(grade);
  if (!frame) throw notFound('Учебный план для ' + grade + ' класса не найден.');

  if (!/ФРП/i.test(frame.normative.title)) {
    throw notFound('Для этого класса не подтверждена привязка к выбранной программе.');
  }

  return {
    programme: { id: programme.id, title: programme.title },
    metadata: {
      grade,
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
