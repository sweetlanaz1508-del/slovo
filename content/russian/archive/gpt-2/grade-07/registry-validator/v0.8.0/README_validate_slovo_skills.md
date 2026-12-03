# SLOVO RU7 registry validator v4

Implements schema 1.1 aligned with the GPT-2 integration data model: `draftCode`, `globalSkillId`, `subject`, `grade`, `normativeRef`, `topic`, `microAction`, `prerequisiteCodes`, `diagnosticItemId`, `criterion`, `errorCode`, `remediationRoute`, `retestRule`, `transferTaskId`, `status`.

## Files
- `validate_slovo_skills.py` — structural CLI validator.
- `test_validate_slovo_skills.py` — unit tests.
- `registry_template.json` — empty schema template.
- `registry_ru7_draft_001_009.json` — working registry with nine `PARTIAL` records.
- `REGISTRY_NOTES.md` — interpretation and open-field notes.

## Run
```bash
python validate_slovo_skills.py registry_ru7_draft_001_009.json
python -m unittest -v test_validate_slovo_skills.py
```

## Limits
- `RU7-DRAFT-NNN` are local draft codes, not global `skills.id`.
- `globalSkillId` remains null until coordinated with GPT-1/backend.
- `diagnosticItemId` values are temporary form-level identifiers, not final item-level IDs.
- `PILOT_DRAFT` and `PARTIAL` are not `VERIFIED`.
- Empty evidence arrays mark open work; they do not imply the requirement is irrelevant.
- Structural validation does not prove educational validity, normative completeness, psychometric equivalence, external approval, or production integration.


## v0.4.0 update

The package now includes question/sub-item IDs for RU7-DRAFT-001–006 and exact grade-7 FPR 2025 references. See `RU7_DRAFT_001_006_ITEM_MAP.md`. Modules 007–009 still carry form-set IDs. The validator now checks the local diagnostic ID syntax. This remains a PARTIAL working registry, not a production contract.


## v0.5.0 update

Question/sub-item IDs and grade-7 FPR 2025 references are now recorded for RU7-DRAFT-001–008. RU7-DRAFT-009 still uses form-set IDs. All records remain PARTIAL; global IDs and shared prerequisite/transfer dictionaries remain unapproved.


## v0.6.0 update

All nine RU7 draft modules now have local item/sub-item IDs. RU7-DRAFT-009 includes the baseline tasks, detailed/compressed exposition and dictionary block, and retest B. Its oral-retelling result 1.6 is not claimed; result 2.9 remains partial pending genre confirmation. All records remain PARTIAL.


## v0.6.1 correction

The consolidated item map now includes all nine modules (001–009). The registry contains 238 local item/sub-item IDs. Module 009 has no oral-retelling item for result 1.6; result 2.9 remains partial pending genre confirmation.


## v0.7.0 audit increment

Added `ITEM_CRITERIA_SCORE_AUDIT.md` with source scoring rules and unresolved item-to-criterion allocations for RU7-DRAFT-001–009. The schema remains 1.1; no unapproved mapping field or global ID was introduced.


## v0.8.0 coordination update

All 238 diagnostic item IDs now carry `PROPOSED.` as required by Unified SLOVO ID rules. No global skill IDs are assigned. Added `GPT1_BACKEND_HANDOFF_ID_AND_SCORING.md` with questions for the shared registry and item → criterion → score contract. Schema remains 1.1; no production integration is claimed.
