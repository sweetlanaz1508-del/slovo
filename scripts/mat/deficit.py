# Сколько примеров не хватает до 20 на каждое правило темы (практика без диктантов/сочинений)
import json, sys
P = ('Диктант', 'Изложение', 'Сочинение', 'Устный ответ')
grades = [int(x) for x in sys.argv[1:]] or range(1, 12)
tot = 0
for g in grades:
    d = json.load(open(f'content/materials/grade-{g:02d}.json')); c = json.load(open(f'content/curriculum/grade-{g:02d}.json'))
    title = {t['n']: t['title'] for t in c['topics']}
    for t in d['topics']:
        r = len(t.get('rules', []))
        if not r: continue
        it = sum(len(e['items']) for e in t.get('exercises', []) if e['kind'] not in P)
        need = max(0, 20 * r - it); tot += need
        if need: print(g, t['n'], title.get(t['n'], '')[:40], 'правил', r, 'есть', it, 'нужно ещё', need, '|', ' / '.join(x['title'][:40] for x in t['rules']))
print('ВСЕГО нужно ещё', tot)
