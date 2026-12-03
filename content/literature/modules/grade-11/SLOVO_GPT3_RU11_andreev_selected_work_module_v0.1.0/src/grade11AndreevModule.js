import module from '../data/module.json' with { type: 'json' };

export function validateGrade11AndreevModule(value = module) {
  const errors = [];
  if (value.manifest.grade !== 11) errors.push('grade must be 11');
  if (value.manifest.subject !== 'literature' || value.manifest.level !== 'basic') errors.push('subject/level mismatch');
  if (value.normativeBasis.planning.code !== '1.2' || value.normativeBasis.codifier.code !== '1.2') errors.push('normative code 1.2 is required');
  if (value.manifest.durationHours !== 2 || value.normativeBasis.planning.hours !== 2) errors.push('duration must be two hours');
  if (value.normativeBasis.interpretation.includes('оба произведения одновременно обязательными')) errors.push('must not require both works');
  if (value.manifest.pilotRoute.bothRequired !== false) errors.push('both works must not be required');
  if (value.module.fields.length !== 20 || value.module.fields.some((f,i)=>f.number!==i+1 || !f.name || !f.content)) errors.push('exactly twenty complete numbered methodical fields are required');
  if (value.lessons.length !== 2 || value.lessons.some(x=>x.durationMinutes!==60 || x.phases.reduce((a,p)=>a+p.minutes,0)!==60)) errors.push('two complete 60-minute lessons are required');
  if (value.diagnostics.length !== 6 || value.diagnostics.some(x=>!x.id || !x.prompt || x.evidence.length<2 || x.scoring.length<2)) errors.push('six complete diagnostics are required');
  if (value.rubric.dimensions.length !== 6) errors.push('six rubric dimensions are required');
  if (!value.rubric.scale.includes('not an official')) errors.push('rubric must be explicitly non-normative');
  if (!value.manifest.skillIds.every(id=>!id.includes('APPROVED'))) errors.push('do not promote skill IDs');
  if (value.manifest.status !== 'DRAFT / IN_REVIEW' || value.manifest.integrationStatus !== 'NOT_INTEGRATED') errors.push('status must remain draft and not integrated');
  if (!value.sourceAudit.some(s=>s.kind==='official') || !value.sourceAudit.some(s=>s.kind==='primary')) errors.push('official and primary sources are required');
  return { valid: errors.length===0, errors };
}
export const grade11AndreevModule = module;
