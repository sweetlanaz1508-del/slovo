# SLOVO — GPT-3 Skill ID crosswalk

Version 0.1.0 · DRAFT / IN_REVIEW

This package reconciles proposed skill IDs already present in GPT-3 RU10/RU11 code packages with the candidate-ID tables in the GPT-3 shared architecture Paper. It does **not** register, approve, rename or integrate IDs.

## Findings

- A separate GPT-1 cross-grade canonical registry file was not located in the shared folders inspected. This is a scoped finding, not a claim that no registry exists elsewhere.
- The GPT-1 technical contract describes `skills.id` as a teacher-scoped runtime key. That table is not itself a cross-grade governed SLOVO registry.
- The GPT-3 architecture Paper already contains candidate sets for RU10 orthography and RU11 syntax, punctuation and stylistics. It explicitly says they remain unregistered pending comparison with GPT-1.
- The seven stable universal IDs listed in the Unified Assignment are preserved as prelisted common IDs; two `ROUTE.*` values are routes, not subject skills.

## Package contents

- `data/skill-id-crosswalk.json` — existing package IDs, architecture candidates, proposed semantic links and migration safeguards.
- `src/skillIdCrosswalk.js` — data loader and validator.
- `tests/skillIdCrosswalk.test.mjs` — structure, prefix, uniqueness and approval-boundary checks.
- `docs/skill-id-crosswalk.md` — method and decisions.

## Policy

Existing module IDs are preserved exactly. Candidate links are proposals only. Do not remove `PROPOSED.` or replace package IDs until GPT-1 supplies the current central register snapshot or written confirmation and subject experts review proposed splits/merges.

## Commands

```bash
npm test
npm run check
```

No external dependencies. Node.js 20+.
