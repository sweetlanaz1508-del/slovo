import patch from '../data/registration-patch.json' with { type: 'json' };

export function validatePlatonovRegistrationPatch(value = patch) {
  const errors = [];
  const module = value?.module ?? {};
  const totals = value?.expectedTotalsAfterPatch ?? {};
  if (value?.operation !== 'ADD_CONTENT_SPECIFIC_MODULE') errors.push('patch operation must add one content-specific module');
  if (value?.contentCode !== '2.11') errors.push('content code 2.11 is required');
  if (module?.hours !== 2) errors.push('Platonov element must keep two thematic hours');
  if (module?.selectionRule !== 'ONE_WORK_ONLY') errors.push('exactly one selected work must be required');
  if (module?.requiredWorkCount !== 1 || module?.bothNamedWorksRequired !== false) errors.push('the package must not require multiple works');
  if (!Array.isArray(module?.workOptions) || module.workOptions.length < 3 || module.examplesAreClosedList !== false) errors.push('Platonov options must remain open');
  if (module?.numericPageOrChapterMinimum !== null) errors.push('no numeric page/chapter minimum may be invented');
  if (module?.coreLessonNumbers?.join(',') !== '54,55' || module?.coreMinutes !== 120) errors.push('core lessons 54–55 must account for 120 minutes');
  if (!module?.id?.startsWith('PROPOSED.')) errors.push('module ID must remain provisional');
  if (module?.status !== 'REGISTERED_DRAFT_IN_REVIEW') errors.push('module must remain a registered draft in review');
  if (totals?.contentElements !== 34 || totals?.plannedContentHours !== 83 || totals?.crossSectionHours !== 19 || totals?.annualHours !== 102) errors.push('annual normative totals must remain 34 elements and 102 hours');
  if (totals?.registeredDraftContentSpecificModules !== 17 || totals?.completedContentSpecificModules !== 0 || totals?.unregisteredContentSpecificModules !== 17) errors.push('post-patch totals must be 17 drafts, 0 completed, 17 without dedicated packages');
  if (value?.approvalStatus !== 'NOT_VERIFIED_NOT_APPROVED_NOT_INTEGRATED') errors.push('patch must not imply approval or integration');
  if (!/^id:[A-Za-z0-9_-]+$/.test(module?.fileId ?? '')) errors.push('Dropbox file ID is required');
  if (!/^[a-f0-9]{64}$/.test(module?.dropboxContentHash ?? '')) errors.push('Dropbox content hash is required');
  if (value?.requiresPriorPatch?.patchId !== 'GPT3.LIT11.COVERAGE.2.10.BULGAKOV') errors.push('Platonov patch must follow the 2.10 Bulgakov addendum');
  if (!/^id:[A-Za-z0-9_-]+$/.test(value?.baseIndex?.fileId ?? '') || !/^id:[A-Za-z0-9_-]+$/.test(value?.requiresPriorPatch?.fileId ?? '')) errors.push('base and prior patch provenance are required');
  return { valid: errors.length === 0, errors };
}

export default validatePlatonovRegistrationPatch;
