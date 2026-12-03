# Notes on RU7 draft registry 001–009

This registry is a working export from existing GPT-2 Paper passports and diagnostic sets. It is not a production registry.

- All nine records are `PARTIAL`; no record is `VERIFIED`.
- `draftCode` values are local GPT-2 identifiers.
- `globalSkillId` is intentionally `null` until GPT-1/backend coordination.
- `diagnosticItemId` values currently identify A/B diagnostic form sets at module level. They are temporary local identifiers, not final question-level IDs. Before integration, decompose them to item-level IDs and agree the namespace.
- `normativeRef` is empty for RU7-DRAFT-001–006 because the exact row-level normative trace for those micro-skills remains open. Do not fill by guesswork.
- `normativeRef` for 007–009 contains the code ranges currently recorded in the normative passports/matrix. Confirm exact official wording and page mapping during the next normative pass.
- `prerequisiteCodes` and `transferTaskId` remain empty because no shared code dictionary/ID namespace has been approved.
- Error codes and remediation summaries are taken from the existing Paper records; module-specific mappings are a working consolidation and should be checked in independent review.
- Empty evidence arrays are valid for `PARTIAL` records under schema 1.1; they are not evidence that the requirement is irrelevant or complete.
