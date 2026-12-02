'use strict';
const crypto = require('node:crypto');
const { LIMITS, SOURCE_TYPES, FRAGMENT_KINDS, COPYRIGHT_STATUSES, UNTRUSTED_PRIVILEGED_FIELDS } = require('./constants');

function sha256(value) { return crypto.createHash('sha256').update(String(value), 'utf8').digest('hex'); }
function normalizeWhitespace(str) { return String(str).trim().replace(/\s+/g, ' ').toLowerCase(); }

function computeBiblioHash(biblio) {
  return sha256(JSON.stringify({
    authors: biblio.authors.map(normalizeWhitespace).sort(),
    title: normalizeWhitespace(biblio.title),
    publisher: normalizeWhitespace(biblio.publisher),
    publicationYear: Number(biblio.publicationYear),
    edition: normalizeWhitespace(biblio.edition),
    subject: normalizeWhitespace(biblio.subject),
    gradeMin: Number(biblio.gradeMin),
    gradeMax: Number(biblio.gradeMax),
    isbn: biblio.isbn ? normalizeWhitespace(biblio.isbn) : ''
  }));
}
function computeSourceFingerprint(biblio) { return computeBiblioHash(biblio); }
function computeFragmentFingerprint(f) {
  return sha256(JSON.stringify({
    pageStart: f.pageStart ?? null, pageEnd: f.pageEnd ?? null,
    paragraph: f.paragraph ? normalizeWhitespace(f.paragraph) : '',
    exerciseNumber: f.exerciseNumber ? normalizeWhitespace(f.exerciseNumber) : '',
    textSha256: sha256(f.rawText)
  }));
}
function detectUntrustedFields(obj, pathPrefix, warnings) {
  if (!obj || typeof obj !== 'object') return;
  for (const key of Object.keys(obj)) {
    if (UNTRUSTED_PRIVILEGED_FIELDS.includes(key)) {
      warnings.push({ code: 'UNTRUSTED_PRIVILEGED_FIELD_IGNORED', path: `pathPrefix + '.' + key`, message: `Поле "${key}" проигнорировано.` });
    }
  }
}

function validateAndNormalizePackage(rawInput, options = {}) {
  const limits = { ...LIMITS, ...(options.limits || {}) };
  const errors = [], warnings = [], missingInfo = [];
  let parsed = null, packageBytes = 0, packageSha256 = '';

  if (typeof rawInput === 'string') { rawInput = rawInput.replace(/^\uFEFF/, '');
    packageBytes = Buffer.byteLength(rawInput, 'utf8');
    if (packageBytes === 0) { errors.push({ code: 'EMPTY_PACKAGE', path: '$', message: 'Пустой пакет.' }); return { valid: false, errors, warnings, missingInfo, normalizedPackage: null, packageSha256: '' }; }
    if (packageBytes > limits.MAX_PACKAGE_BYTES) { errors.push({ code: 'PACKAGE_TOO_LARGE', path: '$', message: 'Превышен размер пакета.' }); return { valid: false, errors, warnings, missingInfo, normalizedPackage: null, packageSha256: '' }; }
    packageSha256 = sha256(rawInput);
    try { parsed = JSON.parse(rawInput); } catch (err) { errors.push({ code: 'INVALID_JSON', path: '$', message: err.message }); return { valid: false, errors, warnings, missingInfo, normalizedPackage: null, packageSha256 }; }
  } else if (rawInput && typeof rawInput === 'object' && !Array.isArray(rawInput)) {
    const serialized = JSON.stringify(rawInput);
    packageBytes = Buffer.byteLength(serialized, 'utf8');
    if (packageBytes > limits.MAX_PACKAGE_BYTES) { errors.push({ code: 'PACKAGE_TOO_LARGE', path: '$', message: 'Превышен размер пакета.' }); return { valid: false, errors, warnings, missingInfo, normalizedPackage: null, packageSha256: '' }; }
    packageSha256 = sha256(serialized);
    parsed = rawInput;
  } else {
    errors.push({ code: 'INVALID_ROOT_TYPE', path: '$', message: 'Корень должен быть объектом.' });
    return { valid: false, errors, warnings, missingInfo, normalizedPackage: null, packageSha256: '' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) { errors.push({ code: 'INVALID_ROOT_TYPE', path: '$', message: 'Корень должен быть объектом.' }); return { valid: false, errors, warnings, missingInfo, normalizedPackage: null, packageSha256 }; }
  detectUntrustedFields(parsed, '$', warnings);
  const packageLabel = typeof parsed.packageLabel === 'string' && parsed.packageLabel.trim() ? parsed.packageLabel.trim().slice(0, 200) : null;

  if (!Array.isArray(parsed.sources) || parsed.sources.length === 0) { errors.push({ code: 'MISSING_SOURCES', path: '$.sources', message: 'Отсутствует массив sources.' }); return { valid: false, errors, warnings, missingInfo, normalizedPackage: null, packageSha256 }; }
  if (parsed.sources.length > limits.MAX_SOURCES_PER_PACKAGE) { errors.push({ code: 'TOO_MANY_SOURCES', path: '$.sources', message: 'Слишком много источников.' }); return { valid: false, errors, warnings, missingInfo, normalizedPackage: null, packageSha256 }; }

  const normalizedSources = [], seenSourceFingerprints = new Map(), duplicateSourcesInPackage = [];
  let totalFragmentsCount = 0;

  parsed.sources.forEach((rawSrc, sIdx) => {
    const sPath = `$.sources[${sIdx}]`;
    if (!rawSrc || typeof rawSrc !== 'object' || Array.isArray(rawSrc)) { errors.push({ code: 'INVALID_SOURCE_OBJECT', path: sPath, message: 'Источник не объект.' }); return; }
    detectUntrustedFields(rawSrc, sPath, warnings);

    let authors = Array.isArray(rawSrc.authors) ? rawSrc.authors.map(a => typeof a === 'string' ? a.trim() : '').filter(Boolean) : (typeof rawSrc.author === 'string' && rawSrc.author.trim() ? [rawSrc.author.trim()] : []);
    if (authors.length === 0) errors.push({ code: 'MISSING_AUTHORS', path: `sPath + '.'`, message: 'Нет авторов.' });
    else if (authors.length > limits.MAX_AUTHORS_COUNT) errors.push({ code: 'TOO_MANY_AUTHORS', path: `sPath + '.'`, message: 'Много авторов.' });
    else if (authors.some(a => a.length > limits.MAX_AUTHOR_NAME_LENGTH)) errors.push({ code: 'AUTHOR_NAME_TOO_LONG', path: `sPath + '.'`, message: 'Длинное имя автора.' });

    const title = typeof rawSrc.title === 'string' ? rawSrc.title.trim() : '';
    if (!title) errors.push({ code: 'MISSING_TITLE', path: `sPath + '.'`, message: 'Нет названия.' });
    else if (title.length > limits.MAX_TITLE_LENGTH) errors.push({ code: 'TITLE_TOO_LONG', path: `sPath + '.'`, message: 'Длинное название.' });

    const publisher = typeof rawSrc.publisher === 'string' ? rawSrc.publisher.trim() : '';
    if (!publisher) errors.push({ code: 'MISSING_PUBLISHER', path: `sPath + '.'`, message: 'Нет издательства.' });
    else if (publisher.length > limits.MAX_PUBLISHER_LENGTH) errors.push({ code: 'PUBLISHER_TOO_LONG', path: `sPath + '.'`, message: 'Длинное издательство.' });

    const publicationYear = Number(rawSrc.publicationYear ?? rawSrc.year);
    if (!Number.isInteger(publicationYear) || publicationYear < limits.MIN_PUBLICATION_YEAR || publicationYear > limits.MAX_PUBLICATION_YEAR) errors.push({ code: 'INVALID_PUBLICATION_YEAR', path: `sPath + '.'`, message: 'Некорректный год.' });

    const edition = typeof rawSrc.edition === 'string' ? rawSrc.edition.trim() : '';
    if (!edition) errors.push({ code: 'MISSING_EDITION', path: `sPath + '.'`, message: 'Нет сведений об издании.' });
    else if (edition.length > limits.MAX_EDITION_LENGTH) errors.push({ code: 'EDITION_TOO_LONG', path: `sPath + '.'`, message: 'Длинное описание издания.' });

    const subject = typeof rawSrc.subject === 'string' ? rawSrc.subject.trim() : '';
    if (!subject) errors.push({ code: 'MISSING_SUBJECT', path: `sPath + '.'`, message: 'Нет предмета.' });

    let gradeMin = rawSrc.grade !== undefined && rawSrc.grade !== null ? Number(rawSrc.grade) : Number(rawSrc.gradeMin);
    let gradeMax = rawSrc.grade !== undefined && rawSrc.grade !== null ? Number(rawSrc.grade) : Number(rawSrc.gradeMax ?? rawSrc.gradeMin);
    if (!Number.isInteger(gradeMin) || !Number.isInteger(gradeMax) || gradeMin < limits.MIN_GRADE || gradeMax > limits.MAX_GRADE || gradeMin > gradeMax) errors.push({ code: 'INVALID_GRADE_RANGE', path: `sPath + '.'`, message: 'Класс должен быть 4-11.' });

    const sourceType = rawSrc.sourceType || 'textbook';
    if (!SOURCE_TYPES.includes(sourceType)) errors.push({ code: 'INVALID_SOURCE_TYPE', path: `sPath + '.'`, message: 'Неверный тип источника.' });

    const copyrightStatus = rawSrc.copyrightStatus ?? 'unknown_rights';
    if (!COPYRIGHT_STATUSES.includes(copyrightStatus)) errors.push({ code: 'INVALID_COPYRIGHT_STATUS', path: `sPath + '.'`, message: 'Неверный статус прав.' });

    const usageBasis = typeof rawSrc.usageBasis === 'string' && rawSrc.usageBasis.trim() ? rawSrc.usageBasis.trim() : null;
    if (!usageBasis) missingInfo.push({ code: 'MISSING_USAGE_BASIS', path: `sPath + '.'`, message: 'Не указано основание использования.' });
    if (copyrightStatus === 'restricted') warnings.push({ code: 'RESTRICTED_COPYRIGHT_SOURCE', path: `sPath + '.'`, message: 'Источник restricted.' });

    const isbn = typeof rawSrc.isbn === 'string' && rawSrc.isbn.trim() ? rawSrc.isbn.trim() : null;
    if (!isbn) missingInfo.push({ code: 'MISSING_ISBN', path: `sPath + '.'`, message: 'Отсутствует ISBN.' });

    if (!Array.isArray(rawSrc.fragments) || rawSrc.fragments.length === 0) { errors.push({ code: 'MISSING_FRAGMENTS', path: `sPath + '.'`, message: 'Нет фрагментов.' }); return; }
    if (rawSrc.fragments.length > limits.MAX_FRAGMENTS_PER_SOURCE) { errors.push({ code: 'TOO_MANY_FRAGMENTS_IN_SOURCE', path: `sPath + '.'`, message: 'Много фрагментов в источнике.' }); return; }
    totalFragmentsCount += rawSrc.fragments.length;
    if (totalFragmentsCount > limits.MAX_TOTAL_FRAGMENTS_PER_PACKAGE) { errors.push({ code: 'TOO_MANY_FRAGMENTS_TOTAL', path: `sPath + '.'`, message: 'Много фрагментов в пакете.' }); return; }

    const normalizedFragments = [], seenFragmentFingerprints = new Map(), duplicateFragmentsInSource = [];
    rawSrc.fragments.forEach((rawFrag, fIdx) => {
      const fPath = `sPath + '.'[${fIdx}]`;
      if (!rawFrag || typeof rawFrag !== 'object' || Array.isArray(rawFrag)) { errors.push({ code: 'INVALID_FRAGMENT_OBJECT', path: fPath, message: 'Фрагмент не объект.' }); return; }
detectUntrustedFields(rawFrag, fPath, warnings);
const rawText = typeof rawFrag.rawText === 'string' ? rawFrag.rawText : (typeof rawFrag.text === 'string' ? rawFrag.text : null);
if (rawText === null || rawText.trim().length === 0) { errors.push({ code: 'MISSING_FRAGMENT_TEXT', path: fPath + '.', message: 'Нет текста фрагмента.' }); return; }
if (rawText.trim().length < limits.MIN_FRAGMENT_TEXT_LENGTH) errors.push({ code: 'FRAGMENT_TEXT_TOO_SHORT', path: fPath + '.', message: 'Короткий текст фрагмента.' });
if (rawText.length > limits.MAX_FRAGMENT_TEXT_LENGTH) errors.push({ code: 'FRAGMENT_TEXT_TOO_LONG', path: fPath + '.', message: 'Длинный текст фрагмента.' });
const pageStart = rawFrag.pageStart !== undefined && rawFrag.pageStart !== null ? Number(rawFrag.pageStart) : null;
const pageEnd = rawFrag.pageEnd !== undefined && rawFrag.pageEnd !== null ? Number(rawFrag.pageEnd) : pageStart;
if (pageStart !== null && (!Number.isInteger(pageStart) || pageStart < 1 || pageStart > limits.MAX_PAGE_NUMBER)) errors.push({ code: 'INVALID_PAGE_START', path: fPath + '.', message: 'Неверная страница.' });
if (pageEnd !== null && (!Number.isInteger(pageEnd) || pageEnd < 1 || pageEnd > limits.MAX_PAGE_NUMBER || (pageStart !== null && pageEnd < pageStart))) errors.push({ code: 'INVALID_PAGE_END', path: fPath + '.', message: 'Неверная конечная страница.' });
const paragraph = typeof rawFrag.paragraph === 'string' && rawFrag.paragraph.trim() ? rawFrag.paragraph.trim() : null;
const exerciseNumber = typeof rawFrag.exerciseNumber === 'string' && rawFrag.exerciseNumber.trim() ? rawFrag.exerciseNumber.trim() : (typeof rawFrag.exerciseNumber === 'number' ? String(rawFrag.exerciseNumber) : null);
if (pageStart === null && !paragraph && !exerciseNumber) errors.push({ code: 'MISSING_FRAGMENT_LOCATION', path: fPath, message: 'Нет страницы, параграфа или упражнения.' });
const fragmentKind = rawFrag.fragmentKind || 'excerpt';
if (!FRAGMENT_KINDS.includes(fragmentKind)) errors.push({ code: 'INVALID_FRAGMENT_KIND', path: fPath + '.', message: 'Неверный вид фрагмента.' });
const teacherNotes = typeof rawFrag.teacherNotes === 'string' && rawFrag.teacherNotes.trim() ? rawFrag.teacherNotes : null;
if (teacherNotes && teacherNotes.length > limits.MAX_TEACHER_NOTES_LENGTH) errors.push({ code: 'TEACHER_NOTES_TOO_LONG', path: fPath + '.', message: 'Длинные заметки.' });
if (!teacherNotes) missingInfo.push({ code: 'MISSING_TEACHER_NOTES', path: fPath + '.', message: 'Нет заметок преподавателя.' });
const fragNormalized = { index: fIdx, pageStart, pageEnd, paragraph, exerciseNumber, fragmentKind, rawText, textSha256: sha256(rawText), teacherNotes, fragmentFingerprint: null };
fragNormalized.fragmentFingerprint = computeFragmentFingerprint(fragNormalized);
if (seenFragmentFingerprints.has(fragNormalized.fragmentFingerprint)) {
duplicateFragmentsInSource.push({ duplicateIndex: fIdx, originalIndex: seenFragmentFingerprints.get(fragNormalized.fragmentFingerprint), path: fPath });
warnings.push({ code: 'DUPLICATE_FRAGMENT_IN_PACKAGE', path: fPath, message: 'Дубликат фрагмента в пакете.' });
} else {
seenFragmentFingerprints.set(fragNormalized.fragmentFingerprint, fIdx);
normalizedFragments.push(fragNormalized);
}
});
if (authors.length > 0 && title && publisher && Number.isInteger(publicationYear) && edition && subject && Number.isInteger(gradeMin)) {
const biblio = { authors, title, publisher, publicationYear, edition, subject, gradeMin, gradeMax, sourceType, isbn, usageBasis, copyrightStatus };
const biblioSha256 = computeBiblioHash(biblio);
const sourceFingerprint = computeSourceFingerprint(biblio);
if (seenSourceFingerprints.has(sourceFingerprint)) {
duplicateSourcesInPackage.push({ duplicateIndex: sIdx, originalIndex: seenSourceFingerprints.get(sourceFingerprint), title });
warnings.push({ code: 'DUPLICATE_SOURCE_IN_PACKAGE', path: sPath, message: 'Дубликат источника в пакете.' });
const targetSource = normalizedSources.find(s => s.sourceFingerprint === sourceFingerprint);
if (targetSource) {
const existingFps = new Set(targetSource.fragments.map(f => f.fragmentFingerprint));
for (const nf of normalizedFragments) { if (!existingFps.has(nf.fragmentFingerprint)) { existingFps.add(nf.fragmentFingerprint); targetSource.fragments.push(nf); } }
}
} else {
seenSourceFingerprints.set(sourceFingerprint, sIdx);
normalizedSources.push({ index: sIdx, ...biblio, biblioSha256, sourceFingerprint, fragments: normalizedFragments, duplicateFragmentsInSource });
}
}
});
const valid = errors.length === 0;
return { valid, errors, warnings, missingInfo, packageSha256, packageBytes, duplicateSourcesInPackage, normalizedPackage: valid ? { packageLabel, packageSha256, sources: normalizedSources } : null };
}
module.exports = { sha256, computeBiblioHash, computeSourceFingerprint, computeFragmentFingerprint, validateAndNormalizePackage };


