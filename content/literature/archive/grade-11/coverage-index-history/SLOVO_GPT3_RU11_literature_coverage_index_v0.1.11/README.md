# SLOVO — интеграционный индекс покрытия литературы, 11 класс

Версия **0.1.9**, базовый уровень, ФРП 2025.

## Что исправлено относительно v0.1.3

В версии 0.1.3 интеграционный индекс жёстко учитывал только два предметных пакета — Фадеева (2.14) и Богомолова (2.15), хотя в Dropbox уже находились отдельные предметные пакеты для элементов 2.16–2.23. Версия 0.1.4 включала двенадцать существующих предметных пакетов; последующие релизы 0.1.7–0.1.9 добавили Горького, Блока и Маяковского и связывает каждый с нормативным элементом, версией, точным Dropbox-путём, file ID, размером и Dropbox content hash.

## Принцип учёта — четыре разные сущности

1. **Предметный модуль по автору/произведению** — связывается с конкретным кодом элемента содержания и учитывается отдельно. В текущем реестре 13 предметных модулей в статусе `REGISTERED_DRAFT_IN_REVIEW`; завершённых модулей — 0.
2. **Универсальный навыковый модуль** — даёт инструменты анализа прозы, поэзии или драматургии, но не заменяет работу по конкретному элементу ФРП.
3. **Маршрутный модуль** — задаёт работу с открытым выбором, например литература народов России (4) или зарубежная литература (5.1–5.3). Он не считается отдельным предметным модулем по конкретному произведению.
4. **Сквозной/курсовой пакет доказательств** — поддерживает результат через несколько тем: историческая память, сравнительное сопоставление, накопительное выразительное чтение. Его нельзя засчитывать как завершение конкретного элемента содержания.

## Нормативный баланс

- 34 элемента содержания;
- 83 часа предметных блоков;
- 19 часов межблочных частей (развитие речи, внеклассное чтение, итоговые работы, проекты, резерв);
- 102 часа за год.

Для элемента 2.13 сохранено расхождение ФРП: тематический план указывает не менее трёх писателей, кодификатор — не менее двух. До официального разъяснения в планировании оставлено консервативное требование тематического плана — не менее трёх авторов.

## Специальные курсные результаты

- Результат 8: накопительный трекер фиксирует не менее 10 различных произведений и/или самостоятельных фрагментов; повторное чтение той же позиции не увеличивает счётчик. Сам пакет не означает достижения результата учеником.
- Результат 10: сравнительный модуль Платонов—Брэдбери—Трюффо является одним учебным маршрутом; отдельный курсный ledger собирает свидетельства в течение года. Числовой порог записей ФРП не задан.
- Результат 12: минимум 250 слов применяется к соответствующим сочинениям; не переносится на короткие диагностические ответы.
- Результат 13: источниковые действия входят в разные предметные модули, но отдельный годовой портфель исследования источников зарегистрирован как черновик; фактические работы учеников ещё не представлены.

## Статус

Все 13 предметных модулей — черновики в проверке; универсальные и маршрутные модули также не являются внешне утверждёнными. Никакой модуль не имеет статуса `COMPLETE`, `APPROVED`, `VERIFIED` или `INTEGRATED`. Следующий этап — предметная экспертиза, сверка skill IDs с GPT-1 и апробация.

## Проверки

`npm test` — автоматические проверки архитектуры, нормативного баланса, пакетов и ограничений статуса. `npm run check` — синтаксическая проверка. Внешние зависимости не требуются.


## Course-level source research (subject result 13)

Version 0.1.6 links a separate course evidence portfolio for independent work with information sources, media space and library systems. It records the learner's question, search route, source provenance, bibliographic metadata, claim checked, source limitations, learner actions and teacher review. The Federal Working Programme does not state a numeric minimum number of sources; the registry therefore keeps `normativeNumericThreshold: null`. Registration of the portfolio does not prove learner mastery.

Dropbox package: `SLOVO_GPT3_RU11_result13_source_research_portfolio_v0.1.0.zip`.


## Release 0.1.7 — Gorky 1.3

A five-hour author/work-specific module for Maxim Gorky is now registered for content element 1.3. It covers one selected story plus the play *The Lower Depths*. The thematic-plan examples remain choice-based rather than a closed list. The five core content hours are kept separate from the additional essay-preparation and reserve lessons in the detailed lesson plan. The module remains a draft pending expert review.

Dropbox package: `SLOVO_GPT3_RU11_gorky_story_drama_module_v0.1.1.zip`; 15,542 bytes; file ID `id:GeLKtLAWXVIAAAAAAAAGAQ`.


## Release 0.1.8 — Blok 2.2

A four-hour work-specific module for A.A. Blok is registered for content element 2.2: at least three poems selected by the teacher/learner plus the required long poem *The Twelve*. Federal examples remain open-choice, not a closed mandatory list. Core thematic lessons 18–21 account for the four hours; lesson 31 essay preparation is a cross-section development-of-speech activity and is not added to the four hours.

Dropbox package: `SLOVO_GPT3_RU11_blok_poetry_module_v0.1.0.zip`; 19,899 bytes; file ID `id:GeLKtLAWXVIAAAAAAAAGAw`.


## Release 0.1.8 — Blok, content element 2.2

A four-hour author/work-specific draft module for Alexander Blok is registered for content element 2.2. It requires at least three poems selected within the programme plus the poem *The Twelve*. The illustrative FWP poem list remains open and is not converted into a closed mandatory list.

The four thematic hours are the core lessons 18–21. Lesson 31 is an essay-preparation / development-of-speech activity connected jointly to Blok, Mayakovsky and Yesenin; it is a cross-section item and is not counted again inside the four content hours.

Dropbox package: `SLOVO_GPT3_RU11_blok_poetry_module_v0.1.0.zip`; 19,899 bytes; file ID `id:GeLKtLAWXVIAAAAAAAAGAw`; Dropbox content hash `d9645591bde46819c8a6c52f798a86e2fae0f8dd1dbfe9d83eb2741f62495f02`.

Release 0.1.8 totals: 12 registered subject-specific draft packages, 22 content elements without a dedicated subject-specific package, 0 expert-approved/complete packages. The annual normative total remains 102 hours (83 content + 19 cross-section). Test suite: 24/24 passed; `npm run check` passed.


## Release 0.1.9 — Mayakovsky 2.3

A four-hour work-specific draft module for V.V. Mayakovsky is registered for content element 2.3: at least three selected poems plus the required poem *Cloud in Trousers*. The FWP example list remains open-choice. Core thematic lessons 24–27 account for four hours; lesson 31 essay preparation shared across Blok, Mayakovsky and Yesenin is a cross-section development-of-speech activity and is not added to the four hours.

Dropbox package: `SLOVO_GPT3_RU11_mayakovsky_poetry_module_v0.1.0.zip`; 21,388 bytes; file ID `id:GeLKtLAWXVIAAAAAAAAGBQ`; Dropbox content hash `39622655f49c51c31453814ec7811db662154b941e60dcfb0aae3f4cc90ea018`.

Release 0.1.9 totals: 13 registered subject-specific draft packages, 21 content elements without a dedicated subject-specific package, 0 expert-approved/complete packages. The annual normative total remains 102 hours (83 content + 19 cross-section).


## Release 0.1.9 — Mayakovsky 2.3

- Registered `SLOVO_GPT3_RU11_mayakovsky_poetry_module_v0.1.0.zip` as a four-hour work-specific draft for content element 2.3.
- Normative selection: at least three poems chosen within the Federal Working Programme plus the required poem *Облако в штанах*. The illustrative poem list is open-choice.
- Core lessons 24–27 account for the four thematic hours. Lesson 31 essay preparation shared across Blok, Mayakovsky and Yesenin remains cross-section development of speech and is not added to the four hours.
- Registered subject-specific draft modules: 13. Content elements without a dedicated module: 21. Completed/approved packages: 0. Annual balance remains 102 hours (83 content + 19 cross-section).
- Package Dropbox file ID `id:GeLKtLAWXVIAAAAAAAAGBQ`, size 21,388 bytes, Dropbox content hash `39622655f49c51c31453814ec7811db662154b941e60dcfb0aae3f4cc90ea018`.
- Automated validation: 26/26 tests; syntax check passed; JSON/ZIP integrity checked.


## Release 0.1.10 — Akhmatova 2.7

A four-hour work-specific draft module is registered for content element 2.7: at least three selected poems plus the required poem *Requiem*. Official lessons 36–39 account for four thematic hours; lessons 40–41 belong to the course-wide assessment of first-half twentieth-century literature and are not added to the Akhmatova block.

- Registered subject-specific draft packages: 14.
- Content elements without a dedicated work-specific package: 20.
- Completed/approved packages: 0.
- Annual balance remains 102 hours (83 content + 19 cross-section).
- The official example-poem list remains open choice.

The index does not mark the module or the element complete; external subject review, edition/rights review, skill-ID reconciliation and classroom piloting remain open.

## Release 0.1.10 — Akhmatova 2.7

A four-hour subject-specific draft package is now registered for content element 2.7: at least three poems by choice plus the required poem *Requiem*. Official core lessons 36–39 make up the four thematic hours. Lessons 40–41 are a cross-section control block for the literature of the first half of the twentieth century and are not added to the Akhmatova allocation.

- Subject-specific draft registrations: 14.
- Elements without a dedicated work-specific package: 20.
- Completed/approved modules: 0.
- Annual normative total remains 102 hours (83 content + 19 cross-section).

The module remains draft pending subject-expert review, edition/rights review, skill-ID reconciliation and classroom piloting.


## Release 0.1.11 — Sholokhov 2.9

- Registers `SLOVO_GPT3_RU11_sholokhov_quiet_don_module_v0.1.0.zip` as a four-hour subject-specific draft for content element 2.9.
- Normative wording remains *«Тихий Дон» (избранные главы)*. No numeric minimum for selected chapters is invented, and the whole novel is not represented as a mandatory requirement within this element.
- Core lessons 44–47 make up four hours. Lesson 48 (episode-analysis/development of speech) and lesson 53 (cross-topic essay preparation on Sholokhov or Bulgakov) are not counted in the four thematic hours.
- Registered subject-specific draft packages: 15; content elements without a dedicated author/work-specific package: 19; completed/approved packages: 0. Annual normative total remains 102 hours (83 content + 19 cross-section).
- Package Dropbox file ID `id:GeLKtLAWXVIAAAAAAAAGCQ`, size 24,847 bytes, Dropbox content hash `902c44cc0aa83a77d83cecf32d398cb4559eda5d4bf5db5ca5fe4499a753a33e`.
