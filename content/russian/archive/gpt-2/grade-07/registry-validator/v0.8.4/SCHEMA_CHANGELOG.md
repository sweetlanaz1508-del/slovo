# Schema 1.1 change log — v0.5.0 data update

No schema-version change. Compared with package v0.4.0:
- Added item/sub-item IDs for RU7-DRAFT-007 and RU7-DRAFT-008, including their additional blocks.
- Completed normative result/content references for 007–008 and added a rationale to the item map.
- Kept 009 at form-set ID granularity; kept all records PARTIAL and all global IDs null.
- Expanded the map to cover 001–008; the file name inside the package is `RU7_DRAFT_001_006_ITEM_MAP.md` for continuity, while its content now includes 007–008.
- This is a data increment, not a production API contract or educational/psychometric validation.


## v0.8.2 — 2026-11-23
- Content audit RU7-DRAFT-004–006 completed against Paper sections 18.5–18.7 and 41.4–41.6.
- Corrected scoring/position counts for RU7-DRAFT-004: 14 scored positions per A/B form.
- Recorded RU7-DRAFT-006 base-vs-parallel-form scale mismatch (10 vs 8); no schema change or score conversion introduced.
- Added explicit audit artifact; all records remain PARTIAL and all IDs remain PROPOSED.


## v0.8.3 — 2026-11-23
- Added source-grounded content audit for RU7-DRAFT-007 and 008.
- Recorded separate score scales for base, A/B and additional blocks; no unsupported score conversions.
- Clarified partial coverage of normative results and item-to-score crosswalk requirements.
- Corrected Paper passport typo 0-12.5 to 0-12 and included missing normative codes 4.29 and 6.19.
- No schema, registry ID, production ID, or globalSkillId changes.


## v0.8.4 — 2026-11-23
- Updated GPT-1/backend handoff with verified scoring profiles for RU7-DRAFT-001–009.
- Added an explicitly unapproved draft representation for item → criterion → score crosswalk.
- Corrected handoff test count to 19 and documented non-equivalent score profiles.
- No schema/API/production changes; all diagnostic IDs remain PROPOSED and all records PARTIAL.
