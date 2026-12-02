import patch from '../data/registration-patch.json' with { type: 'json' };

export function validateWartimeProseRegistrationPatch(value = patch) {
  const errors = [];
  const m = value?.module ?? {};
  const totals = value?.expectedTotalsAfterPatchSequence ?? {};
  const conflict = m?.sourceConflict ?? {};
  const prior = value?.requiredPriorPatches ?? [];
  const works = m?.pilotWorks ?? [];
  if (value?.operation !== 'ADD_CONTENT_SPECIFIC_MODULE') errors.push('patch must add one content-specific module');
  if (value?.contentCode !== '2.13') errors.push('content code 2.13 is required');
  if (m?.hours !== 3) errors.push('element 2.13 must remain three hours');
  if (m?.selectionRule !== 'ONE_WORK_EACH_FROM_AT_LEAST_THREE_DIFFERENT_WRITERS') errors.push('selection must require one work from each of at least three writers');
  if (m?.minimumDistinctWriters !== 3 || m?.minimumWorks !== 3) errors.push('conservative three-writer minimum is required');
  if (m?.examplesAreClosedList !== false) errors.push('examples must remain open');
  if (conflict?.status !== 'CONFLICT_IN_OFFICIAL_FWP' || conflict?.thematicPlanMinimumWriters !== 3 || conflict?.codifierMinimumWriters !== 2 || conflict?.implementationUntilClarification !== 3) errors.push('official 3-vs-2 author-count conflict must be preserved');
  if (new Set(works.map((x) => x.author)).size < 3 || works.length < 3) errors.push('pilot must show three distinct writers');
  if (m?.coreLessonNumbers?.join(',') !== '59,60,61' || m?.coreDurationMinutes !== 180) errors.push('core lessons 59–61 must total three hours');
  if (m?.completePriorReadingExpected !== true || m?.classroomExcerptsReplaceFullReading !== false) errors.push('full prior reading must not be replaced by classroom excerpts');
  if (m?.numericPageOrExcerptMinimum !== null) errors.push('no fictional page/excerpt minimum may be imposed');
  if (m?.lieutenantProseIsUniversalLabel !== false) errors.push('lieutenant prose must not be a universal label');
  if (!m?.id?.startsWith('PROPOSED.')) errors.push('candidate ID must remain provisional');
  if (m?.status !== 'REGISTERED_DRAFT_IN_REVIEW') errors.push('module must remain a registered draft in review');
  if (prior.length !== 3 || prior.map((x) => x.contentCode).join(',') !== '2.10,2.11,2.12') errors.push('patch sequence must depend on 2.10, 2.11 and 2.12 deltas');
  if (totals?.contentElements !== 34 || totals?.plannedContentHours !== 83 || totals?.crossSectionHours !== 19 || totals?.annualHours !== 102) errors.push('annual normative totals must remain 34 elements and 102 hours');
  if (totals?.registeredDraftContentSpecificModules !== 19 || totals?.completedContentSpecificModules !== 0 || totals?.unregisteredContentSpecificModules !== 15) errors.push('post-patch counts must be 19 drafts, 0 completed, 15 without dedicated packages');
  if (value?.approvalStatus !== 'NOT_VERIFIED_NOT_APPROVED_NOT_INTEGRATED') errors.push('patch must not imply verification, approval or integration');
  if (value?.patchKind !== 'REGISTRATION_DELTA_NOT_FULL_INDEX_REBUILD') errors.push('patch must be explicitly identified as a delta');
  if (!/^id:[A-Za-z0-9_-]+$/.test(m?.fileId ?? '')) errors.push('Dropbox file ID is required');
  if (!/^[a-f0-9]{64}$/.test(m?.dropboxContentHash ?? '')) errors.push('Dropbox content hash is required');
  return { valid: errors.length === 0, errors };
}
