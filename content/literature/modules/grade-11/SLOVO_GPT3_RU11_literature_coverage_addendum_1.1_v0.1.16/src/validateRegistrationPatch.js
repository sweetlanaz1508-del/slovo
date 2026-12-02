import patch from '../data/registration-patch.json' with { type: 'json' };
export function validateKuprinRegistrationPatch(value = patch) {
 const errors=[]; const m=value?.module??{}; const totals=value?.expectedTotalsAfterPatchSequence??{}; const prior=value?.requiredPriorPatches??[];
 if(value?.operation!=='ADD_CONTENT_SPECIFIC_MODULE') errors.push('operation must add a content-specific module');
 if(value?.contentCode!=='1.1') errors.push('content code 1.1 is required');
 if(m?.hours!==2 || m?.coreDurationMinutes!==120) errors.push('module must keep two hours / 120 minutes');
 if(m?.selectionRule!=='ONE_WORK_BY_CHOICE' || m?.examplesAreClosedList!==false) errors.push('exactly one selected work and an open examples list are required');
 if(m?.planningPrintedPage!==53 || m?.codifierPrintedPage!==123 || m?.lessonPlanPrintedPage!==108) errors.push('official page trace mismatch');
 if(JSON.stringify(m?.coreLessonNumbers)!==JSON.stringify([1,2])) errors.push('official lessons 1 and 2 are required');
 if(m?.primaryPilotWork!=='Олеся' || m?.alternativePilotWork!=='Гранатовый браслет') errors.push('the two selection routes must be distinguished');
 if(prior.length!==4 || prior.map(x=>x.contentCode).join(',')!=='2.10,2.11,2.12,2.13') errors.push('the prior 2.10–2.13 patch sequence must be retained');
 if(totals?.contentElements!==34 || totals?.plannedContentHours!==83 || totals?.crossSectionHours!==19 || totals?.annualHours!==102) errors.push('annual normative totals must remain unchanged');
 if(totals?.registeredDraftContentSpecificModules!==20 || totals?.completedContentSpecificModules!==0 || totals?.unregisteredContentSpecificModules!==14) errors.push('expected post-patch module counts mismatch');
 if(value?.approvalStatus!=='NOT_VERIFIED_NOT_APPROVED_NOT_INTEGRATED') errors.push('approval state must not be overstated');
 if(value?.patchKind!=='REGISTRATION_DELTA_NOT_FULL_INDEX_REBUILD') errors.push('patch must be marked as a delta, not a full rebuild');
 if(!/^id:[A-Za-z0-9_-]+$/.test(m?.fileId??'')) errors.push('module Dropbox file ID is required');
 if(!/^[a-f0-9]{64}$/.test(m?.dropboxContentHash??'')) errors.push('module Dropbox content hash is required');
 if(!Number.isInteger(m?.size) || m.size<=0) errors.push('module file size is required');
 for(const p of prior){ if(!/^id:[A-Za-z0-9_-]+$/.test(p.fileId??'')) errors.push(`prior patch ${p.contentCode} file ID missing`); if(!/^[a-f0-9]{64}$/.test(p.dropboxContentHash??'')) errors.push(`prior patch ${p.contentCode} hash missing`); }
 return {valid:errors.length===0,errors};
}
