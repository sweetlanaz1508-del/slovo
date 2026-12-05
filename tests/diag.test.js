import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

process.env.SLOVO_DB = join(mkdtempSync(join(tmpdir(), 'slovo-diag-')), 't.db');
const { getDb } = await import('../src/db.js');
const d = await import('../src/diagLive.js');
const { scorePart } = d;
const { createStudent } = await import('../src/repo.js');

const st = createStudent({ fullName: 'Тест Тестович', grade: 3 });

test('шаблон: 62 базовых и 5 дополнительных баллов', () => {
  const t = d.listTemplates()[0];
  assert.equal(t.max, 62); assert.equal(t.extraMax, 5);
});

test('компетенции и типы свидетельств диагностик связаны с реестром ID', () => {
  const registry = JSON.parse(readFileSync(new URL('../content/diagnostics/competencies.json', import.meta.url), 'utf8'));
  const ids = new Set(registry.competencies.map((item) => item.id));
  assert.equal(ids.size, registry.competencies.length, 'ID компетенций должны быть уникальны');

  for (const grade of [3, 4, 5, 6]) {
    const template = JSON.parse(readFileSync(
      new URL(`../content/diagnostics/ru-${grade}-primary.json`, import.meta.url),
      'utf8',
    ));
    for (const slide of template.slides.filter((item) => !['intro', 'end'].includes(item.kind))) {
      assert.ok(Array.isArray(slide.competencyRefs) && slide.competencyRefs.length > 0,
        `${template.id}/${slide.id}: отсутствует competencyRefs`);
      for (const id of slide.competencyRefs) assert.ok(ids.has(id), `${template.id}/${slide.id}: неизвестная компетенция ${id}`);
      assert.equal(slide.competencyMappingStatus, 'candidate_needs_teacher_review');
      assert.ok(Array.isArray(slide.evidenceTypes) && slide.evidenceTypes.length > 0);
    }
  }
});


test('связи диагностик с темами учебного плана валидны и пробелы явно объяснены', () => {
  const crosswalk = JSON.parse(readFileSync(new URL('../content/diagnostics/curriculum-crosswalk.json', import.meta.url), 'utf8'));
  assert.equal(crosswalk.programmeId, 'ru-rf');
  for (const grade of [3, 4, 5, 6]) {
    const curriculum = JSON.parse(readFileSync(
      new URL(`../content/curriculum/grade-${String(grade).padStart(2, '0')}.json`, import.meta.url), 'utf8',
    ));
    const template = JSON.parse(readFileSync(
      new URL(`../content/diagnostics/ru-${grade}-primary.json`, import.meta.url), 'utf8',
    ));
    const gradeMap = crosswalk.grades[String(grade)];
    assert.equal(gradeMap.templateId, template.id);
    const slideIds = new Set(template.slides.filter((slide) => !['intro', 'end'].includes(slide.kind)).map((slide) => slide.id));
    for (const slideId of slideIds) {
      assert.ok(Object.hasOwn(gradeMap.links, slideId), `grade ${grade}: отсутствует запись для ${slideId}`);
      const links = gradeMap.links[slideId];
      if (links.length === 0) {
        assert.ok(gradeMap.unmapped?.[slideId], `grade ${grade}/${slideId}: пустая связь без объяснения`);
      }
      for (const link of links) {
        assert.ok(curriculum.topics.some((topic) => topic.n === link.topic),
          `grade ${grade}/${slideId}: неизвестная тема ${link.topic}`);
        assert.ok(['direct', 'partial'].includes(link.relation));
        assert.ok(typeof link.why === 'string' && link.why.length > 10);
      }
    }
  }
});

test('матрица покрытия диагностики охватывает классы 1–11 без ложных комплектов', () => {
  const coverage = JSON.parse(readFileSync(new URL('../content/diagnostics/grade-coverage.json', import.meta.url), 'utf8'));
  assert.equal(coverage.programmeId, 'ru-rf');
  assert.equal(coverage.grades.length, 11);
  assert.equal(coverage.summary.curriculumTopics, 144);
  for (const grade of coverage.grades) {
    const curriculum = JSON.parse(readFileSync(
      new URL(`../content/curriculum/grade-${String(grade.grade).padStart(2, '0')}.json`, import.meta.url), 'utf8',
    ));
    assert.equal(grade.topics, curriculum.topics.length, `grade ${grade.grade}: число тем изменилось — обнови матрицу`);
    if (grade.template) {
      assert.equal(grade.template, `ru-${grade.grade}-primary`);
      assert.ok([3, 4, 5, 6].includes(grade.grade));
    } else {
      assert.equal(grade.diagnosticStatus, 'no_template');
    }
  }
});
test('комплект по умолчанию выбирается по классу ученика', () => {
  const g4 = createStudent({ fullName: 'Автовыбор четвёртого', grade: 4 });
  const session = d.createSession(g4.id, {});
  assert.equal(session.template, 'ru-4-primary');
  assert.equal(d.teacherGet(session.id).student.grade, 4);
});

test('комплект другого класса нельзя назначить ученику', () => {
  const g3 = createStudent({ fullName: 'Несовпадение класса', grade: 3 });
  assert.throws(
    () => d.createSession(g3.id, { template: 'ru-4-primary' }),
    (error) => error.status === 400 && /не совпадает/.test(error.message),
  );
  assert.equal(d.listSessions(g3.id).length, 0);
});

test('если комплекта для класса нет, диагностика не подменяется третьим классом', () => {
  const g7 = createStudent({ fullName: 'Без комплекта', grade: 7 });
  assert.throws(
    () => d.createSession(g7.id, {}),
    (error) => error.status === 400 && /7 класса пока нет/.test(error.message)
      && error.details.availableGrades.includes(3)
      && !error.details.availableGrades.includes(7),
  );
  assert.equal(d.listSessions(g7.id).length, 0);
});

test('ученик не получает ключей', () => {
  const s = d.createSession(st.id, {});
  const v = JSON.stringify(d.studentView(s.token));
  for (const bad of ['"key"', 'expected', 'teacherNote', 'rubric', 'teacher_rubric', 'competencyRefs', 'competencyMappingStatus', 'evidenceTypes']) {
    assert.ok(!v.includes(bad), bad);
  }
});

test('автопроверка и итог', () => {
  const s = d.createSession(st.id, {}); // та же незавершённая сессия
  d.studentSync(s.token, { answers: { 's6.fam': 'B', 's12.gen': 'A', 's13.pref': ['A', 'B'], 's14.imp': 'B', 's9.ord': ['B', 'G', 'D', 'A', 'V'] } });
  const g = d.teacherGet(s.id);
  assert.equal(g.scores.s6.score, 3); assert.equal(g.scores.s12.score, 2); assert.equal(g.scores.s13.score, 2);
  assert.equal(g.scores.s14.score, 2); assert.equal(g.scores.s9.score, 2);
  d.studentSync(s.token, { answers: { 's13.pref': ['A', 'B', 'V'] } });
  assert.equal(d.teacherGet(s.id).scores.s13.score, 1, 'лишний выбор снижает балл');
});

test('чужие ключи и неверный токен отклоняются', () => {
  const s = d.createSession(st.id, {});
  d.studentSync(s.token, { answers: { 'nope.x': 'A', 's6.fam': 'A' } });
  assert.equal(d.teacherGet(s.id).state.answers['nope.x'], undefined);
  assert.throws(() => d.studentView('x'.repeat(20)));
});

test('устные баллы, статус «И», завершение и отдельное подтверждение маршрута', () => {
  const s = d.createSession(st.id, {});
  d.teacherUpdate(s.id, { eval: { s3: { oral: { q1: 2, q2: 1, q3: 0 }, status: 'С' }, s16: { status: 'И' }, s5: { errors: ['невнимательность', 'выдумка'] } } });
  const g = d.teacherGet(s.id);
  assert.equal(g.scores.s3.score, 3);
  assert.deepEqual(g.state.eval.s5.errors, ['невнимательность']);
  const f = d.finishSession(s.id, {});
  assert.equal(f.session.status, 'finished');
  assert.ok(f.session.diagnosticId);
  assert.equal(f.session.routeId, null, 'маршрут не создаётся при завершении диагностики');
  assert.throws(() => d.teacherUpdate(s.id, { follow: true }));
  assert.ok(d.protocolCsv(s.id).includes('ИТОГО'));
  const approved = d.createRouteFromDiagnostic(s.id);
  assert.ok(approved.session.routeId, 'маршрут создаётся после отдельного подтверждающего действия');
  assert.equal(d.createRouteFromDiagnostic(s.id).session.routeId, approved.session.routeId, 'повторный запрос не создаёт дубликат маршрута');
  const n = getDb().prepare('SELECT COUNT(*) c FROM diagnostics WHERE student_id = ?').get(st.id).c;
  assert.equal(n, 1);
});

test('4 класс: 130 баллов, направления совпадают с реестром', () => {
  const t = d.listTemplates().find((x) => x.id === 'ru-4-primary');
  assert.equal(t.max, 130);
  const g4 = createStudent({ fullName: 'Четвероклассник', grade: 4 });
  const s = d.createSession(g4.id, { template: 'ru-4-primary' });
  const sum = d.teacherGet(s.id).summary;
  assert.deepEqual(Object.fromEntries(sum.byArea.map((a) => [a.area, a.max])),
    { 'Чтение и понимание': 13, 'Письменная речь': 10, 'Орфография': 23, 'Морфология': 50, 'Морфемика': 5, 'Синтаксис и пунктуация': 18, 'Фонетика': 6, 'Лексика': 5 });
});

test('4 класс: текстовые ответы и запятые проверяются, диктант не уходит ученику', () => {
  const g4 = createStudent({ fullName: 'Ещё один', grade: 4 });
  const s = d.createSession(g4.id, { template: 'ru-4-primary' });
  d.studentSync(s.token, { answers: {
    's7.ed': { r1: 'Высокой', r2: 'е', r3: 'старый', r4: 'ого', r5: 'бросился', r6: 'пытается', r7: 'спрятатся', r8: 'слышишь', r9: 'боится' },
    's12.forms': { r9: 'бережешь', r1: 'защищаешь' },
    's18.c1': [2], 's18.c2': [1, 2], 's18.c3': [3] } });
  const g = d.teacherGet(s.id);
  assert.equal(g.scores.s7.score, 8, 'ё и регистр не важны, опечатка не засчитана');
  assert.equal(g.scores.s12.score, 2);
  assert.equal(g.scores.s18.auto.c1.score, 1); assert.equal(g.scores.s18.auto.c2.score, 0); assert.equal(g.scores.s18.auto.c3.score, 1);
  const v = JSON.stringify(d.studentView(s.token));
  assert.ok(!v.includes('Ранним утром охотник'), 'диктант виден ученику');
  assert.ok(!v.includes('Объясняет'), 'формулировки для учителя видны ученику');
  assert.ok(!v.includes('"key"'));
});

test('скан страницы: только где разрешено, ученик получает его', () => {
  const s = d.createSession(st.id, {});
  const jpg = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';
  assert.throws(() => d.teacherUpdate(s.id, { scan: { slideId: 's5', data: jpg } }));
  assert.throws(() => d.teacherUpdate(s.id, { scan: { slideId: 's2', data: 'data:text/html;base64,AAAA' } }));
  d.teacherUpdate(s.id, { scan: { slideId: 's2', data: jpg } });
  assert.equal(d.studentView(s.token).scans.s2, jpg);
  assert.equal(d.teacherGet(s.id).state.scans.s2, true, 'учителю в общем ответе не гоняем картинку');
});

test('5 класс: 150 баллов, автопроверка, диктант и ключи не уходят ученику', () => {
  const t = d.listTemplates().find((x) => x.id === 'ru-5-primary');
  assert.equal(t.max, 150);
  const g5 = createStudent({ fullName: 'Пятиклассник', grade: 5 });
  const s = d.createSession(g5.id, { template: 'ru-5-primary' });
  d.studentSync(s.token, { answers: {
    's14.hi': { r1: 'Шёпот', r2: 'черный', r3: 'цирк', r4: 'цыплёнок', r5: 'подъезд', r6: 'объявление', r7: 'вьюга', r8: 'семья' },
    's17.adj': ['a', 'c', 'd'], 's17.adj2': { r1: 'b', r2: 'a', r3: 'tv', r4: 'rod' },
    's16.noun': { r1: '0', r2: '1' } } });
  const g = d.teacherGet(s.id);
  assert.equal(g.scores.s14.score, 8);
  assert.equal(g.scores.s17.auto.adj.score, 1);
  assert.equal(g.scores.s17.auto.adj2.score, 3);
  assert.equal(g.scores.s16.score, 2);
  const v = JSON.stringify(d.studentView(s.token));
  assert.ok(!v.includes('На следующее утро ребята'), 'диктант виден ученику');
  assert.ok(!v.includes('Целевая'), 'критерии видны ученику');
});

test('6 класс: 131 основных и 19 дополнительных баллов, ступенчатая оценка, строгое множественное', () => {
  const t = d.listTemplates().find((x) => x.id === 'ru-6-primary');
  assert.equal(t.max, 131); assert.equal(t.extraMax, 19);
  const g6 = createStudent({ fullName: 'Шестиклассник', grade: 6 });
  const s = d.createSession(g6.id, { template: 'ru-6-primary' });
  d.studentSync(s.token, { answers: {
    's13.deg': { r1: 'Выше', r2: 'быстрее', r3: 'красивый' },
    's13.nn': { r1: 'кожаный', r2: 'серебряный', r3: 'ветреный', r4: 'стеклянная' },
    's8.g1': ['a', 'b'], 's8.g2': ['c', 'd'] } });
  const g = d.teacherGet(s.id);
  assert.equal(g.scores.s13.auto.deg.score, 1);
  assert.equal(g.scores.s13.auto.nn.score, 2);
  assert.equal(g.scores.s8.auto.g1.score, 1);
  assert.equal(g.scores.s8.auto.g2.score, 0);
  const v = JSON.stringify(d.studentView(s.token));
  assert.ok(!v.includes('Двадцать четыре школьника'));
  assert.ok(!v.includes('Целевая'));
});

test('запрос через туннель не считается локальным', async () => {
  const { isLoopback } = await import('../src/auth.js');
  const mk = (headers, addr = '127.0.0.1') => ({ socket: { remoteAddress: addr }, headers });
  assert.equal(isLoopback(mk({ host: 'localhost:4173' })), true);
  assert.equal(isLoopback(mk({ host: '127.0.0.1:4173' })), true);
  assert.equal(isLoopback(mk({ host: 'abc.trycloudflare.com', 'x-forwarded-for': '5.5.5.5' })), false);
  assert.equal(isLoopback(mk({ host: 'abc.lhr.life' })), false);
  assert.equal(isLoopback(mk({ host: 'localhost' }, '192.168.1.5')), false);
});

test('журнал действий пишет старт и завершение диагностики', () => {
  const st = createStudent({ fullName: 'Журнал', grade: 4 });
  const s = d.createSession(st.id, { template: 'ru-4-primary' });
  d.finishSession(s.id, {});
  const actions = d.listAudit(50).map((a) => a.action);
  assert.ok(actions.includes('diag.start') && actions.includes('diag.finish'));
});


test('множественный выбор не засчитывает дубликаты как разные ответы', () => {
  const partial = { type: 'multi', max: 3, key: ['a', 'b', 'c'] };
  assert.equal(scorePart(partial, ['a', 'b', 'c']), 3);
  assert.equal(scorePart(partial, ['a', 'a', 'b', 'c']), 2);
  assert.equal(scorePart(partial, ['a', 'a']), 0);

  const exact = { type: 'multi', max: 2, key: ['a', 'b'], exact: true };
  assert.equal(scorePart(exact, ['a', 'b']), 2);
  assert.equal(scorePart(exact, ['a', 'a']), 0);
  assert.equal(scorePart(exact, ['a', 'a', 'b']), 0);
  assert.equal(scorePart(exact, ['a']), 0);
});

test('профиль навыка требует двух независимых диагностических блоков', () => {
  const slide = (id, extra = false) => ({
    id, skill: 'Грамматика', extra,
    parts: [{ id: 'p', type: 'single', max: 1, key: 'yes' }],
  });
  const single = d.summarize({ slides: [slide('a')] }, {
    answers: { 'a.p': 'yes' },
  });
  assert.equal(single.bySkill[0].touchedSlides, 1);
  assert.equal(single.bySkill[0].evidenceCount, 1);
  assert.equal(single.bySkill[0].level, 'check');

  const repeated = d.summarize({ slides: [slide('a'), slide('b'), slide('c', true)] }, {
    answers: { 'a.p': 'yes', 'b.p': 'yes', 'c.p': 'no' },
  });
  assert.equal(repeated.max, 2);
  assert.equal(repeated.earned, 2);
  assert.equal(repeated.extraMax, 1);
  assert.equal(repeated.extraEarned, 0);
  assert.equal(repeated.bySkill[0].touchedSlides, 2);
  assert.equal(repeated.bySkill[0].level, 'stable');
});

test('частичный балл за порядок рассчитывается пропорционально длине ряда', () => {
  const part = { type: 'order', max: 2, key: ['a', 'b', 'c', 'd', 'e'] };
  assert.equal(scorePart(part, ['a', 'b', 'c', 'x', 'y']), 1);
  assert.equal(scorePart(part, ['a', 'b', 'c', 'd', 'e']), 2);
  assert.equal(scorePart(part, ['a', 'x', 'y', 'z', 'q']), 0);
});

test('ученик видит заданные ему вопросы, но не критерии и ожидаемые ответы', () => {
  const s = d.createSession(st.id, { template: 'ru-3-primary' });
  const view = d.studentView(s.token);
  const slide = view.slides.find((item) => item.id === 's3');
  assert.deepEqual(slide.oral.map((item) => item.q), [
    'Почему охотник влез на дерево?',
    'Как медведица купала медвежат?',
    'Как чувствовали себя медвежата после купания?',
  ]);
  const publicSlide = JSON.stringify(slide);
  assert.ok(!publicSlide.includes('Услышал громкий треск сучьев'));
  assert.ok(!publicSlide.includes('competencyRefs'));
  assert.ok(!publicSlide.includes('teacher_rubric'));
});

test('шаблоны 3–6 классов имеют уникальные ID и корректные ключи выбора', () => {
  for (const grade of [3, 4, 5, 6]) {
    const template = JSON.parse(readFileSync(
      new URL(`../content/diagnostics/ru-${grade}-primary.json`, import.meta.url), 'utf8',
    ));
    const slideIds = template.slides.map((slide) => slide.id);
    assert.equal(new Set(slideIds).size, slideIds.length, `grade ${grade}: повторяется ID слайда`);

    for (const slide of template.slides) {
      const partIds = (slide.parts ?? []).map((part) => part.id);
      assert.equal(new Set(partIds).size, partIds.length, `grade ${grade}/${slide.id}: повторяется ID задания`);
      for (const part of slide.parts ?? []) {
        assert.ok(Number.isInteger(part.max) && part.max >= 0, `grade ${grade}/${slide.id}/${part.id}: неверный максимум`);
        if (['single', 'multi'].includes(part.type) && part.options) {
          const ids = new Set(part.options.map((option) => typeof option === 'string' ? option : option.id));
          const keys = part.type === 'single' ? [part.key] : part.key;
          assert.ok(Array.isArray(keys) && keys.every((key) => ids.has(key)),
            `grade ${grade}/${slide.id}/${part.id}: ключ отсутствует среди вариантов`);
        }
        if (part.type === 'select') {
          for (const row of part.rows ?? []) {
            const ids = new Set((row.options ?? []).map((option) => typeof option === 'string' ? option : option.id));
            assert.ok(ids.has(row.key), `grade ${grade}/${slide.id}/${part.id}/${row.id}: ключ отсутствует среди вариантов`);
          }
        }
        if (part.type === 'text') {
          assert.ok((part.rows ?? []).length > 0);
          assert.ok(part.rows.every((row) => Array.isArray(row.key) && row.key.length > 0),
            `grade ${grade}/${slide.id}/${part.id}: у текстового поля нет допустимого ответа`);
        }
      }
      for (const oral of slide.oral ?? []) {
        assert.ok(typeof oral.q === 'string' && oral.q.length > 0, `grade ${grade}/${slide.id}: пустой критерий`);
        assert.ok(Number.isInteger(oral.max) && oral.max > 0,
          `grade ${grade}/${slide.id}/${oral.id}: нулевой критерий нужно хранить как заметку, не как балл`);
      }
    }
  }
});


test('предварительный маршрут нельзя создать до завершения диагностики', () => {
  const student = createStudent({ fullName: 'Маршрут до финиша', grade: 3 });
  const session = d.createSession(student.id, { template: 'ru-3-primary' });
  assert.throws(() => d.createRouteFromDiagnostic(session.id), /Сначала завершите диагностику/);
  assert.equal(d.teacherGet(session.id).session.routeId, null);
});


test('проект диагностики закрывает темы классов без шаблонов, не объявляя шаблоны готовыми', () => {
  const blueprint = JSON.parse(readFileSync(
    new URL('../content/diagnostics/grade-gap-design-blueprint.json', import.meta.url), 'utf8',
  ));
  const registry = JSON.parse(readFileSync(
    new URL('../content/diagnostics/competencies.json', import.meta.url), 'utf8',
  ));
  const ids = new Set(registry.competencies.map((item) => item.id));
  const expected = { 1: 7, 2: 12, 7: 18, 8: 15, 9: 14, 10: 12, 11: 15 };
  assert.equal(blueprint.scope.topics, 93);
  assert.equal(blueprint.scope.currentRealTemplates, 0);
  for (const [gradeText, count] of Object.entries(expected)) {
    const grade = Number(gradeText);
    const plan = blueprint.grades[gradeText];
    const curriculum = JSON.parse(readFileSync(
      new URL(`../content/curriculum/grade-${String(grade).padStart(2, '0')}.json`, import.meta.url), 'utf8',
    ));
    assert.equal(plan.status, 'design_blueprint_only_no_diagnostic_template');
    assert.equal(plan.topics.length, count);
    assert.equal(plan.topicCount, curriculum.topics.length);
    for (const topic of plan.topics) {
      assert.ok(curriculum.topics.some((item) => item.n === topic.topicRef && item.title === topic.title));
      assert.ok(topic.competencyRefs.length > 0);
      for (const competency of topic.competencyRefs) assert.ok(ids.has(competency), `grade ${grade}/topic ${topic.topicRef}: ${competency}`);
      assert.ok(topic.evidenceTypes.length > 0);
      assert.ok(topic.assessmentApproach.length > 20);
    }
  }
});
