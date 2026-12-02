import test from 'node:test';
import assert from 'node:assert/strict';
import { grade11KuprinModule as module, validateGrade11KuprinModule } from '../src/grade11KuprinModule.js';

test('targets grade 11 basic literature and FWP element 1.1', () => {
  assert.equal(module.manifest.grade, 11);
  assert.equal(module.manifest.subject, 'literature');
  assert.equal(module.manifest.level, 'basic');
  assert.equal(module.manifest.contentCode, '1.1');
});

test('preserves two-hour requirement and one selected work', () => {
  assert.equal(module.manifest.durationHours, 2);
  assert.equal(module.manifest.durationMinutes, 120);
  assert.equal(module.manifest.normativeSelection.works, 1);
  assert.equal(module.manifest.normativeSelection.closedList, false);
});

test('keeps planning and codifier traces separate even though both codes are 1.1', () => {
  assert.equal(module.normativeBasis.planning.code, '1.1');
  assert.equal(module.normativeBasis.planning.printedPage, 53);
  assert.equal(module.normativeBasis.codifier.code, '1.1');
  assert.equal(module.normativeBasis.codifier.printedPage, 123);
  assert.notEqual(module.normativeBasis.planning, module.normativeBasis.codifier);
});

test('records official lesson plan pages and the specific Olesya focus of lesson two', () => {
  assert.equal(module.normativeBasis.lessonPlan.printedPage, 108);
  assert.deepEqual(module.normativeBasis.lessonPlan.lessons.map(x => x.number), [1,2]);
  assert.match(module.normativeBasis.lessonPlan.lessons[1].title, /«Олеся»/);
  assert.equal(module.normativeBasis.lessonPlan.lessons[1].core, true);
});

test('Olesya is a primary pilot and Garnet Bracelet an alternative, not a second required work', () => {
  assert.equal(module.module.selectionRoutes.find(x=>x.work==='Олеся').role, 'PRIMARY_PILOT_ROUTE');
  assert.equal(module.module.selectionRoutes.find(x=>x.work==='Гранатовый браслет').role, 'ALTERNATIVE_SELECTION_ROUTE');
  assert.equal(module.manifest.normativeSelection.works, 1);
});

test('contains all twenty numbered methodic fields exactly once', () => {
  const numbers = module.module.fields.map(x=>x.number);
  assert.equal(numbers.length,20);
  assert.deepEqual(numbers,Array.from({length:20},(_,i)=>i+1));
  assert.ok(module.module.fields.every(x=>x.name.trim() && x.content.trim()));
});

test('contains two 60-minute lessons with phase totals reconciled', () => {
  assert.deepEqual(module.module.lessons.map(x=>x.durationMinutes),[60,60]);
  for(const lesson of module.module.lessons){
    assert.equal(lesson.phases.reduce((sum,p)=>sum+p.minutes,0),60);
    assert.equal(lesson.officialLesson,lesson.number);
  }
});

test('contains six unique diagnostic probes with evidence and scoring', () => {
  assert.equal(module.diagnostics.length,6);
  assert.equal(new Set(module.diagnostics.map(x=>x.id)).size,6);
  for(const item of module.diagnostics){
    assert.ok(item.prompt.length>30);
    assert.ok(item.evidence.length>=2);
    assert.ok(item.scoring.length>=2);
  }
});

test('provisional skill IDs remain provisional and stable shared IDs are explicit', () => {
  assert.ok(module.manifest.skillIds.some(x=>x.startsWith('PROPOSED.')));
  assert.ok(module.manifest.skillIds.includes('LIT.INFERENCE.JUSTIFY'));
  assert.ok(module.manifest.skillIds.includes('LIT.EVIDENCE.EXPLAIN'));
  assert.ok(module.manifest.skillIds.includes('META.SOURCE.CORROBORATE'));
});

test('rubric has six independent dimensions and four levels each', () => {
  assert.equal(module.rubric.dimensions.length,6);
  for(const d of module.rubric.dimensions) assert.equal(d.levels.length,4);
  assert.match(module.rubric.scale,/авторская шкала SLOVO/);
});

test('module distinguishes the normative 250-word essay boundary from short diagnostics', () => {
  const field=module.module.fields.find(x=>x.number===15).content;
  assert.match(field,/не обязан иметь 250 слов/);
  assert.match(field,/соответствующему курсовому результату 12/);
});

test('does not impose one interpretive answer or reduce Olesya to a stereotype', () => {
  const route=module.module.selectionRoutes.find(x=>x.work==='Олеся');
  assert.match(route.caution,/не редуцировать/i);
  assert.match(module.module.fields.find(x=>x.number===12).content,/Не объявлять единственную трактовку обязательной/);
});

test('Garnet Bracelet route addresses consent and avoids romanticising boundary violations', () => {
  const route=module.module.selectionRoutes.find(x=>x.work==='Гранатовый браслет');
  assert.match(route.caution,/не романтизировать/);
});

test('no complete protected works or long quotations are embedded', () => {
  assert.match(module.rightsAndSources.copyright,/No complete works/);
  assert.ok(module.rightsAndSources.sources.some(x=>x.type==='official_normative'));
});

test('validator accepts the canonical module', () => {
  assert.deepEqual(validateGrade11KuprinModule(),{valid:true,errors:[]});
});

test('validator rejects incorrect hours, wrong code and missing methodic field', () => {
  const broken=structuredClone(module);
  broken.manifest.durationHours=3;
  broken.normativeBasis.codifier.code='1.2';
  broken.module.fields=broken.module.fields.filter(x=>x.number!==20);
  const result=validateGrade11KuprinModule(broken);
  assert.equal(result.valid,false);
  assert.ok(result.errors.some(x=>x.includes('two hours')));
  assert.ok(result.errors.some(x=>x.includes('codifier')));
  assert.ok(result.errors.some(x=>x.includes('twenty')));
});

test('validator rejects a closed list of examples', () => {
  const broken=structuredClone(module);
  broken.manifest.normativeSelection.closedList=true;
  assert.equal(validateGrade11KuprinModule(broken).valid,false);
});

test('validator rejects an inflated lesson duration', () => {
  const broken=structuredClone(module);
  broken.module.lessons[0].phases[0].minutes+=5;
  assert.equal(validateGrade11KuprinModule(broken).valid,false);
});
