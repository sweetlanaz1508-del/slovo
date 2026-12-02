import test from 'node:test';
import assert from 'node:assert/strict';
import {
  METHODIC_PACKAGE_SCHEMA_VERSION,
  MethodicImportError,
  validateMethodicSourcePackage,
  previewMethodicSourcePackage,
  methodicSourceFingerprint,
  methodicFragmentFingerprint,
  importMethodicSourcePackage,
} from '../src/methodicImport.js';

function packageData(overrides = {}) {
  return {
    schemaVersion: METHODIC_PACKAGE_SCHEMA_VERSION,
    source: {
      type: 'textbook', subject: 'russian', title: 'Русский язык. Учебник',
      authors: 'И. И. Автор', publisher: 'Просвещение', publicationPlace: 'Москва',
      edition: '2-е издание', publicationYear: 1987, isbn: '', series: '',
      gradeMin: 7, gradeMax: 7, rightsStatus: 'unknown', rightsBasis: '',
      sourceLocation: '/Учебники/русский-7.pdf', notes: '',
    },
    fragments: [
      { kind: 'rule', role: 'explain', title: 'Формулировка правила', content: '  Точная формулировка правила.\r\nВторая строка.  ', subject: 'russian', gradeMin: 7, gradeMax: 7, section: 'Синтаксис', topic: 'Сложное предложение', skillName: 'Пунктуация', paragraphRef: '§ 18', exerciseRef: '', pageStart: 54, pageEnd: 54, tags: ['правило'] },
      { kind: 'exercise', role: 'practice', title: 'Упражнение 112', content: '112. Перепишите предложения, расставляя знаки препинания.', subject: 'russian', gradeMin: 7, gradeMax: 7, section: 'Синтаксис', topic: 'Сложное предложение', skillName: 'Пунктуация', paragraphRef: '§ 18', exerciseRef: '112', pageStart: 55, pageEnd: 55 },
    ],
    ...overrides,
  };
}

function memoryDependencies() {
  let sources = [];
  let fragments = [];
  let seq = 0;
  const clone = (v) => structuredClone(v);
  return {
    get state() { return { sources: clone(sources), fragments: clone(fragments) }; },
    createSource: (source) => {
      const row = { ...clone(source), id: `src_${++seq}` };
      sources.push(row);
      return row;
    },
    getSource: (id) => {
      const row = sources.find((item) => item.id === id);
      if (!row) throw new MethodicImportError('not found');
      return row;
    },
    findSourceByFingerprint: (fp) => sources.find((item) => methodicSourceFingerprint(item) === fp) ?? null,
    listFragments: (sourceId) => fragments.filter((item) => item.sourceId === sourceId),
    createFragment: (sourceId, fragment) => {
      const row = { ...clone(fragment), sourceId, id: `frag_${++seq}`, transcriptionStatus: 'unverified', reviewStatus: 'pending' };
      fragments.push(row);
      return row;
    },
    transaction: (fn) => {
      const oldSources = clone(sources);
      const oldFragments = clone(fragments);
      const oldSeq = seq;
      try { return fn(); }
      catch (error) { sources = oldSources; fragments = oldFragments; seq = oldSeq; throw error; }
    },
  };
}

const valid = packageData();

test('validates a package for grades 4–11 and preserves verbatim text', () => {
  const result = validateMethodicSourcePackage(valid);
  assert.equal(result.source.gradeMin, 7);
  assert.equal(result.fragments[0].content, '  Точная формулировка правила.\nВторая строка.  ');
});

test('rejects unsupported schema versions and empty packages', () => {
  assert.throws(() => validateMethodicSourcePackage({ ...valid, schemaVersion: 2 }), MethodicImportError);
  assert.throws(() => validateMethodicSourcePackage({ ...valid, fragments: [] }), /хотя бы один фрагмент/);
});

test('rejects invalid grade ranges and fragments outside source grade range', () => {
  assert.throws(() => validateMethodicSourcePackage(packageData({ source: { ...valid.source, gradeMin: 9, gradeMax: 7 } })), /Диапазон классов/);
  assert.throws(() => validateMethodicSourcePackage(packageData({ fragments: [{ ...valid.fragments[0], gradeMin: 6 }] })), /должен входить/);
});

test('rejects cross-subject fragment and missing subject for a dual-subject source', () => {
  assert.throws(() => validateMethodicSourcePackage(packageData({ fragments: [{ ...valid.fragments[0], subject: 'literature' }] })), /не совпадает/);
  const dual = packageData({ source: { ...valid.source, subject: 'both' } });
  assert.throws(() => validateMethodicSourcePackage({ ...dual, fragments: [{ ...valid.fragments[0], subject: undefined }] }), /указать предмет/);
});

test('does not allow imports to mark fragments verified or approved', () => {
  assert.throws(() => validateMethodicSourcePackage(packageData({ fragments: [{ ...valid.fragments[0], reviewStatus: 'approved' }] })), /нельзя импортировать поле проверки/);
  assert.throws(() => validateMethodicSourcePackage(packageData({ source: { ...valid.source, rightsStatus: 'permitted', rightsBasis: '' } })), /основание использования/);
});

test('preview detects duplicates inside package and does not write', () => {
  const deps = memoryDependencies();
  const preview = previewMethodicSourcePackage(packageData({ fragments: [valid.fragments[0], valid.fragments[0]] }));
  assert.deepEqual(preview.duplicatesInPackage, [1]);
  assert.equal(deps.state.sources.length, 0);
});

test('imports fragments atomically and leaves them pending/unverified', () => {
  const deps = memoryDependencies();
  const result = importMethodicSourcePackage(valid, deps);
  assert.equal(result.importedCount, 2);
  assert.equal(result.source.created, true);
  assert.equal(deps.state.sources.length, 1);
  assert.ok(deps.state.fragments.every((item) => item.reviewStatus === 'pending' && item.transcriptionStatus === 'unverified'));
});

test('a repeated source import requires explicit sourceId and skips duplicate fragments', () => {
  const deps = memoryDependencies();
  const first = importMethodicSourcePackage(valid, deps);
  assert.throws(() => importMethodicSourcePackage(valid, deps), (error) => error.code === 'METHODIC_IMPORT_SOURCE_EXISTS');
  const repeated = importMethodicSourcePackage(valid, deps, { sourceId: first.source.id, onDuplicate: 'skip' });
  assert.equal(repeated.importedCount, 0);
  assert.equal(repeated.skippedCount, 2);
  assert.equal(deps.state.sources.length, 1);
});

test('duplicate mode error rolls back source and every earlier inserted fragment', () => {
  const deps = memoryDependencies();
  const duplicatePackage = packageData({ fragments: [valid.fragments[0], valid.fragments[0]] });
  assert.throws(() => importMethodicSourcePackage(duplicatePackage, deps, { onDuplicate: 'error' }), (error) => error.code === 'METHODIC_IMPORT_DUPLICATE');
  assert.equal(deps.state.sources.length, 0);
  assert.equal(deps.state.fragments.length, 0);
});

test('selected source must match the imported bibliography', () => {
  const deps = memoryDependencies();
  const other = deps.createSource({ ...valid.source, title: 'Другой учебник' });
  assert.throws(() => importMethodicSourcePackage(valid, deps, { sourceId: other.id }), (error) => error.code === 'METHODIC_IMPORT_SOURCE_MISMATCH');
});

test('package size and fragment count are bounded', () => {
  const many = Array.from({ length: 301 }, (_, i) => ({ ...valid.fragments[0], title: `Фрагмент ${i}` }));
  assert.throws(() => validateMethodicSourcePackage(packageData({ fragments: many })), /не более 300/);
  assert.throws(() => validateMethodicSourcePackage(packageData({ fragments: [{ ...valid.fragments[0], content: 'x'.repeat(30_001) }] })), /лимит текста/);
});

test('preview reports duplicates already present in a selected source', () => {
  const preview = previewMethodicSourcePackage(valid, { existingSource: { id: 'src_1', ...valid.source }, existingFragments: [valid.fragments[0]] });
  assert.deepEqual(preview.duplicatesInLibrary, [0]);
  assert.equal(preview.matchingSource.id, 'src_1');
});

test('skip mode imports one copy when a package repeats the same fragment', () => {
  const deps = memoryDependencies();
  const duplicatePackage = packageData({ fragments: [valid.fragments[0], valid.fragments[0]] });
  const result = importMethodicSourcePackage(duplicatePackage, deps, { onDuplicate: 'skip' });
  assert.equal(result.importedCount, 1);
  assert.equal(result.skippedCount, 1);
  assert.equal(result.skipped[0].reason, 'duplicate_in_package');
});

test('allow mode permits intentional duplicate fragments only when explicitly requested', () => {
  const deps = memoryDependencies();
  const duplicatePackage = packageData({ fragments: [valid.fragments[0], valid.fragments[0]] });
  const result = importMethodicSourcePackage(duplicatePackage, deps, { onDuplicate: 'allow' });
  assert.equal(result.importedCount, 2);
  assert.equal(deps.state.fragments.length, 2);
});

test('preview rejects a selected source with a different bibliographic identity', () => {
  assert.throws(
    () => previewMethodicSourcePackage(valid, { existingSource: { ...valid.source, title: 'Другой учебник' } }),
    (error) => error.code === 'METHODIC_IMPORT_SOURCE_MISMATCH',
  );
});


test('literature source packages support grades 1–3 without weakening the upper bound', () => {
  const primary = packageData({
    source: {
      ...valid.source,
      subject: 'literature',
      title: 'Литературное чтение. Хрестоматия',
      gradeMin: 3,
      gradeMax: 3,
    },
    fragments: [{
      ...valid.fragments[0],
      subject: 'literature',
      gradeMin: 3,
      gradeMax: 3,
      title: 'Фрагмент для анализа',
      content: 'Краткий текстовый фрагмент, сверенный с разрешённым источником.',
    }],
  });
  const normalized = validateMethodicSourcePackage(primary);
  assert.equal(normalized.source.subject, 'literature');
  assert.equal(normalized.source.gradeMin, 3);
  assert.equal(normalized.fragments[0].gradeMin, 3);
  assert.throws(
    () => validateMethodicSourcePackage(packageData({
      source: { ...primary.source, gradeMin: 0, gradeMax: 3 },
      fragments: primary.fragments,
    })),
    /от 1 до 11/,
  );
});
