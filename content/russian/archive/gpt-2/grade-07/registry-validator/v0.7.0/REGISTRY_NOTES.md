# Notes on RU7 draft registry 001–009 — v0.7.0

Working GPT-2 export from Paper passports and diagnostic forms; not a production registry.

- All nine records remain `PARTIAL`; none is `VERIFIED`.
- `draftCode` values are local GPT-2 identifiers; `globalSkillId` remains `null` pending GPT-1/backend coordination.
- All modules 001–009 have 238 local item/sub-item IDs mapped to existing prompts. These are not production item IDs.
- Exact grade-7 FPR 2025 result/content references are entered for all nine modules; the consolidated item map includes rationale and partial-coverage warnings.
- `ITEM_CRITERIA_SCORE_AUDIT.md` records the current Paper scoring rubrics and the remaining per-item allocation gaps.
- Schema 1.1 has no item-to-criterion mapping field. Do not infer that parallel arrays are positionally aligned; the API representation requires coordination.
- For RU7-DRAFT-009, result 1.6 (oral retelling) is intentionally excluded; result 2.9 remains partial pending source genre confirmation.
- `prerequisiteCodes` and `transferTaskId` remain empty because no shared code dictionary/ID namespace has been approved.
- The validator checks structure and local diagnostic ID syntax only. It does not certify task validity, A/B equivalence, pedagogical completeness, or psychometric quality.
