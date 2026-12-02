# Notes on RU7 draft registry 001–009 — v0.4.0

This is a working export from GPT-2 Paper passports and diagnostic sets. It is not a production registry.

- All nine records remain `PARTIAL`; no record is `VERIFIED`.
- `draftCode` values are local GPT-2 identifiers.
- `globalSkillId` is intentionally `null` until GPT-1/backend coordination.
- RU7-DRAFT-001–006 now have local item-level diagnostic IDs for the actual A/B prompts and subitems. Their naming convention is `RU7-DIAG-NNN-A/B-Qxx[letter]`; these are not production IDs.
- RU7-DRAFT-007–009 still use form-set IDs and must be decomposed in a later pass.
- Exact grade-7 FPR 2025 result/content references are now entered for 001–006. The mapping and rationale are in `RU7_DRAFT_001_006_ITEM_MAP.md`.
- `prerequisiteCodes` and `transferTaskId` remain empty because no shared code dictionary/ID namespace has been approved.
- Error codes and remediation summaries are taken from the existing Paper records; mappings remain subject to independent review.
- Empty evidence arrays remain valid for `PARTIAL` records; they do not mean the requirement is irrelevant or complete.
- The validator checks structure and local diagnostic ID syntax only. It does not certify task validity, form equivalence, pedagogical completeness, or psychometric quality.
