# Notes on RU7 draft registry 001–009 — v0.5.0

This is a working export from GPT-2 Paper passports and diagnostic sets. It is not a production registry.

- All nine records remain `PARTIAL`; no record is `VERIFIED`.
- `draftCode` values are local GPT-2 identifiers; `globalSkillId` remains `null` pending GPT-1/backend coordination.
- RU7-DRAFT-001–008 now have local item/sub-item diagnostic IDs mapped to existing A/B and additional prompts. These are not production item IDs.
- RU7-DRAFT-009 still uses form-set IDs and must be decomposed in the next pass.
- Exact grade-7 FPR 2025 result/content references are entered for 001–008. Mapping and rationale are in `RU7_DRAFT_001_006_ITEM_MAP.md` (file name retained from v0.4 package; it now includes 007–008 sections).
- `prerequisiteCodes` and `transferTaskId` remain empty because no shared code dictionary/ID namespace has been approved.
- Error codes and remediation summaries are taken from existing Paper records; mappings remain subject to independent review.
- Empty evidence arrays remain valid for `PARTIAL` records; they do not mean the requirement is irrelevant or complete.
- The validator checks structure and local diagnostic ID syntax only. It does not certify task validity, A/B form equivalence, pedagogical completeness, or psychometric quality.
