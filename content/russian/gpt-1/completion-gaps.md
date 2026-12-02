# GPT-1 · недоступные первоисточники и незавершённые части переноса

Дата проверки доступности: 2026-12-02.

Следующие документы прямо названы в основном журнале GPT-1 как уже перенесённые в старую рабочую зону, но их прежние Dropbox-пути сейчас возвращают NOT_FOUND / path not found, а поиск по точному имени не возвращает копию. Поэтому они не были заменены пересказом:

- **README_GPT1_04_CLASS.paper** — предполагаемый путь: `/САЙТ, версия Яндекса — копия/МЕТОДИКА/04_КЛАСС/04_ДОКУМЕНТАЦИЯ_И_АРХИВЫ/`. source path no longer resolves in connected Dropbox; exact-title search returned no result.
- **GPT1_RU4_NORMATIVE_MAP_STATUS.paper** — предполагаемый путь: `/САЙТ, версия Яндекса — копия/МЕТОДИКА/04_КЛАСС/03_ДИАГНОСТИКА_И_РЕЕСТРЫ/`. source path no longer resolves; exact-title search returned no result.
- **GPT1_RU5_METHODIC_CORE_v0_1.paper** — предполагаемый путь: `/САЙТ, версия Яндекса — копия/МЕТОДИКА/05_КЛАСС/01_ПРАВИЛА_И_ЗАДАНИЯ/`. source path no longer resolves; exact-title search returned no result.
- **GPT1_RU5_MODULE_REGISTER_v0_1.paper** — предполагаемый путь: `/САЙТ, версия Яндекса — копия/МЕТОДИКА/05_КЛАСС/03_ДИАГНОСТИКА_И_РЕЕСТРЫ/`. source path no longer resolves; exact-title search returned no result.
- **README_GPT1_05_CLASS.paper** — предполагаемый путь: `/САЙТ, версия Яндекса — копия/МЕТОДИКА/05_КЛАСС/04_ДОКУМЕНТАЦИЯ_И_АРХИВЫ/`. source path no longer resolves; exact-title search returned no result.
- **GPT1_RU6_NORMATIVE_MAP_STATUS.paper** — предполагаемый путь: `/САЙТ, версия Яндекса — копия/МЕТОДИКА/06_КЛАСС/03_ДИАГНОСТИКА_И_РЕЕСТРЫ/`. source path no longer resolves; exact-title search returned no result.
- **README_GPT1_06_CLASS.paper** — предполагаемый путь: `/САЙТ, версия Яндекса — копия/МЕТОДИКА/06_КЛАСС/04_ДОКУМЕНТАЦИЯ_И_АРХИВЫ/`. source path no longer resolves; exact-title search returned no result.
- **SKILL_ID_AND_METHODIC_BACKUP_CONTRACT-GPT-1.paper** — предполагаемый путь: `/САЙТ, версия Яндекса — копия/МЕТОДИКА/04_КЛАСС/04_ДОКУМЕНТАЦИЯ_И_АРХИВЫ/`. referenced by migration journal but source path does not resolve; details partially appear in old journal copy.
- **README — методическая база GPT-1 — классы 4–6.paper** — предполагаемый путь: `/САЙТ, версия Яндекса — копия/МЕТОДИКА/00_КООРДИНАЦИЯ/04_ПЕРЕДАЧА_И_ПРИЕМКА/`. referenced by migration journal but source path does not resolve.

Также не восстановлены полные тексты Paper RU4-VERB-CONJ и RU5 core/registry; журналы дают историю и часть контекста, но не полное содержание ученических заданий, ключей и карт. У 6 класса обнаружены 19 заголовков RU6, практически без тела; одна карточка не извлекается вовсе.

## Что уже сохранено

- Роль и подробное ТЗ GPT-1 (revision 6).
- Основной журнал переноса (revision 184), снимок rev55, старый аудитный журнал, журнал незавершённых работ.
- Источники и исходники двух технических ZIP GPT-1 (8 текстовых файлов).
- Реестр 19 заголовков RU6 с исходными Dropbox IDs и статусами доступности.
- Ранее отдельно мигрированные три QA-пакета GPT-1 для 5 класса.

## Что не считать завершённым

- Полная миграция RU4 и RU5 методических Paper-документов.
- Нормативные карты и README 4–6 классов в их исходной форме.
- Наполнение 19 RU6 заголовков учебным содержанием — это будущая разработка, не перенос.
- Проверка исходников с запуском тестов на временной SQLite и без касания рабочей БД.
- Экспертная проверка и апробация учениками.
