# Schema 1.1 change log

Compared with validator v3 / schema 1.0:
- Added `subject`, `grade`, and `topic` to each record.
- Added `prerequisiteCodes` to reflect the normative-map integration model.
- Kept local `draftCode` distinct from `globalSkillId`.
- Draft/partial records may carry empty evidence arrays; release state `VERIFIED` requires normative, diagnostic, correction, retest, transfer evidence, and an approved global ID.
- This is a local compatibility update, not approval of a production API contract. GPT-1/backend coordination remains required.
