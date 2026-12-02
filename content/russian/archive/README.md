# SLOVO Russian-language code and diagnostic archives

This folder keeps historical, versioned source snapshots extracted from Dropbox ZIP packages on 2026-12-02. These are not approved live platform modules unless a separate integration status says so.

## Imported packages

- GPT-1, grade 5: methodology QA checker versions v0.1, v0.2, and the separate source-and-tests v0.1 package. The checker audits exercise numbering and answer-key coverage; it does not establish correctness of tasks, answers, or teaching method.
- GPT-2, grade 7: registry-validator history v0.2.0–v0.8.4 (11 versions). Each version is stored separately so that validator changes, registry schemas, item maps, and review notes are not lost.
- GPT-3, grade 10: orthography module v0.1.0 in the separate drafts folder; it is explicitly DRAFT / IN_REVIEW and NOT_INTEGRATED.

## Important status rules

- The GPT-2 grade-7 package contains 9 draft registry records. In the later snapshot v0.8.4 all 9 records remain PARTIAL; 238 diagnostic item IDs remain PROPOSED; globalSkillId is null. The schema validator checks structure only, not content correctness, psychometric validity, scoring calibration, or approval.
- Do not use proposed diagnostic item IDs as platform skill IDs, and do not infer production API compatibility from a validator pass.
- GPT-1 checker tests and GPT-2 validator tests have not been run by this import operation. Test logs inside archive packages are historical statements from their authors, not a fresh verification.
- Text files were extracted from Dropbox packages. Original ZIP binaries remain in Dropbox; non-text/binary artifacts (including compiled bytecode) were not imported. SHA256SUMS files, where present, are retained as source-package records and were not recalculated after extraction.
- Every archive is placed under its own version directory. Do not replace a newer version with an older one or flatten these snapshots into a single active code folder.
