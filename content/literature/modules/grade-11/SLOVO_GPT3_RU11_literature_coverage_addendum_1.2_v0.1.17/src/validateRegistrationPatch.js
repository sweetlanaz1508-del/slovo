import patch from '../data/registration-patch.json' with { type: 'json' };
export function validateAndreevRegistrationPatch(value=patch){
 const e=[]; const m=value?.module??{}; const prior=value?.requiredPriorPatches??[]; const t=value?.expectedTotalsAfterPatchSequence??{};
 if(value?.operation!=='ADD_CONTENT_SPECIFIC_MODULE') e.push('operation must add a content-specific module');
 if(value?.contentCode!=='1.2') e.push('content code 1.2 required');
 if(m?.hours!==2 || m?.minimumWorks!==1 || m?.selectionRule!=='ONE_WORK_BY_CHOICE') e.push('two-hour one-work selection required');
 if(m?.examplesAreClosedList!==false || m?.pilotWorks?.bothRequired!==false) e.push('examples remain open and both works are not mandatory');
 if(m?.pilotWorks?.primary!=='Большой шлем' || m?.pilotWorks?.alternative!=='Иуда Искариот') e.push('pilot routes mismatch');
 if(m?.coreDurationMinutes!==120 || m?.coreLessonNumbers?.join(',')!=='3,4') e.push('lessons 3 and 4 must equal 120 minutes');
 if(m?.normativeTraceability?.planningCode!=='1.2' || m?.normativeTraceability?.codifierCode!=='1.2') e.push('planning and codifier codes must both be 1.2 and distinct fields');
 if(prior.length!==5 || prior.map(x=>x.contentCode).join(',')!=='2.10,2.11,2.12,2.13,1.1') e.push('five required prior patches must be sequenced 2.10,2.11,2.12,2.13,1.1');
 if(t?.contentElements!==34 || t?.plannedContentHours!==83 || t?.crossSectionHours!==19 || t?.annualHours!==102) e.push('annual normative balance mismatch');
 if(t?.registeredDraftContentSpecificModules!==21 || t?.completedContentSpecificModules!==0 || t?.unregisteredContentSpecificModules!==13) e.push('expected coverage totals mismatch');
 if(value?.approvalStatus!=='NOT_VERIFIED_NOT_APPROVED_NOT_INTEGRATED' || value?.patchKind!=='REGISTRATION_DELTA_NOT_FULL_INDEX_REBUILD') e.push('patch must remain a draft delta');
 if(!/^id:[A-Za-z0-9_-]+$/.test(m?.fileId??'') || !/^[a-f0-9]{64}$/.test(m?.dropboxContentHash??'') || !m?.size) e.push('module Dropbox provenance incomplete');
 if(prior.some(x=>!/^id:[A-Za-z0-9_-]+$/.test(x.fileId??'') || !/^[a-f0-9]{64}$/.test(x.dropboxContentHash??''))) e.push('prior patch provenance incomplete');
 return {valid:e.length===0,errors:e};
}
