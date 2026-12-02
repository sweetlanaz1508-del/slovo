import patch from '../data/registration-patch.json' with { type: 'json' };

export function validateTvardovskyRegistrationPatch(value = patch) {
  const errors = [];
  const module = value?.module ?? {};
  const totals = value?.expectedTotalsAfterPatchSequence ?? {};
  if (value?.operation !== 'ADD_CONTENT_SPECIFIC_MODULE') errors.push('patch operation must add one content-specific module');
  if (value?.contentCode !== '2.12') errors.push('content code 2.12 is required');
  if (module?.hours !== 3) errors.push('Tvardovsky element must keep three thematic hours');
  if (module?.minimumPoems !== 3 || module?.selectionRule !== 'AT_LEAST_THREE_POEMS') errors.push('minimum is at least three selected poems');
  if (module?.examplesAreClosedList !== false) errors.push('illustrative titles must remain an open list');
  if (module?.allPoemsMustBeMemorized !== false) errors.push('all selected poems must not be required to be memorized');
  if (module?.coreLessonNumbers?.join(',') !== '56,57,58' || module?.coreDurationMinutes !== 180) errors.push('lessons 56–58 must account for exactly 180 minutes');
  if (!module?.id?.startsWith('PROPOSED.')) errors.push('module ID must remain provisional');
  if (module?.status !== 'REGISTERED_DRAFT_IN_REVIEW') errors.push('module must remain a registered draft in review');
  if (!module?.cycleCountingRule?.includes('text-by-text verification')) errors.push('cycle-based counting caution is required');
  if (totals?.contentElements !== 34 || totals?.plannedContentHours !== 83 || totals?.crossSectionHours !== 19 || totals?.annualHours !== 102) errors.push('annual normative totals must remain 34 elements and 102 hours');
  if (totals?.registeredDraftContentSpecificModules !== 18 || totals?.completedContentSpecificModules !== 0 || totals?.unregisteredContentSpecificModules !== 16) errors.push('post-sequence totals must be 18 drafts, 0 complete and 16 without a dedicated package');
  if (value?.patchKind !== 'REGISTRATION_DELTA_NOT_FULL_INDEX_REBUILD') errors.push('the patch must not claim to be a full index rebuild');
  if (value?.approvalStatus !== 'NOT_VERIFIED_NOT_APPROVED_NOT_INTEGRATED') errors.push('patch must not imply approval or integration');
  if (!/^id:[A-Za-z0-9_-]+$/.test(module?.fileId ?? '')) errors.push('Dropbox file ID is required');
  if (!/^[a-f0-9]{64}$/.test(module?.dropboxContentHash ?? '')) errors.push('Dropbox content hash is required');
  if (!Array.isArray(value?.requiredPriorPatches) || value.requiredPriorPatches.map((x) => x.contentCode).join(',') !== '2.10,2.11') errors.push('Bulgakov 2.10 and Platonov 2.11 patches must be applied first');
  return { valid: errors.length === 0, errors };
}

export default validateTvardovskyRegistrationPatch;
