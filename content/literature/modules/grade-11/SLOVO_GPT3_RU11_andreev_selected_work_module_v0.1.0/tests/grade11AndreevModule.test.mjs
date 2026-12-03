import test from 'node:test';
import assert from 'node:assert/strict';
import { grade11AndreevModule as module, validateGrade11AndreevModule as validate } from '../src/grade11AndreevModule.js';

test('targets grade 11 basic literature element 1.2',()=>{assert.equal(module.manifest.grade,11);assert.equal(module.manifest.subject,'literature');assert.equal(module.normativeBasis.planning.code,'1.2');assert.equal(module.normativeBasis.codifier.code,'1.2');});
test('preserves two-hour one-work selection',()=>{assert.equal(module.manifest.durationHours,2);assert.equal(module.manifest.selectionRule,'ONE_WORK_BY_CHOICE');assert.equal(module.manifest.examplesAreClosedList,false);assert.equal(module.manifest.pilotRoute.bothRequired,false);});
test('keeps primary and alternative work routes separate',()=>{assert.equal(module.manifest.pilotRoute.primary,'Большой шлем');assert.equal(module.manifest.pilotRoute.alternative,'Иуда Искариот');});
test('preserves official lesson mapping 3 and 4',()=>{assert.deepEqual(module.normativeBasis.lessonPlan.lessonNumbers,[3,4]);assert.match(module.normativeBasis.lessonPlan.lesson4,/Большой шлем/);});
test('contains twenty complete numbered methodical fields',()=>{assert.equal(module.module.fields.length,20);assert.deepEqual(module.module.fields.map(f=>f.number),Array.from({length:20},(_,i)=>i+1));assert.ok(module.module.fields.every(f=>f.name.trim()&&f.content.trim()));});
test('contains two complete one-hour lesson plans',()=>{assert.equal(module.lessons.length,2);for(const lesson of module.lessons){assert.equal(lesson.durationMinutes,60);assert.equal(lesson.phases.reduce((a,p)=>a+p.minutes,0),60);}});
test('contains six diagnostics with evidence and scoring',()=>{assert.equal(module.diagnostics.length,6);assert.ok(module.diagnostics.every(d=>d.id&&d.prompt&&d.evidence.length>=2&&d.scoring.length>=2));});
test('keeps assessment rubric explicitly authorial, not official',()=>{assert.equal(module.rubric.dimensions.length,6);assert.match(module.rubric.scale,/not an official/);});
test('does not impose a single interpretation of Judas or Big Helmet',()=>{const txt=JSON.stringify(module).toLowerCase();assert.match(txt,/альтернатив/);assert.match(txt,/единственн/);});
test('contains scholarly source routes for each pilot alternative',()=>{assert.ok(module.sourceAudit.some(s=>s.doi==='10.31425/0042-8795-2023-2-72-85'));assert.ok(module.sourceAudit.some(s=>s.doi==='10.31802/WI.2024.10.1.001'));});
test('module validator accepts canonical package',()=>{assert.deepEqual(validate(),{valid:true,errors:[]});});
test('does not claim verification or integration',()=>{assert.equal(module.manifest.status,'DRAFT / IN_REVIEW');assert.equal(module.manifest.integrationStatus,'NOT_INTEGRATED');assert.ok(module.manifest.skillIds.every(x=>x.startsWith('PROPOSED.')||['LIT.INFERENCE.JUSTIFY','LIT.EVIDENCE.EXPLAIN','META.SOURCE.CORROBORATE'].includes(x)));});
