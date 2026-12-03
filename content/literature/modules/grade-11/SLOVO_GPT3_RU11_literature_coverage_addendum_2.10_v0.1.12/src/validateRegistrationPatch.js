import patch from '../data/registration-patch.json' with { type: 'json' };

export function validateBulgakovRegistrationPatch(value = patch) {
  const errors = [];
  const module = value?.module ?? {};
  const totals = value?.expectedTotalsAfterPatch ?? {};
  if (value?.operation !== 'ADD_CONTENT_SPECIFIC_MODULE') errors.push('patch operation must add one content-specific module');
  if (value?.contentCode !== '2.10') errors.push('content code 2.10 is required');
  if (module?.hours !== 4) errors.push('Bulgakov element must keep four thematic hours');
  if (module?.selectionRule !== 'ONE_NOVEL_ONLY') errors.push('selection must require exactly one novel');
  if (module?.bothNovelsRequired !== false) errors.push('both novels must not be required');
  if (!Array.isArray(module?.novelOptions) || module.novelOptions.length !== 2) errors.push('both permitted options must be listed');
  if (module?.coreLessonNumbers?.join(',') !== '49,50,51,52') errors.push('core lessons must be 49–52');
  if (module?.relatedSpeechLesson?.lesson !== 53 || module?.relatedSpeechLesson?.countedInThematicHours !== false) errors.push('lesson 53 must remain outside the four thematic hours');
  if (!module?.id?.startsWith('PROPOSED.')) errors.push('module ID must remain provisional');
  if (module?.status !== 'REGISTERED_DRAFT_IN_REVIEW') errors.push('module must remain a registered draft in review');
  if (totals?.contentElements !== 34 || totals?.plannedContentHours !== 83 || totals?.crossSectionHours !== 19 || totals?.annualHours !== 102) errors.push('annual normative totals must remain 34 elements and 102 hours');
  if (totals?.registeredDraftContentSpecificModules !== 16 || totals?.completedContentSpecificModules !== 0 || totals?.unregisteredContentSpecificModules !== 18) errors.push('post-patch module counts must be 16 drafts, 0 completed, 18 without dedicated packages');
  if (value?.approvalStatus !== 'NOT_VERIFIED_NOT_APPROVED_NOT_INTEGRATED') errors.push('patch must not imply approval or integration');
  if (!/^id:[A-Za-z0-9_-]+$/.test(module?.fileId ?? '')) errors.push('Dropbox file ID is required');
  if (!/^[a-f0-9]{64}$/.test(module?.dropboxContentHash ?? '')) errors.push('Dropbox content hash is required');
  return { valid: errors.length === 0, errors };
}
