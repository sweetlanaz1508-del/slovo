import test from 'node:test';
import assert from 'node:assert/strict';
import { skillIdCrosswalk, validateSkillIdCrosswalk } from '../src/skillIdCrosswalk.js';

test('crosswalk passes structural validation', () => {
  const result = validateSkillIdCrosswalk();
  assert.equal(result.valid, true, result.errors.join('; '));
  assert.equal(result.moduleCount, 7);
  assert.equal(result.candidateCount, 32);
});

test('central registry absence is scoped to inspected folders only', () => {
  assert.equal(skillIdCrosswalk.registryDiscovery.centralGpt1RegisterStatus, 'NOT_LOCATED_IN_INSPECTED_SHARED_FOLDERS');
  assert.ok(skillIdCrosswalk.registryDiscovery.inspectedLocations.length >= 4);
});

test('all architecture candidates remain unapproved', () => {
  assert.ok(skillIdCrosswalk.architectureCandidates.every(x => x.status.startsWith('PROPOSED_')));
});

test('module package IDs preserve PROPOSED prefix', () => {
  for (const mod of skillIdCrosswalk.moduleCrosswalk) {
    for (const id of mod.packageSkillIds) assert.ok(id.startsWith('PROPOSED.'), `${mod.module}: ${id}`);
  }
});

test('all crosswalk targets resolve to an architecture candidate or stable shared ID', () => {
  const r = validateSkillIdCrosswalk();
  assert.equal(r.valid, true, r.errors.join('; '));
});

test('route IDs are not misclassified as subject skills', () => {
  const routes = skillIdCrosswalk.stableIdsListedByUnifiedAssignment.filter(x => x.kind === 'route').map(x => x.id);
  assert.deepEqual(routes.sort(), ['ROUTE.PROGRESS.MASTERY', 'ROUTE.REASSESS.TRANSFER'].sort());
});

test('revision and final-control modules do not invent duplicate subject skills', () => {
  for (const key of ['RU11_REVISION', 'RU11_FINAL_CONTROL']) {
    const mod = skillIdCrosswalk.moduleCrosswalk.find(x => x.module === key);
    assert.deepEqual(mod.packageSkillIds, []);
  }
});

test('crosswalk never upgrades package IDs to approved or integrated', () => {
  assert.equal(skillIdCrosswalk.migrationPolicy.doNotRenameExistingPackageIds, true);
  assert.equal(skillIdCrosswalk.migrationPolicy.doNotRemoveProposedPrefixBeforeApproval, true);
  assert.equal(skillIdCrosswalk.migrationPolicy.doNotTreatArchitectureCandidatesAsGPT1Approved, true);
});
