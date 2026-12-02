/**
 * Safe batch intake for methodic-source packages.
 *
 * This module does not OCR books, rewrite source text, or approve fragments.
 * It validates a structured transcription package and delegates persistence to
 * the existing methodicSources service through explicit dependency injection.
 */

import { createHash } from 'node:crypto';

export const METHODIC_PACKAGE_SCHEMA_VERSION = 1;
export const METHODIC_IMPORT_LIMITS = Object.freeze({
  fragments: 300,
  contentPerFragment: 30_000,
  totalContent: 2_000_000,
  title: 500,
  metadata: 2_000,
});

const SOURCE_TYPES = new Set(['textbook', 'workbook', 'teacher_guide', 'collection', 'reference', 'other']);
const SUBJECTS = new Set(['russian', 'literature', 'both']);
const RIGHTS = new Set(['unknown', 'permitted', 'limited', 'prohibited']);
const FRAGMENT_TYPES = new Set(['rule', 'exercise', 'methodology', 'example', 'reference', 'assessment', 'text_excerpt']);
const ROLES = new Set(['explain', 'practice', 'example', 'assessment', 'methodology', 'reference']);
const PROTECTED_FIELDS = [
  'transcriptionStatus', 'reviewStatus', 'verifiedAt', 'approvedAt', 'reviewNote',
  'transcription_status', 'review_status', 'verified_at', 'approved_at',
  'review_note',
];

export class MethodicImportError extends Error {
  constructor(message, code = 'METHODIC_IMPORT_INVALID', details = undefined) {
    super(message);
    this.name = 'MethodicImportError';
    this.code = code;
    this.details = details;
  }
}

function assertObject(value, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new MethodicImportError(`${label}: ожидается объект`);
  }
}

function cleanString(value, label, max = METHODIC_IMPORT_LIMITS.metadata, required = false) {
  const result = String(value ?? '').trim();
  if (required && !result) throw new MethodicImportError(`Не заполнено обязательное поле: ${label}`);
  if (result.length > max) throw new MethodicImportError(`Слишком длинное поле: ${label}`, 'METHODIC_IMPORT_LIMIT', { max });
  return result;
}

function integerInRange(value, label, min, max, fallback) {
  if (value === undefined || value === null || value === '') return fallback;
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) {
    throw new MethodicImportError(`Поле «${label}» должно быть целым числом от ${min} до ${max}`);
  }
  return n;
}

function enumValue(value, allowed, label, fallback) {
  const selected = value ?? fallback;
  if (!allowed.has(selected)) {
    throw new MethodicImportError(`Недопустимое значение поля «${label}»`, 'METHODIC_IMPORT_ENUM', {
      allowed: [...allowed],
    });
  }
  return selected;
}

function sourceShape(source) {
  const gradeMin = integerInRange(source.gradeMin, 'Класс от', 1, 11, 1);
  const gradeMax = integerInRange(source.gradeMax, 'Класс до', 1, 11, 11);
  if (gradeMax < gradeMin) throw new MethodicImportError('Диапазон классов источника указан неверно');

  const rightsStatus = enumValue(source.rightsStatus, RIGHTS, 'Права использования', 'unknown');
  const rightsBasis = cleanString(source.rightsBasis, 'Основание использования', 6000);
  if (rightsStatus === 'permitted' && !rightsBasis) {
    throw new MethodicImportError('Для статуса «разрешено» обязательно укажите основание использования');
  }

  return {
    type: enumValue(source.type, SOURCE_TYPES, 'Тип источника', 'textbook'),
    subject: enumValue(source.subject, SUBJECTS, 'Предмет', 'russian'),
    title: cleanString(source.title, 'Название источника', 500, true),
    authors: cleanString(source.authors, 'Авторы', 1000),
    publisher: cleanString(source.publisher, 'Издательство', 300),
    publicationPlace: cleanString(source.publicationPlace, 'Место издания', 200),
    edition: cleanString(source.edition, 'Издание', 200),
    publicationYear: integerInRange(source.publicationYear, 'Год издания', 1400, 2200, null),
    isbn: cleanString(source.isbn, 'ISBN', 40),
    series: cleanString(source.series, 'Серия', 200),
    gradeMin,
    gradeMax,
    rightsStatus,
    rightsBasis,
    sourceLocation: cleanString(source.sourceLocation, 'Местонахождение оригинала', 1500),
    notes: cleanString(source.notes, 'Примечания к источнику', 6000),
  };
}

function fragmentShape(fragment, source, index) {
  assertObject(fragment, `Фрагмент №${index + 1}`);
  const protectedField = PROTECTED_FIELDS.find((field) => Object.hasOwn(fragment, field));
  if (protectedField) {
    throw new MethodicImportError(
      `Фрагмент №${index + 1}: нельзя импортировать поле проверки «${protectedField}». Проверка и утверждение выполняются отдельно преподавателем.`,
      'METHODIC_IMPORT_PROTECTED_FIELD',
    );
  }

  const gradeMin = integerInRange(fragment.gradeMin, `Класс от, фрагмент ${index + 1}`, 1, 11, source.gradeMin);
  const gradeMax = integerInRange(fragment.gradeMax, `Класс до, фрагмент ${index + 1}`, 1, 11, source.gradeMax);
  if (gradeMax < gradeMin || gradeMin < source.gradeMin || gradeMax > source.gradeMax) {
    throw new MethodicImportError(`Фрагмент №${index + 1}: диапазон классов должен входить в диапазон источника`);
  }

  if (source.subject === 'both' && !fragment.subject) {
    throw new MethodicImportError(`Фрагмент №${index + 1}: для источника по двум предметам нужно указать предмет фрагмента`);
  }
  const subject = enumValue(fragment.subject, new Set(['russian', 'literature']), 'Предмет фрагмента', source.subject === 'both' ? null : source.subject);
  if (source.subject !== 'both' && subject !== source.subject) {
    throw new MethodicImportError(`Фрагмент №${index + 1}: предмет не совпадает с предметом источника`);
  }

  // Keep all original characters and punctuation; normalize only Windows line endings.
  const content = String(fragment.content ?? '').replace(/\r\n?/g, '\n');
  if (!content.trim()) throw new MethodicImportError(`Фрагмент №${index + 1}: отсутствует точный текст`);
  if (content.length > METHODIC_IMPORT_LIMITS.contentPerFragment) {
    throw new MethodicImportError(`Фрагмент №${index + 1}: превышен лимит текста`, 'METHODIC_IMPORT_LIMIT', {
      max: METHODIC_IMPORT_LIMITS.contentPerFragment,
    });
  }

  const pageStart = integerInRange(fragment.pageStart, `Страница от, фрагмент ${index + 1}`, 1, 100_000, null);
  const pageEnd = integerInRange(fragment.pageEnd, `Страница до, фрагмент ${index + 1}`, 1, 100_000, pageStart);
  if (pageStart !== null && pageEnd !== null && pageEnd < pageStart) {
    throw new MethodicImportError(`Фрагмент №${index + 1}: конечная страница меньше начальной`);
  }

  const tags = fragment.tags === undefined ? [] : fragment.tags;
  if (!Array.isArray(tags) || tags.length > 30) throw new MethodicImportError(`Фрагмент №${index + 1}: метки должны быть массивом до 30 элементов`);

  return {
    kind: enumValue(fragment.kind, FRAGMENT_TYPES, `Тип фрагмента №${index + 1}`, 'exercise'),
    role: enumValue(fragment.role, ROLES, `Назначение фрагмента №${index + 1}`, 'practice'),
    title: cleanString(fragment.title, `Название фрагмента №${index + 1}`, 500),
    content,
    subject,
    gradeMin,
    gradeMax,
    section: cleanString(fragment.section, `Раздел №${index + 1}`, 250),
    topic: cleanString(fragment.topic, `Тема №${index + 1}`, 350),
    skillId: cleanString(fragment.skillId, `ID навыка №${index + 1}`, 200),
    skillName: cleanString(fragment.skillName, `Название навыка №${index + 1}`, 250),
    paragraphRef: cleanString(fragment.paragraphRef, `Параграф №${index + 1}`, 120),
    exerciseRef: cleanString(fragment.exerciseRef, `Номер упражнения №${index + 1}`, 120),
    pageStart,
    pageEnd,
    tags: tags.map((tag, tagIndex) => cleanString(tag, `Метка ${tagIndex + 1} фрагмента ${index + 1}`, 80, true)),
    teacherNotes: cleanString(fragment.teacherNotes, `Заметки преподавателя №${index + 1}`, 6000),
    answerNotes: cleanString(fragment.answerNotes, `Ответы и критерии №${index + 1}`, 6000),
  };
}

/**
 * Validate and normalize a JSON package exported from a transcription workflow.
 * It never creates, verifies, or approves source fragments.
 */
export function validateMethodicSourcePackage(payload) {
  assertObject(payload, 'Пакет импорта');
  if (payload.schemaVersion !== METHODIC_PACKAGE_SCHEMA_VERSION) {
    throw new MethodicImportError(`Неподдерживаемая версия пакета. Ожидается ${METHODIC_PACKAGE_SCHEMA_VERSION}`, 'METHODIC_IMPORT_VERSION');
  }
  assertObject(payload.source, 'Библиографическая запись');
  if (!Array.isArray(payload.fragments) || payload.fragments.length === 0) {
    throw new MethodicImportError('В пакете должен быть хотя бы один фрагмент');
  }
  if (payload.fragments.length > METHODIC_IMPORT_LIMITS.fragments) {
    throw new MethodicImportError(`В одном пакете допускается не более ${METHODIC_IMPORT_LIMITS.fragments} фрагментов`, 'METHODIC_IMPORT_LIMIT');
  }

  const source = sourceShape(payload.source);
  const fragments = payload.fragments.map((fragment, index) => fragmentShape(fragment, source, index));
  const totalContent = fragments.reduce((sum, fragment) => sum + fragment.content.length, 0);
  if (totalContent > METHODIC_IMPORT_LIMITS.totalContent) {
    throw new MethodicImportError('Общий объём текста пакета превышает 2 МБ', 'METHODIC_IMPORT_LIMIT');
  }

  return { schemaVersion: METHODIC_PACKAGE_SCHEMA_VERSION, source, fragments };
}

function stable(value) {
  return String(value ?? '').trim().toLocaleLowerCase('ru-RU').replace(/\s+/g, ' ');
}

function digest(value) {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

/** Stable identity for detecting the same bibliographic edition. */
export function methodicSourceFingerprint(source) {
  const normalized = [source.type, source.subject, source.title, source.authors, source.publisher, source.edition, source.publicationYear, source.isbn]
    .map(stable);
  return digest(JSON.stringify(normalized));
}

/** Stable identity for avoiding duplicate fragment inserts within the same source. */
export function methodicFragmentFingerprint(fragment) {
  return digest(JSON.stringify([
    fragment.kind, fragment.subject, fragment.gradeMin, fragment.gradeMax,
    fragment.content.replace(/\r\n?/g, '\n'), fragment.paragraphRef,
    fragment.exerciseRef, fragment.pageStart, fragment.pageEnd,
  ]));
}

/**
 * Build a read-only import preview. Existing records are passed by the caller;
 * this function performs no database writes.
 */
export function previewMethodicSourcePackage(payload, { existingSource = null, existingFragments = [] } = {}) {
  const normalized = validateMethodicSourcePackage(payload);
  const seen = new Set();
  const duplicatesInPackage = [];
  const duplicatesInLibrary = [];
  if (existingSource && methodicSourceFingerprint(existingSource) !== methodicSourceFingerprint(normalized.source)) {
    throw new MethodicImportError('Выбранный источник не совпадает с библиографией пакета', 'METHODIC_IMPORT_SOURCE_MISMATCH');
  }
  const existingSet = new Set(existingFragments.map(methodicFragmentFingerprint));
  const fingerprints = normalized.fragments.map((fragment, index) => {
    const fingerprint = methodicFragmentFingerprint(fragment);
    if (seen.has(fingerprint)) duplicatesInPackage.push(index);
    seen.add(fingerprint);
    if (existingSet.has(fingerprint)) duplicatesInLibrary.push(index);
    return fingerprint;
  });

  return {
    source: normalized.source,
    sourceFingerprint: methodicSourceFingerprint(normalized.source),
    matchingSource: existingSource ? { id: existingSource.id, title: existingSource.title } : null,
    totalFragments: normalized.fragments.length,
    uniqueFragments: new Set(fingerprints).size,
    duplicatesInPackage,
    duplicatesInLibrary,
    fragments: normalized.fragments.map((fragment, index) => ({
      index,
      title: fragment.title,
      kind: fragment.kind,
      role: fragment.role,
      subject: fragment.subject,
      gradeMin: fragment.gradeMin,
      gradeMax: fragment.gradeMax,
      pageStart: fragment.pageStart,
      pageEnd: fragment.pageEnd,
      hasVerbatimText: Boolean(fragment.content.trim()),
      fingerprint: fingerprints[index],
    })),
    note: 'Все импортируемые фрагменты останутся unverified/pending. Импорт не подтверждает точность транскрипции и право использования.',
  };
}

function requireDependency(dependencies, name) {
  if (typeof dependencies?.[name] !== 'function') {
    throw new TypeError(`Для импорта требуется функция dependencies.${name}()`);
  }
  return dependencies[name];
}

/**
 * Import a validated package inside a caller-provided transaction.
 *
 * Required dependency functions: createSource, getSource, findSourceByFingerprint,
 * listFragments, createFragment, transaction. They can be wired directly to
 * methodicSources.js in a later server/API integration step.
 */
export function importMethodicSourcePackage(payload, dependencies, options = {}) {
  const normalized = validateMethodicSourcePackage(payload);
  const createSource = requireDependency(dependencies, 'createSource');
  const getSource = requireDependency(dependencies, 'getSource');
  const findSourceByFingerprint = requireDependency(dependencies, 'findSourceByFingerprint');
  const listFragments = requireDependency(dependencies, 'listFragments');
  const createFragment = requireDependency(dependencies, 'createFragment');
  const transaction = requireDependency(dependencies, 'transaction');

  const duplicateMode = options.onDuplicate ?? 'skip';
  if (!['skip', 'error', 'allow'].includes(duplicateMode)) {
    throw new MethodicImportError('onDuplicate должен быть skip, error или allow');
  }

  return transaction(() => {
    let source;
    let sourceCreated = false;
    if (options.sourceId) {
      source = getSource(options.sourceId);
      if (methodicSourceFingerprint(source) !== methodicSourceFingerprint(normalized.source)) {
        throw new MethodicImportError('Выбранный источник не совпадает с библиографией пакета', 'METHODIC_IMPORT_SOURCE_MISMATCH');
      }
    } else {
      const existing = findSourceByFingerprint(methodicSourceFingerprint(normalized.source));
      if (existing) {
        throw new MethodicImportError(
          'Такая библиографическая запись уже существует. Передайте её sourceId, чтобы явно добавить фрагменты в существующий источник.',
          'METHODIC_IMPORT_SOURCE_EXISTS',
          { sourceId: existing.id },
        );
      }
      source = createSource(normalized.source);
      sourceCreated = true;
    }

    const existingFragments = listFragments(source.id) ?? [];
    const existingFingerprints = new Set(existingFragments.map(methodicFragmentFingerprint));
    const packageFingerprints = new Set();
    const imported = [];
    const skipped = [];

    normalized.fragments.forEach((fragment, index) => {
      const fingerprint = methodicFragmentFingerprint(fragment);
      const duplicateInPackage = packageFingerprints.has(fingerprint);
      const duplicateInLibrary = existingFingerprints.has(fingerprint);
      packageFingerprints.add(fingerprint);
      if (duplicateInPackage || duplicateInLibrary) {
        if (duplicateMode === 'error') {
          throw new MethodicImportError(`Фрагмент №${index + 1} уже присутствует в пакете или библиотеке`, 'METHODIC_IMPORT_DUPLICATE', { index });
        }
        if (duplicateMode === 'skip') {
          skipped.push({ index, reason: duplicateInPackage ? 'duplicate_in_package' : 'duplicate_in_library' });
          return;
        }
      }
      // createFragment deliberately receives no verification or approval fields.
      const created = createFragment(source.id, fragment);
      imported.push(created);
      existingFingerprints.add(fingerprint);
    });

    return {
      source: { id: source.id, title: source.title, created: sourceCreated },
      imported,
      skipped,
      importedCount: imported.length,
      skippedCount: skipped.length,
      reviewState: 'pending',
      transcriptionState: 'unverified',
    };
  });
}

