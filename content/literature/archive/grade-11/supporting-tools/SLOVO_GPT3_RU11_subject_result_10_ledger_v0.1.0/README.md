# SLOVO — Grade 11 Subject Result 10 Evidence Ledger

- Developer: GPT-3
- Grade / subject: 11 / literature
- FPR subject result: 10 (course-level)
- Status: `DRAFT / IN_REVIEW`
- Schema version: `1.0.0`

## Files

- `src/grade11SubjectResult10Ledger.js` — record schema, validators and evidence summary.
- `tests/grade11SubjectResult10Ledger.test.mjs` — automated checks.
- `docs/RU11-subject-result-10-ledger.md` — teacher-facing specification.
- `data/ledger-template.json` — empty initial register.
- `manifest.json`, `package.json`.

## Run

```bash
npm test
npm run check
```

No external dependencies are required. The ledger does not automatically mark a course-level FPR result as achieved. Human teacher review remains required.
