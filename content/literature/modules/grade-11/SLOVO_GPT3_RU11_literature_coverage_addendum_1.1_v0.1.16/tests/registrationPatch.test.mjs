import test from 'node:test';
import assert from 'node:assert/strict';
import patch from '../data/registration-patch.json' with { type: 'json' };
import { validateKuprinRegistrationPatch as validate } from '../src/validateRegistrationPatch.js';

test('registers Kuprin as content element 1.1, not as a generic prose module',()=>{
 assert.equal(patch.operation,'ADD_CONTENT_SPECIFIC_MODULE');
 assert.equal(patch.contentCode,'1.1');
 assert.equal(patch.module.id,'PROPOSED.LIT11.KUPRIN.SELECTED_PROSE_WORK');
});
test('preserves one selected work and two thematic hours',()=>{
 assert.equal(patch.module.selectionRule,'ONE_WORK_BY_CHOICE');
 assert.equal(patch.module.examplesAreClosedList,false);
 assert.equal(patch.module.hours,2);
 assert.equal(patch.module.coreDurationMinutes,120);
});
test('keeps planning, codifier and lesson plan page references separate',()=>{
 assert.equal(patch.module.planningPrintedPage,53);
 assert.equal(patch.module.codifierPrintedPage,123);
 assert.equal(patch.module.lessonPlanPrintedPage,108);
 assert.deepEqual(patch.module.coreLessonNumbers,[1,2]);
});
test('does not count the selected example works as two required texts',()=>{
 assert.equal(patch.module.primaryPilotWork,'Олеся');
 assert.equal(patch.module.alternativePilotWork,'Гранатовый браслет');
 assert.equal(patch.module.examplesAreClosedList,false);
});
test('requires the earlier addenda 2.10 through 2.13 in sequence',()=>{
 assert.deepEqual(patch.requiredPriorPatches.map(x=>x.contentCode),['2.10','2.11','2.12','2.13']);
});
test('preserves annual totals and reports twenty draft packages, zero completed',()=>{
 assert.equal(patch.expectedTotalsAfterPatchSequence.contentElements,34);
 assert.equal(patch.expectedTotalsAfterPatchSequence.plannedContentHours,83);
 assert.equal(patch.expectedTotalsAfterPatchSequence.crossSectionHours,19);
 assert.equal(patch.expectedTotalsAfterPatchSequence.annualHours,102);
 assert.equal(patch.expectedTotalsAfterPatchSequence.registeredDraftContentSpecificModules,20);
 assert.equal(patch.expectedTotalsAfterPatchSequence.completedContentSpecificModules,0);
 assert.equal(patch.expectedTotalsAfterPatchSequence.unregisteredContentSpecificModules,14);
});
test('contains Dropbox provenance and does not imply approval',()=>{
 assert.match(patch.module.fileId,/^id:/);
 assert.match(patch.module.dropboxContentHash,/^[a-f0-9]{64}$/);
 assert.equal(patch.approvalStatus,'NOT_VERIFIED_NOT_APPROVED_NOT_INTEGRATED');
});
test('canonical patch validates',()=>assert.deepEqual(validate(),{valid:true,errors:[]}));
test('validator rejects three hours or a closed example list',()=>{
 const invalid=structuredClone(patch); invalid.module.hours=3; invalid.module.examplesAreClosedList=true;
 assert.equal(validate(invalid).valid,false);
});
test('validator refuses to promote draft to approved',()=>{
 const invalid=structuredClone(patch); invalid.approvalStatus='APPROVED';
 assert.equal(validate(invalid).valid,false);
});
