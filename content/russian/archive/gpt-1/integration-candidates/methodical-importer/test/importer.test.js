'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createMethodicalImportModule } = require('../src/index');

const exampleJson = fs.readFileSync(
  path.join(__dirname, '..', 'examples', 'valid-package.json'),
  'utf8'
);

test('1. Предварительный просмотр не изменяет БД и корректный импорт сохраняет данные', () => {
  const mod = createMethodicalImportModule({ dbPath: ':memory:' });
  try {
    const preview = mod.importer.preview('teacher_ivanova', exampleJson);
    assert.equal(preview.canImport, true);
    assert.equal(preview.summary.sourcesToCreate, 1);
    assert.equal(preview.summary.fragmentsToCreate, 2);
    assert.equal(preview.summary.errorsCount, 0);

    // После preview база должна оставаться абсолютно пустой
    assert.equal(mod.adapter.listTeacherSources('teacher_ivanova').length, 0);
    assert.equal(mod.adapter.listTeacherFragments('teacher_ivanova').length, 0);

    // Выполняем реальный импорт
    const res = mod.importer.importPackage('teacher_ivanova', exampleJson);
    assert.equal(res.success, true);
    assert.equal(res.rolledBack, false);
    assert.equal(res.stats.sourcesCreated, 1);
    assert.equal(res.stats.fragmentsCreated, 2);

    const sources = mod.adapter.listTeacherSources('teacher_ivanova');
    const fragments = mod.adapter.listTeacherFragments('teacher_ivanova');
    assert.equal(sources.length, 1);
    assert.equal(fragments.length, 2);
    assert.equal(sources[0].verification_status, 'unverified');
    assert.equal(sources[0].approval_status, 'pending');
    assert.equal(fragments[0].verification_status, 'unverified');
    assert.equal(fragments[0].approval_status, 'pending');
  } finally {
    mod.close();
  }
});

test('2. Некорректный JSON отклоняется с понятной диагностикой', () => {
  const mod = createMethodicalImportModule({ dbPath: ':memory:' });
  try {
    const brokenJson = '{ "sources": [ { "title": "Незакрытая скобка" ';
    const preview = mod.importer.preview('teacher_1', brokenJson);
    assert.equal(preview.canImport, false);
    assert.equal(preview.errors[0].code, 'INVALID_JSON');

    const res = mod.importer.importPackage('teacher_1', brokenJson);
    assert.equal(res.success, false);
    assert.equal(res.reason, 'VALIDATION_FAILED');
  } finally {
    mod.close();
  }
});

test('3. Отсутствие обязательных библиографических полей и ориентиров фрагмента блокирует импорт', () => {
  const mod = createMethodicalImportModule({ dbPath: ':memory:' });
  try {
    const incompletePkg = {
      sources: [
        {
          // Нет authors, publisher, publicationYear, edition, subject, grade
          title: 'Неполный учебник',
          fragments: [
            {
              // Нет pageStart, paragraph, exerciseNumber и слишком короткий текст
              rawText: 'Текст'
            }
          ]
        }
      ]
    };

    const res = mod.importer.importPackage('teacher_1', incompletePkg);
    assert.equal(res.success, false);
    const codes = res.errors.map((e) => e.code);
    assert.ok(codes.includes('MISSING_AUTHORS'));
    assert.ok(codes.includes('MISSING_PUBLISHER'));
    assert.ok(codes.includes('INVALID_PUBLICATION_YEAR'));
    assert.ok(codes.includes('MISSING_EDITION'));
    assert.ok(codes.includes('MISSING_SUBJECT'));
    assert.ok(codes.includes('INVALID_GRADE_RANGE'));
    assert.ok(codes.includes('FRAGMENT_TEXT_TOO_SHORT'));
    assert.ok(codes.includes('MISSING_FRAGMENT_LOCATION'));
  } finally {
    mod.close();
  }
});

test('4. Повторный импорт идентичного пакета блокируется, а добавление новых фрагментов к существующему источнику работает без дублей', () => {
  const mod = createMethodicalImportModule({ dbPath: ':memory:' });
  try {
    const first = mod.importer.importPackage('teacher_1', exampleJson);
    assert.equal(first.success, true);

    // Повторная отправка того же самого пакета
    const second = mod.importer.importPackage('teacher_1', exampleJson);
    assert.equal(second.success, false);
    assert.equal(second.reason, 'DUPLICATE_PACKAGE_DETECTED');

    // Новый пакет с тем же учебником, 1 старым фрагментом и 1 новым фрагментом
    const parsed = JSON.parse(exampleJson);
    parsed.packageLabel = 'Дополнение к пакету';
    parsed.sources[0].fragments.push({
      pageStart: 30,
      paragraph: '§ 7',
      exerciseNumber: '55',
      fragmentKind: 'exercise',
      rawText: 'Выпишите слова с орфограммой ЖИ-ШИ из данного текста и составьте с ними предложения.'
    });

    const third = mod.importer.importPackage('teacher_1', parsed);
    assert.equal(third.success, true);
    assert.equal(third.stats.sourcesCreated, 0);
    assert.equal(third.stats.sourcesReused, 1);
    assert.equal(third.stats.fragmentsCreated, 1);
    assert.equal(third.stats.fragmentsSkippedDuplicate, 2);
    assert.equal(mod.adapter.listTeacherFragments('teacher_1').length, 3);
  } finally {
    mod.close();
  }
});

test('5. Обнаружение дубликатов источников и фрагментов внутри одного пакета', () => {
  const mod = createMethodicalImportModule({ dbPath: ':memory:' });
  try {
    const basePkg = JSON.parse(exampleJson);
    // Дублируем фрагмент внутри источника и дублируем сам источник
    basePkg.sources[0].fragments.push({ ...basePkg.sources[0].fragments[0] });
    basePkg.sources.push({ ...basePkg.sources[0] });

    const preview = mod.importer.preview('teacher_1', basePkg);
    assert.equal(preview.canImport, true);
    assert.equal(preview.duplicates.inPackageSources.length, 1);
    assert.equal(preview.duplicates.inPackageFragments.length, 1);
    assert.equal(preview.summary.sourcesToCreate, 1);
    assert.equal(preview.summary.fragmentsToCreate, 2);
  } finally {
    mod.close();
  }
});

test('6. Сохранение исходного текста фрагмента строго без изменений (1-в-1)', () => {
  const mod = createMethodicalImportModule({ dbPath: ':memory:' });
  try {
    const exactRawText = '   Особое   форматирование:\n\t1) Тире — и кавычки «ёлочки»;\n   2) Двойные   пробелы   сохранены!   ';
    const pkg = JSON.parse(exampleJson);
    pkg.sources[0].fragments = [
      {
        pageStart: 12,
        paragraph: '§ 2',
        rawText: exactRawText
      }
    ];

    const res = mod.importer.importPackage('teacher_1', pkg);
    assert.equal(res.success, true);

    const saved = mod.adapter.listTeacherFragments('teacher_1')[0];
    assert.equal(saved.raw_text, exactRawText);
  } finally {
    mod.close();
  }
});

test('7. Транзакционный откат при сбое в середине пакета не оставляет частичных данных', () => {
  const mod = createMethodicalImportModule({ dbPath: ':memory:' });
  try {
    let callCount = 0;
    const res = mod.importer.importPackage('teacher_1', exampleJson, {
      _onBeforeFragmentInsert: () => {
        callCount += 1;
        if (callCount === 2) {
          throw new Error('Имитация сбоя диска при записи второго фрагмента');
        }
      }
    });

    assert.equal(res.success, false);
    assert.equal(res.rolledBack, true);
    assert.equal(res.reason, 'TRANSACTION_ROLLED_BACK');

    // Ни источник, ни первый фрагмент не должны остаться в базе
    assert.equal(mod.adapter.listTeacherSources('teacher_1').length, 0);
    assert.equal(mod.adapter.listTeacherFragments('teacher_1').length, 0);
  } finally {
    mod.close();
  }
});

test('8. Невозможность автоматического утверждения или подмены владельца через JSON-пакет', () => {
  const mod = createMethodicalImportModule({ dbPath: ':memory:' });
  try {
    const maliciousPkg = JSON.parse(exampleJson);
    maliciousPkg.ownerTeacherId = 'admin_hacker';
    maliciousPkg.sources[0].verification_status = 'biblio_verified';
    maliciousPkg.sources[0].approval_status = 'approved';
    maliciousPkg.sources[0].approvedBy = 'system';
    maliciousPkg.sources[0].fragments[0].verificationStatus = 'text_verified';
    maliciousPkg.sources[0].fragments[0].approvalStatus = 'approved';
    maliciousPkg.sources[0].fragments[0].isApproved = true;

    const res = mod.importer.importPackage('real_teacher', maliciousPkg);
    assert.equal(res.success, true);
    assert.ok(res.warnings.some((w) => w.code === 'UNTRUSTED_PRIVILEGED_FIELD_IGNORED'));

const src = mod.adapter.listTeacherSources('real_teacher')[0];
const frag = mod.adapter.listTeacherFragments('real_teacher')[0];
assert.equal(src.owner_teacher_id, 'real_teacher');
assert.equal(src.verification_status, 'unverified');
assert.equal(src.approval_status, 'pending');
assert.equal(src.approved_by, null);
assert.equal(frag.verification_status, 'unverified');
assert.equal(frag.approval_status, 'pending');
assert.equal(frag.approved_by, null);
// Попытка утвердить фрагмент без ручной проверки человеком должна падать с ошибкой
assert.throws(() => {
mod.importer.approveFragment('real_teacher', frag.id, 'moderator_1');
});
} finally {
mod.close();
}
});
test('9. Сброс проверки при изменении текста фрагмента и отзыв утверждения при изменении библиографии', () => {
const mod = createMethodicalImportModule({ dbPath: ':memory:' });
try {
mod.importer.importPackage('teacher_1', exampleJson);
const src = mod.adapter.listTeacherSources('teacher_1')[0];
const frag = mod.adapter.listTeacherFragments('teacher_1')[0];
// Человек проверяет и утверждает источник и фрагмент
mod.importer.verifySource('teacher_1', src.id, 'methodist_anna');
mod.importer.approveSource('teacher_1', src.id, 'chief_methodist');
mod.importer.verifyFragment('teacher_1', frag.id, 'methodist_anna');
const approvedFrag = mod.importer.approveFragment('teacher_1', frag.id, 'chief_methodist');
assert.equal(approvedFrag.verification_status, 'text_verified');
assert.equal(approvedFrag.approval_status, 'approved');
// Редактируем текст фрагмента -> проверка должна сброситься в unverified, утверждение -> revoked
const afterTextEdit = mod.importer.updateFragmentRawText(
'teacher_1',
frag.id,
'Обновлённый текст правила после правки.'
);
assert.equal(afterTextEdit.verificationReset, true);
assert.equal(afterTextEdit.fragment.verification_status, 'unverified');
assert.equal(afterTextEdit.fragment.approval_status, 'revoked');
assert.equal(afterTextEdit.fragment.verified_by, null);
assert.equal(afterTextEdit.fragment.approved_by, null);
// Редактируем существенные библиографические данные источника (год издания) -> утверждение отзывается
const afterBiblioEdit = mod.importer.updateSourceBibliography('teacher_1', src.id, {
publicationYear: 2024
});
assert.equal(afterBiblioEdit.approvalRevoked, true);
assert.equal(afterBiblioEdit.source.verification_status, 'unverified');
assert.equal(afterBiblioEdit.source.approval_status, 'revoked');
} finally {
mod.close();
}
});
test('10. Изоляция данных разных преподавателей и защита teacher_notes от ученического доступа', () => {
const mod = createMethodicalImportModule({ dbPath: ':memory:' });
try {
mod.importer.importPackage('teacher_A', exampleJson);
const srcA = mod.adapter.listTeacherSources('teacher_A')[0];
const fragA = mod.adapter.listTeacherFragments('teacher_A')[0];
// Преподаватель B не видит данные преподавателя A и не может их утвердить или изменить
assert.equal(mod.adapter.listTeacherSources('teacher_B').length, 0);
assert.equal(mod.adapter.listTeacherFragments('teacher_B').length, 0);
assert.throws(() => mod.importer.verifySource('teacher_B', srcA.id, 'teacher_B'));
assert.throws(() => mod.importer.updateFragmentRawText('teacher_B', fragA.id, 'Взлом текста'));
// Преподаватель B может импортировать тот же пакет независимо в свою библиотеку
const resB = mod.importer.importPackage('teacher_B', exampleJson);
assert.equal(resB.success, true);
assert.equal(mod.adapter.listTeacherSources('teacher_B').length, 1);
// До утверждения ученик не видит фрагмент
assert.equal(mod.adapter.listStudentAccessibleFragments('teacher_A').length, 0);
// После утверждения ученик видит фрагмент, но поле teacher_notes полностью отсутствует
mod.importer.verifySource('teacher_A', srcA.id, 'methodist_1');
mod.importer.approveSource('teacher_A', srcA.id, 'methodist_1');
mod.importer.verifyFragment('teacher_A', fragA.id, 'methodist_1');
mod.importer.approveFragment('teacher_A', fragA.id, 'methodist_1');
const studentViews = mod.adapter.listStudentAccessibleFragments('teacher_A');
assert.equal(studentViews.length, 1);
assert.equal('teacher_notes' in studentViews[0], false);
assert.equal(studentViews[0].raw_text, fragA.raw_text);
} finally {
mod.close();
}
});
test('11. Некорректные сведения о правах использования отклоняются, а restricted блокирует утверждение', () => {
const mod = createMethodicalImportModule({ dbPath: ':memory:' });
try {
const invalidRightsPkg = JSON.parse(exampleJson);
invalidRightsPkg.sources[0].copyrightStatus = 'free_for_all_internet';
const resInvalid = mod.importer.importPackage('teacher_1', invalidRightsPkg);
assert.equal(resInvalid.success, false);
assert.equal(resInvalid.errors[0].code, 'INVALID_COPYRIGHT_STATUS');
// Источник со статусом restricted импортируется как unverified, но его нельзя утвердить
const restrictedPkg = JSON.parse(exampleJson);
restrictedPkg.sources[0].copyrightStatus = 'restricted';
const resRestricted = mod.importer.importPackage('teacher_1', restrictedPkg);
assert.equal(resRestricted.success, true);
assert.ok(resRestricted.warnings.some((w) => w.code === 'RESTRICTED_COPYRIGHT_SOURCE'));
const src = mod.adapter.listTeacherSources('teacher_1')[0];
mod.importer.verifySource('teacher_1', src.id, 'methodist_1');
assert.throws(() => {
mod.importer.approveSource('teacher_1', src.id, 'methodist_1');
});
} finally {
mod.close();
}
});

