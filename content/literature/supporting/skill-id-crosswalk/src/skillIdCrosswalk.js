import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dataPath = path.resolve(here, '../data/skill-id-crosswalk.json');
export const skillIdCrosswalk = JSON.parse(fs.readFileSync(dataPath, 'utf8'));

export function validateSkillIdCrosswalk(data = skillIdCrosswalk) {
  const errors = [];
  const warnings = [];
  if (data.status !== 'DRAFT / IN_REVIEW') errors.push('crosswalk must remain DRAFT / IN_REVIEW');
  if (data.registryDiscovery?.centralGpt1RegisterStatus !== 'NOT_LOCATED_IN_INSPECTED_SHARED_FOLDERS') {
    errors.push('central registry discovery status must reflect inspected-folder limitation');
  }
  const candidateIds = (data.architectureCandidates ?? []).map(x => x.id);
  if (new Set(candidateIds).size !== candidateIds.length) errors.push('duplicate architecture candidate ID');
  if ((data.architectureCandidates ?? []).some(x => !x.id || !x.id.startsWith('RU'))) errors.push('invalid architecture candidate ID');
  if ((data.architectureCandidates ?? []).some(x => x.status === 'APPROVED' || x.status === 'REGISTERED')) {
    errors.push('candidate cannot be marked approved/registered without GPT-1 confirmation');
  }
  const packageIds = [];
  for (const mod of data.moduleCrosswalk ?? []) {
    for (const currentId of mod.packageSkillIds ?? []) {
      if (!currentId.startsWith('PROPOSED.')) errors.push(`${mod.module}: package skill ID lost PROPOSED prefix: ${currentId}`);
      packageIds.push(currentId);
    }
    for (const link of mod.proposedLinks ?? []) {
      if (!Array.isArray(link.candidateIds)) errors.push(`${mod.module}: candidateIds must be an array`);
      for (const candidate of link.candidateIds ?? []) {
        if (!candidateIds.includes(candidate) && !(data.stableIdsListedByUnifiedAssignment ?? []).some(x => x.id === candidate)) {
          errors.push(`${mod.module}: unresolved candidate target ${candidate}`);
        }
      }
    }
  }
  if (new Set(packageIds).size !== packageIds.length) warnings.push('one package-level proposed ID is reused by more than one module; review ownership');
  if (data.migrationPolicy?.doNotRenameExistingPackageIds !== true) errors.push('must preserve existing module IDs');
  if (data.migrationPolicy?.doNotRemoveProposedPrefixBeforeApproval !== true) errors.push('must preserve PROPOSED prefix before approval');
  if (data.migrationPolicy?.requiresGPT1RegistrySnapshotOrWrittenConfirmation !== true) errors.push('GPT-1 confirmation is required');
  return { valid: errors.length === 0, errors, warnings, candidateCount: candidateIds.length, moduleCount: (data.moduleCrosswalk ?? []).length, packageSkillIdCount: packageIds.length };
}

export default skillIdCrosswalk;
