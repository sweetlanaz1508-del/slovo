# Notes on RU7 draft registry 001–009 — v0.6.1

Working GPT-2 export from Paper passports and diagnostic forms; not a production registry.

- All nine records remain `PARTIAL`; none is `VERIFIED`.
- `draftCode` values are local GPT-2 identifiers; `globalSkillId` remains `null` pending GPT-1/backend coordination.
- All modules 001–009 now have local item/sub-item IDs mapped to actual baseline, A/B, retest, or additional prompts (238 IDs in total). These are not production item IDs.
- Exact grade-7 FPR 2025 result/content references are entered for all nine modules. The consolidated map includes rationale and partial-coverage warnings.
- For RU7-DRAFT-009, result 1.6 (oral retelling) is intentionally excluded because no oral-retelling task exists. Result 2.9 is partial because the B text's scientific-educational genre needs independent confirmation.
- `prerequisiteCodes` and `transferTaskId` remain empty because no shared code dictionary/ID namespace has been approved.
- Empty evidence arrays remain valid for PARTIAL records; they do not mean the requirement is irrelevant or complete.
- The validator checks structure and local diagnostic ID syntax only. It does not certify task validity, A/B equivalence, pedagogical completeness, or psychometric quality.
