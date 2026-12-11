# Этапы «Наблюдение» (открытие правила по примерам) и «Рефлексия» (лист самооценки): строятся из правил и примеров темы.
import sys, json; sys.path.insert(0, 'scripts/mat')
from slovo_lib import E, fill, tag_all
from tricks import apply_tricks
from gen_drills import chunks
out = {}
for g in range(1, 12):
    d = json.load(open(f'content/materials/grade-{g:02d}.json', encoding='utf-8'))
    for t in d['topics']:
        rules = [r for r in t.get('rules', []) if r.get('sourceType') == 'slovo-original']
        obs = [r for r in rules if r.get('example') and 6 <= len(r['example']) <= 150 and len(r['text']) <= 320]
        for k, ch in enumerate(chunks(obs, 3), 1):
            out.setdefault((g, t['n']), []).append(E(f'Открытие правила по примерам (серия {k})', 'basic' if g <= 6 else 'advanced',
                'Рассмотри примеры и подумай: что общего? Сформулируй правило своими словами, затем сверь с ответом.',
                [f'Примеры: {r["example"]}' for r in ch], [r['text'] for r in ch]))
        if rules:
            titles = [r['title'] for r in rules][:4]
            items = [f'Я могу объяснить правило «{x}» своими словами.' for x in titles] + ['Я могу привести три своих примера.', 'Я нахожу ошибку в чужом тексте и объясняю её.', 'Я знаю, где чаще всего ошибаюсь по этой теме.']
            ans = ['Да / не уверен / нет. Если «не уверен» или «нет» — вернись к памятке и к правилу, затем выполни серию «Комментированное письмо».'] * len(titles) + ['Да / не уверен / нет. Если «нет» — выполни серию «Открытие правила по примерам».', 'Да / не уверен / нет. Если «нет» — выполни серию «Верно или неверно?».', 'Запиши свои типичные ошибки — они попадут в повторение через 1, 3 и 7 дней.']
            pass  # листы самооценки убраны: проверяет репетитор, ученик себя не оценивает
            _unused = (E('Рефлексия: лист самооценки', 'basic', 'Оцени себя по теме честно и отметь: да / не уверен / нет.', items, ans))
by = {}
for (g, t), exs in out.items(): by.setdefault(g, {})[t] = exs
for g, T in by.items(): fill(g, {t: ([], exs) for t, exs in T.items()})
tag_all(); apply_tricks(); tag_all()
print('создано', sum(len(v) for v in out.values()))
