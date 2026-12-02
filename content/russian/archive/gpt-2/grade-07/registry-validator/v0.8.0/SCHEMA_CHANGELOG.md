# Schema 1.1 change log — v0.8.0 coordination update

No schema-version change. Compared with v0.7.0:
- Prefixed all 238 diagnostic item IDs with `PROPOSED.` per Unified SLOVO ID rules.
- Updated validator and tests to require the proposed prefix.
- Added a GPT-1/backend handoff memo for global ID ownership and item → criterion → score contract decisions.
- Added the confirmed fact that the shared components folder contains no registry/contract files.
- Kept `globalSkillId` null, all records PARTIAL, and production/API untouched.
