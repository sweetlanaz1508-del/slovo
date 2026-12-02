# GPT-3 · Grade 11 literature module packages

**Archive source:** Dropbox folder `SLOVO — разработка/часть готовых кодов/11_КЛАСС/02_КОДЫ` and GPT-3 literature coverage index v0.1.11.

**Import:** 15 source ZIP packages were extracted into this repository as 104 text files. Their original internal relative paths were preserved inside individual package folders. The original Dropbox ZIP files were not modified.

**Status:** all 15 modules remain `DRAFT / IN_REVIEW`. Importing source files is not expert approval, legal rights clearance for every optional classroom text, classroom piloting or runtime integration. Tests were transferred but not run in this environment. The packages' source notes require teachers to supply legally accessible editions; full literary works are not included in the transferred package materials.

| FWP element | Module | Source ZIP | State |
|---|---|---|---|
| 1.3 | М. Горький. Один рассказ по выбору и пьеса «На дне» | `SLOVO_GPT3_RU11_gorky_story_drama_module_v0.1.1.zip` | `REGISTERED_DRAFT_IN_REVIEW` |
| 2.14 | А.А. Фадеев. «Молодая гвардия» | `SLOVO_GPT3_RU11_fadeyev_young_guard_module_v0.1.0.zip` | `REGISTERED_DRAFT_IN_REVIEW` |
| 2.15 | В.О. Богомолов. «В августе сорок четвертого» | `SLOVO_GPT3_RU11_bogomolov_moment_of_truth_module_v0.1.0.zip` | `REGISTERED_DRAFT_IN_REVIEW` |
| 2.16 | Поэзия о Великой Отечественной войне | `SLOVO_GPT3_RU11_wartime_poetry_module_v0.1.0.zip` | `REGISTERED_DRAFT_IN_REVIEW` |
| 2.17 | Драматургия о Великой Отечественной войне | `SLOVO_GPT3_RU11_wartime_drama_module_v0.1.0.zip` | `REGISTERED_DRAFT_IN_REVIEW` |
| 2.18 | Б.Л. Пастернак. Стихотворения | `SLOVO_GPT3_RU11_pasternak_poetry_module_v0.1.0.zip` | `REGISTERED_DRAFT_IN_REVIEW` |
| 2.19 | А.И. Солженицын. Произведения | `SLOVO_GPT3_RU11_solzhenitsyn_module_v0.1.0.zip` | `REGISTERED_DRAFT_IN_REVIEW` |
| 2.20 | В.М. Шукшин. Рассказы | `SLOVO_GPT3_RU11_shukshin_stories_module_v0.1.0.zip` | `REGISTERED_DRAFT_IN_REVIEW` |
| 2.21 | В.Г. Распутин. Рассказы и повести | `SLOVO_GPT3_RU11_rasputin_module_v0.1.0.zip` | `REGISTERED_DRAFT_IN_REVIEW` |
| 2.22 | Н.М. Рубцов. Стихотворения | `SLOVO_GPT3_RU11_rubtsov_poetry_module_v0.1.0.zip` | `REGISTERED_DRAFT_IN_REVIEW` |
| 2.23 | И.А. Бродский. Стихотворения | `SLOVO_GPT3_RU11_brodsky_poetry_module_v0.1.3.zip` | `REGISTERED_DRAFT_IN_REVIEW` |
| 2.2 | А.А. Блок. Не менее трёх стихотворений по выбору и поэма «Двенадцать» | `SLOVO_GPT3_RU11_blok_poetry_module_v0.1.0.zip` | `REGISTERED_DRAFT_IN_REVIEW` |
| 2.3 | В.В. Маяковский. Не менее трёх стихотворений по выбору и поэма «Облако в штанах» | `SLOVO_GPT3_RU11_mayakovsky_poetry_module_v0.1.0.zip` | `REGISTERED_DRAFT_IN_REVIEW` |
| 2.7 | А.А. Ахматова. Не менее трёх стихотворений по выбору и поэма «Реквием» | `SLOVO_GPT3_RU11_akhmatova_requiem_module_v0.1.0.zip` | `REGISTERED_DRAFT_IN_REVIEW` |
| 2.9 | М.А. Шолохов. Роман-эпопея «Тихий Дон» (избранные главы) | `SLOVO_GPT3_RU11_sholokhov_quiet_don_module_v0.1.0.zip` | `REGISTERED_DRAFT_IN_REVIEW` |

The source index records 34 grade-11 content elements. Fifteen content-specific packages were imported; 19 content elements still need dedicated packages.


## Дополнительные предметные модули и регистрационные патчи

Помимо исходных 15 элементов базового индекса, сохранены отдельные пакеты по Куприну (1.1), Андрееву (1.2), Булгакову (2.10), Платонову (2.11), Твардовскому (2.12) и военной прозе (2.13). Они сопровождаются регистрационными патчами v0.1.12–v0.1.17.

Порядок зависимостей:
`2.10 → 2.11 → 2.12 → 2.13 → 1.1 → 1.2`.

Патчи сохранены под отдельными каталогами `SLOVO_GPT3_RU11_literature_coverage_addendum_...`; каждый имеет README, JSON-патч, валидатор, тесты и манифест. До последовательной проверки патчи имеют состояние `IMPORTED_NOT_APPLIED`; базовые цифры индекса не переписываются задним числом.

## Дополнительные тематические и сквозные пакеты

- Зарубежная литература.
- Литература народов России.
- Историческая память и литература о Великой Отечественной войне.
- Сопоставление русской и зарубежной литературы и киноинтерпретации.
- Годовой трекер выразительного чтения.
- Курсовой портфель самостоятельной работы с источниками (результат 13).
- Нормативный аудит литературы 11 класса.
- Годовой накопительный реестр предметного результата 10.

Они не автоматически становятся отдельными нормативными элементами и не добавляют федеральные часы. Для каждого сохранены свои нормативные границы и статус.

## Исторические снимки

Все версии GPT-3 coverage index v0.1.0–v0.1.11, включая старые registry/coverage reports/тесты/README, сохранены в `content/literature/archive/grade-11/coverage-index-history/`. Там же находятся ранние общие модули прозы, драматургии, поэзии, старые версии трекера чтения и Бродского.
