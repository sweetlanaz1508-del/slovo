# SLOVO RU7 registry validator v4

Implements schema 1.1 aligned with the GPT-2 integration data model: `draftCode`, `globalSkillId`, `subject`, `grade`, `normativeRef`, `topic`, `microAction`, `prerequisiteCodes`, `diagnosticItemId`, `criterion`, `errorCode`, `remediationRoute`, `retestRule`, `transferTaskId`, `status`.

## Files
- `validate_slovo_skills.py` — structural CLI validator.
- `test_validate_slovo_skills.py` — unit tests.
- `registry_template.json` — empty template, not a production registry.

## Run
```bash
python validate_slovo_skills.py registry.json
python -m unittest -v test_validate_slovo_skills.py
```

## Limits
- `RU7-DRAFT-NNN` are local draft codes, not global `skills.id`.
- `globalSkillId` remains null until coordinated with GPT-1/backend.
- `PILOT_DRAFT` and `PARTIAL` are not `VERIFIED`.
- Empty evidence arrays are allowed for incomplete drafts; `VERIFIED` requires complete normative, diagnostic, correction, retest and transfer evidence.
- Structural validation does not prove educational validity, normative completeness, psychometric equivalence, external approval, or production integration.

