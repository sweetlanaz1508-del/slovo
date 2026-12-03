# GPT-3 skill-ID crosswalk — methodology and decisions

## 1. Purpose

Prevent parallel proposed IDs from proliferating across RU10/RU11 modules while respecting the Unified Assignment rule that IDs remain `PROPOSED.<ID>` until central verification.

## 2. Evidence and limits

Inspected shared folders included `/МЕТОДИКА/ОБЩИЕ_КОМПОНЕНТЫ`, `/МЕТОДИКА/00_КООРДИНАЦИЯ/03_ОБЩИЕ_КОМПОНЕНТЫ` and GPT-1 class 4 code, diagnostics and documentation areas. The root shared folder contains the GPT-3 architecture Paper, not a separate GPT-1 registry snapshot. The GPT-1 contract describes its database `skills.id` as a teacher-scoped primary key and explicitly separates it from the cross-module `skill_id` semantics in the methodic-source layer.

The resulting status is `NOT_LOCATED_IN_INSPECTED_SHARED_FOLDERS`, not `NONEXISTENT`. GPT-1 must identify the actual location or provide a current registry snapshot.

## 3. Decisions

- Preserve every ID already embedded in a versioned module ZIP; no silent rename.
- Keep the `PROPOSED.` prefix in code packages.
- Use the GPT-3 architecture candidate tables as a provisional semantic crosswalk, not as an approved registry.
- One-to-many matches are kept as umbrella relations; do not split or merge without subject review.
- Course routes `ROUTE.REASSESS.TRANSFER` and `ROUTE.PROGRESS.MASTERY` remain routes, not subject skills.
- RU11 ecology candidates are added as new architecture proposals because no corresponding ecology rows were present.
- Revision and final control modules are course-level process/assessment packages and do not need redundant subject-skill families.

## 4. Unresolved issues

1. GPT-1: identify/submit the current canonical cross-grade register.
2. GPT-1: confirm candidate collisions, reusable IDs and naming conventions.
3. Subject expert: approve whether umbrella IDs in syntax, punctuation and stylistics should remain broad or split into atomic skills.
4. After confirmation only: publish new module versions with alias/canonical fields, retaining historical versions.
