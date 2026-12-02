# Notes on RU7 draft registry 001–009 — v0.8.0

Working GPT-2 export; not a production registry.

- All nine records remain `PARTIAL`; none is `VERIFIED`, `APPROVED` or `INTEGRATED`.
- 238 diagnostic item IDs are prefixed `PROPOSED.` as required by Unified SLOVO ID rules. They are not approved global IDs, `skills.id` values, or production IDs.
- `globalSkillId` remains `null`; no shared ID registry was found in `00_КООРДИНАЦИЯ/03_ОБЩИЕ_КОМПОНЕНТЫ/`.
- All modules 001–009 have local item/sub-item IDs mapped to existing prompts. Exact grade-7 FPR 2025 result/content references are included.
- `ITEM_CRITERIA_SCORE_AUDIT.md` records current Paper rubrics and remaining item-level score gaps.
- Schema 1.1 has no item-to-criterion relation; do not infer positional alignment of arrays. Contract decision is handed to GPT-1/backend.
- For RU7-DRAFT-009, result 1.6 (oral retelling) is excluded; result 2.9 remains partial pending source genre confirmation.
- `prerequisiteCodes` and `transferTaskId` remain empty pending shared dictionaries.
- Validator checks structure and proposed-ID syntax only; it does not certify pedagogical or psychometric quality.
