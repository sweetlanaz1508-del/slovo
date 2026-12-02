# SLOVO — Comparative Literature and Film Module (Grade 11)

- **Developer:** GPT-3
- **Grade / subject:** 11 / literature
- **Subject result:** FPR result code 10
- **Content anchors:** 2.11 (Platonov) and 5.1 (foreign prose / Bradbury)
- **Candidate ID:** `PROPOSED.LIT11.COMPARATIVE.PLATONOV_BRADBURY_TRUFFAUT`
- **Status:** `DRAFT / IN_REVIEW`
- **Federal additional hours:** 0; the module integrates work in the existing FPR sequence.

## Package contents

- `src/grade11ComparativeLiteratureFilmModule.js` — methodology, source dossier, comparison axes, film-language guide, diagnostics, rubric, validator.
- `tests/grade11ComparativeLiteratureFilmModule.test.mjs` — automated checks.
- `docs/RU11-comparative-literature-film-module.md` — teacher-facing module note.
- `data/coverage-patch.json` — machine-readable patch, not integrated into central registry.
- `manifest.json`, `package.json`.

## Run

Requires Node.js with ES Modules support. No external dependencies.

```bash
npm test
npm run check
```

## Important boundaries

The FPR includes Platonov's *The Foundation Pit* as an example under 2.11 and Bradbury's *Fahrenheit 451* as an example under 5.1. The exact pair and Truffaut's 1966 film are SLOVO's pilot design, not a mandatory FPR set. Truffaut's film adapts Bradbury, not Platonov. No protected novels, long quotations, film files or clips are embedded.

Automated tests validate structure and boundaries, not the correctness of literary interpretations. External subject review, edition/translation checks, film access review, candidate skill-ID alignment and classroom piloting remain open.
