# Убирает дубли: если у двух упражнений одной темы и одного вида совпадает половина примеров, остаётся более новое.
import json, glob
n = 0
for f in sorted(glob.glob('content/materials/grade-*.json')):
    d = json.load(open(f, encoding='utf-8'))
    for t in d['topics']:
        ex = t.get('exercises', []); drop = set()
        for i, a in enumerate(ex):
            sa = set(a['items'])
            for j in range(i + 1, len(ex)):
                b = ex[j]
                if a['kind'] != b['kind'] or not sa: continue
                ov = len(sa & set(b['items']))
                if ov and ov >= 0.5 * min(len(sa), len(b['items'])): drop.add(i)
        if drop:
            n += len(drop); t['exercises'] = [e for k, e in enumerate(ex) if k not in drop]
    open(f, 'w', encoding='utf-8').write(json.dumps(d, ensure_ascii=False, indent=1) + '\n')
print('удалено дублей', n)
