// Integration checks for the methodic-source module.
// Always runs against a disposable SQLite DB; never points at data/slovo.db.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const tempDir = mkdtempSync(join(tmpdir(), 'slovo-methodic-'));
process.env.SLOVO_DB = join(tempDir, 'methodic-test.sqlite');

let db;
let pass = 0;
function check(name, fn) {
  fn();
  pass += 1;
  console.log(`✓ ${name}`);
}
function throwsStatus(fn, status, message) {
  assert.throws(fn, (error) => error?.status === status, message);
}

try {
  const { openDb, getDb } = await import('../src/db.js');
  const { ensureTeacher, teacherId } = await import('../src/repo.js');
  const methodic = await import('../src/methodicSources.js');
  db = openDb();
  const teacher = ensureTeacher();
  const tid = teacherId();
  methodic.ensureMethodicSourcesSchema();

  const skillId = 'test_skill_syntax';
  db.prepare('INSERT INTO skills (id, teacher_id, name, area, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(skillId, tid, 'Пунктуационное обоснование', 'Синтаксис', new Date().toISOString());

  check('повторное создание схемы безопасно', () => {
    methodic.ensureMethodicSourcesSchema();
    methodic.ensureMethodicSourcesSchema();
    assert.ok(db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='methodic_sources'").get());
    assert.ok(db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='methodic_fragments'").get());
  });

  check('нельзя отметить права как разрешённые без основания', () => {
    throwsStatus(() => methodic.createMethodicSource({
      title: 'Недостаточно описанный источник', rightsStatus: 'permitted',
    }), 400);
  });

  const source = methodic.createMethodicSource({
    type: 'textbook', subject: 'russian', title: 'Русский язык. Учебник для 7 класса',
    authors: 'И. И. Авторов', publisher: 'Учебное издательство', publicationPlace: 'Москва',
    edition: '2-е издание', publicationYear: 1988, isbn: '000-0-00-000000-0',
    gradeMin: 7, gradeMax: 7, rightsStatus: 'permitted',
    rightsBasis: 'Источник предоставлен преподавателем; использование разрешено правообладателем для данного проекта.',
  });

  check('источник создан с точной библиографией и классом', () => {
    assert.equal(source.title, 'Русский язык. Учебник для 7 класса');
    assert.equal(source.gradeMin, 7);
    assert.equal(source.gradeMax, 7);
    assert.equal(source.rightsStatus, 'permitted');
    assert.equal(source.fragmentCount, 0);
  });

  check('диапазон класса источника проверяется', () => {
    throwsStatus(() => methodic.createMethodicSource({
      title: 'Неверный диапазон', gradeMin: 10, gradeMax: 4,
    }), 400);
  });

  const exactText = 'В сложносочинённом предложении между его частями ставится запятая.\nИсключения рассматриваются отдельно.';
  const fragment = methodic.createMethodicFragment(source.id, {
    kind: 'rule', role: 'explain', title: 'Запятая между частями сложносочинённого предложения',
    content: exactText, gradeMin: 7, gradeMax: 7, subject: 'russian',
    section: 'Синтаксис', topic: 'Сложносочинённое предложение', skillId,
    skillName: 'Пунктуационное обоснование', paragraphRef: '§ 18', exerciseRef: 'Упр. 126',
    pageStart: 84, pageEnd: 85, tags: ['пунктуация', 'сложное предложение'],
    teacherNotes: 'Использовать после повторения грамматической основы.',
  });

  check('фрагмент сохраняет исходный текст, знаки и перенос строки', () => {
    assert.equal(fragment.content, exactText);
    assert.equal(fragment.transcriptionStatus, 'unverified');
    assert.equal(fragment.reviewStatus, 'pending');
    assert.equal(fragment.pageStart, 84);
    assert.equal(fragment.pageEnd, 85);
  });

  check('класс фрагмента не может выходить за диапазон источника', () => {
    throwsStatus(() => methodic.createMethodicFragment(source.id, {
      content: 'Пробный текст', gradeMin: 6, gradeMax: 7,
    }), 400);
  });

  check('ИИ-поиск не возвращает непроверенный фрагмент', () => {
    assert.equal(methodic.findApprovedMethodicFragments({ grade: 7, subject: 'russian' }).length, 0);
  });

  check('фрагмент нельзя утвердить до сверки с первоисточником', () => {
    throwsStatus(() => methodic.approveMethodicFragment(fragment.id), 400);
  });

  check('сверка требует явного подтверждения', () => {
    throwsStatus(() => methodic.verifyMethodicFragment(fragment.id, { exactTextChecked: false }), 400);
  });

  const verified = methodic.verifyMethodicFragment(fragment.id, {
    exactTextChecked: true, verificationNote: 'Сверено с печатным экземпляром, пунктуация сохранена.',
  });
  check('преподаватель может отметить точность транскрипции', () => {
    assert.equal(verified.transcriptionStatus, 'checked');
    assert.ok(verified.verifiedAt);
  });

  const approved = methodic.approveMethodicFragment(fragment.id, { reviewNote: 'Проверено для использования в занятиях.' });
  check('фрагмент можно утвердить после проверки текста и прав источника', () => {
    assert.equal(approved.reviewStatus, 'approved');
    assert.ok(approved.approvedAt);
  });

  const ready = methodic.findApprovedMethodicFragments({ grade: 7, subject: 'russian', role: 'explain' });
  check('ИИ получает только утверждённый первоисточник с библиографической ссылкой', () => {
    assert.equal(ready.length, 1);
    assert.equal(ready[0].content, exactText);
    assert.equal(ready[0].citation, 'И. И. Авторов. Русский язык. Учебник для 7 класса — 2-е издание, Москва, Учебное издательство, 1988 — § 18 — Упр. 126 — С. 84–85');
    assert.equal(ready[0].aiUse, 'verbatim_source_fragment');
    assert.equal(ready[0].mustPreserveWording, true);
  });

  check('поиск учитывает класс', () => {
    assert.equal(methodic.findApprovedMethodicFragments({ grade: 6, subject: 'russian' }).length, 0);
  });

  check('поиск учитывает предмет', () => {
    assert.equal(methodic.findApprovedMethodicFragments({ grade: 7, subject: 'literature' }).length, 0);
  });

  check('обновление текста сбрасывает проверку и утверждение', () => {
    const changed = methodic.updateMethodicFragment(fragment.id, { content: `${exactText}\nДополнение.` });
    assert.equal(changed.transcriptionStatus, 'unverified');
    assert.equal(changed.reviewStatus, 'pending');
    assert.equal(methodic.findApprovedMethodicFragments({ grade: 7, subject: 'russian' }).length, 0);
  });

  check('после повторной сверки фрагмент можно повторно утвердить', () => {
    methodic.verifyMethodicFragment(fragment.id, { exactTextChecked: true });
    methodic.approveMethodicFragment(fragment.id);
    assert.equal(methodic.findApprovedMethodicFragments({ grade: 7, subject: 'russian' }).length, 1);
  });

  check('изменение статуса прав источника снимает утверждения', () => {
    methodic.updateMethodicSource(source.id, { rightsStatus: 'unknown', rightsBasis: '' });
    assert.equal(methodic.getMethodicFragment(fragment.id).reviewStatus, 'pending');
    assert.equal(methodic.findApprovedMethodicFragments({ grade: 7, subject: 'russian' }).length, 0);
  });

  check('возврат статуса прав не утверждает фрагмент автоматически', () => {
    methodic.updateMethodicSource(source.id, {
      rightsStatus: 'permitted',
      rightsBasis: 'Право использования подтверждено преподавателем.',
    });
    assert.equal(methodic.findApprovedMethodicFragments({ grade: 7, subject: 'russian' }).length, 0);
  });

  check('после повторного ручного утверждения фрагмент снова доступен ИИ', () => {
    methodic.approveMethodicFragment(fragment.id);
    assert.equal(methodic.findApprovedMethodicFragments({ grade: 7, subject: 'russian' }).length, 1);
  });

  check('архивация источника скрывает его от ИИ, не удаляя историю', () => {
    methodic.archiveMethodicSource(source.id);
    assert.equal(methodic.findApprovedMethodicFragments({ grade: 7, subject: 'russian' }).length, 0);
    assert.equal(methodic.getMethodicSource(source.id).status, 'archived');
    assert.equal(methodic.getMethodicFragment(fragment.id).content, `${exactText}\nДополнение.`);
  });

  const otherTeacherId = 'test_other_teacher';
  db.prepare('INSERT INTO teachers (id, full_name, subject, created_at) VALUES (?, ?, ?, ?)')
    .run(otherTeacherId, 'Другой преподаватель', 'Русский язык', new Date().toISOString());
  const otherSourceId = 'other_methodic_source';
  db.prepare(`INSERT INTO methodic_sources (
    id, teacher_id, source_type, subject, title, grade_min, grade_max, rights_status, status, created_at, updated_at
  ) VALUES (?, ?, 'textbook', 'russian', 'Чужой источник', 4, 11, 'unknown', 'active', ?, ?)`)
    .run(otherSourceId, otherTeacherId, new Date().toISOString(), new Date().toISOString());

  check('чужой преподаватель не может прочитать чужой источник', () => {
    throwsStatus(() => methodic.getMethodicSource(otherSourceId), 404);
  });

  check('чужой преподаватель не может добавить чужой навык', () => {
    const foreignSkill = 'other_teacher_skill';
    db.prepare('INSERT INTO skills (id, teacher_id, name, area, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(foreignSkill, otherTeacherId, 'Чужой навык', 'Грамматика', new Date().toISOString());
    throwsStatus(() => methodic.createMethodicFragment(source.id, {
      content: 'Тест', subject: 'russian', skillId: foreignSkill,
    }), 400);
  });

  console.log(`\nИТОГ: ${pass} проверок пройдено.`);
} catch (error) {
  console.error('\nОШИБКА ТЕСТА:', error);
  process.exitCode = 1;
} finally {
  try { db?.close(); } catch {}
  rmSync(tempDir, { recursive: true, force: true });
}
