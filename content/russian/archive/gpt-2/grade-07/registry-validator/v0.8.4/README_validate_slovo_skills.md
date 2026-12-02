# SLOVO RU7 registry validator v4

Implements schema 1.1 aligned with the GPT-2 integration data model: `draftCode`, `globalSkillId`, `subject`, `grade`, `normativeRef`, `topic`, `microAction`, `prerequisiteCodes`, `diagnosticItemId`, `criterion`, `errorCode`, `remediationRoute`, `retestRule`, `transferTaskId`, `status`.

## Files
- `validate_slovo_skills.py` — structural CLI validator.
- `test_validate_slovo_skills.py` — unit tests.
- `registry_template.json` — empty schema template.
- `registry_ru7_draft_001_009.json` — working registry with nine `PARTIAL` records.
- `REGISTRY_NOTES.md` — interpretation and open-field notes.

## Run
```bash
python validate_slovo_skills.py registry_ru7_draft_001_009.json
python -m unittest -v test_validate_slovo_skills.py
```

## Limits
- `RU7-DRAFT-NNN` are local draft codes, not global `skills.id`.
- `globalSkillId` remains null until coordinated with GPT-1/backend.
- `diagnosticItemId` values are temporary form-level identifiers, not final item-level IDs.
- `PILOT_DRAFT` and `PARTIAL` are not `VERIFIED`.
- Empty evidence arrays mark open work; they do not imply the requirement is irrelevant.
- Structural validation does not prove educational validity, normative completeness, psychometric equivalence, external approval, or production integration.


## v0.4.0 update

The package now includes question/sub-item IDs for RU7-DRAFT-001–006 and exact grade-7 FPR 2025 references. See `RU7_DRAFT_001_006_ITEM_MAP.md`. Modules 007–009 still carry form-set IDs. The validator now checks the local diagnostic ID syntax. This remains a PARTIAL working registry, not a production contract.


## v0.5.0 update

Question/sub-item IDs and grade-7 FPR 2025 references are now recorded for RU7-DRAFT-001–008. RU7-DRAFT-009 still uses form-set IDs. All records remain PARTIAL; global IDs and shared prerequisite/transfer dictionaries remain unapproved.


Аудит v0.8.1 (редакционное уточнение): `ITEM_CRITERIA_SCORE_AUDIT.md` содержит адресную привязку применимости критериев к 20 item IDs модулей 002/003. Неопределённые веса не распределяются; schema 1.1 и реестр не меняются.


## v0.8.2 — предметный аудит модулей 004–006

Добавлен `MODULES_004_006_CONTENT_AUDIT.md`; уточнён `ITEM_CRITERIA_SCORE_AUDIT.md` и item map. В Paper GPT-2 внесены контекстные поправки к форме A/B модуля 006 и исправлена запись о количестве позиций модуля 004. Расхождение шкал RU7-DRAFT-006 (базовый комплект 0–10; A/B 0–8) явно отмечено как блокер. Все статусы остаются PARTIAL; пилот и независимая экспертиза не проводились.


## v0.8.3 — предметный аудит модулей 007–008

Добавлен `MODULES_007_008_CONTENT_AUDIT.md`; уточнены шкалы 007/008 и ограничения сопоставления A/B в `ITEM_CRITERIA_SCORE_AUDIT.md` и item map. В Paper-карте раздел 44.1 уточняет раздельные шкалы 12/10/11; в разделе 44.2 исправлена шкала 0–12,5 на 0–12, добавлены нормативные коды 4.29 и 6.19 и уточнён статус факультативного морфологического задания. Все статусы остаются PARTIAL; VERIFIED не присваивается.


## v0.8.4 — обновление межмодельной передачи GPT-1/backend

Обновлён `GPT1_BACKEND_HANDOFF_ID_AND_SCORING.md`: отражены фактические шкалы RU7-DRAFT-001–009, расхождения основной и параллельных форм, 238 proposed IDs и 19 тестов. Добавлен черновик crosswalk `item → criterion → score` исключительно для согласования; production schema/API не менялись.
