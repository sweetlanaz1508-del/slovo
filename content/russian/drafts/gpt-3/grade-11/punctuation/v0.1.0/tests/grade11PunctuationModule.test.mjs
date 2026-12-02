import test from 'node:test';
import assert from 'node:assert/strict';
import {grade11PunctuationModule as module,validateGrade11PunctuationModule} from '../src/grade11PunctuationModule.js';
const result=validateGrade11PunctuationModule();

test('targets grade 11 basic-level Russian language and remains draft',()=>{assert.equal(module.manifest.grade,11);assert.equal(module.manifest.subject,'russian_language');assert.equal(module.manifest.level,'basic');assert.equal(module.manifest.status,'DRAFT / IN_REVIEW');assert.match(module.manifest.moduleId,/^PROPOSED\./);});
test('contains exactly 20 complete methodical fields',()=>{assert.equal(module.module.fields.length,20);assert.deepEqual(module.module.fields.map(x=>x.number),Array.from({length:20},(_,i)=>i+1));assert.ok(module.module.fields.every(x=>x.name&&x.content));});
test('preserves nine thematic plan items and 17 hours',()=>{assert.deepEqual(module.manifest.thematicPlanCodes,['3.1','3.2','3.3','3.4','3.5','3.6','3.7','3.8','3.9']);assert.equal(module.normativeBasis.thematicPlanning.length,9);assert.equal(module.normativeBasis.thematicPlanning.reduce((s,x)=>s+x.hours,0),17);});
test('keeps result codes 2.2.1–2.2.3 distinct from 12 content elements',()=>{assert.deepEqual(module.manifest.subjectResultCodes,['2.2.1','2.2.2','2.2.3']);assert.equal(module.normativeBasis.contentElements.length,12);assert.match(module.normativeBasis.boundary,/separate school-FWP layers/);});
test('all 12 content elements have diagnostic coverage',()=>{const mapped=new Set(module.diagnostics.flatMap(x=>x.contentCodes));for(const c of module.manifest.contentElementCodes)assert.ok(mapped.has(c),`missing ${c}`);});
test('all six diagnostics include result and content code mapping plus evidence',()=>{assert.equal(module.diagnostics.length,6);assert.ok(module.diagnostics.every(x=>x.id&&x.action&&x.evidence&&x.resultCodes.length&&x.contentCodes.length));});
test('reference protocol captures edition, rule location and conclusion',()=>{for(const f of ['referenceTitleAndEdition','ruleSectionOrEntry','ruleConditions','learnerConclusion'])assert.ok(module.referenceProtocol.fields.includes(f));});
test('assessment is split into six dimensions and does not invent federal cut score',()=>{assert.equal(module.assessment.dimensions.length,6);assert.match(module.assessment.threshold,/No fixed federal percentage/);});
test('transfer uses a new unmarked text',()=>{assert.ok(module.transfer.evidence.includes('new text not used in practice'));assert.match(module.transfer.rule,/no pre-marked/);});
test('validator accepts complete module',()=>{assert.equal(result.valid,true,result.errors.join('; '));assert.equal(result.fieldCount,20);assert.equal(result.planHours,17);assert.equal(result.diagnosticCount,6);});
test('validator rejects wrong annual hour count',()=>{const bad=structuredClone(module);bad.manifest.hours=16;assert.equal(validateGrade11PunctuationModule(bad).valid,false);});
test('validator rejects missing content mapping',()=>{const bad=structuredClone(module);bad.diagnostics[5].contentCodes=[];assert.equal(validateGrade11PunctuationModule(bad).valid,false);});
test('validator rejects premature verified status',()=>{const bad=structuredClone(module);bad.manifest.status='VERIFIED';assert.equal(validateGrade11PunctuationModule(bad).valid,false);});
