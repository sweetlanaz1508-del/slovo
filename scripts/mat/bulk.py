# Массовое пополнение упражнений: короткие пары «задание = ответ», нарезаются на серии по 10 примеров.
import sys; sys.path.insert(0, 'scripts/mat')
from slovo_lib import E, add, tag_all

def series(kind, instr, pairs, lvl='basic', size=10):
    """pairs: список строк «задание=ответ». Возвращает серии упражнений по size примеров."""
    items = [p.split('=', 1)[0].strip() for p in pairs]
    ans = [p.split('=', 1)[1].strip() for p in pairs]
    out = []
    for k in range(0, len(items), size):
        a, b = items[k:k + size], ans[k:k + size]
        if len(a) < 4 and out:  # хвост присоединяем к предыдущей серии
            out[-1]['items'] += a; out[-1]['answers'] += b; continue
        n = k // size + 1
        ex = E(kind, lvl, instr + (f' (серия {n})' if len(items) > size else ''), a, b); ex['gen'] = 'bulk'; out.append(ex)
    return out

def put(grade, topic, *blocks):
    import json
    f = f'content/materials/grade-{grade:02d}.json'
    d = json.load(open(f, encoding='utf-8'))
    for t in d['topics']:  # повторный запуск заменяет прежние серии этих же заданий
        if t['n'] == topic:
            mine = [(b[0], b[1]) for b in blocks]
            t['exercises'] = [e for e in t.get('exercises', []) if not (e.get('sourceType') == 'slovo-original' and any(e['kind'] == k and (e['instr'].startswith(i.rstrip('.')) or e.get('gen') == 'bulk') for k, i in mine))]
    open(f, 'w', encoding='utf-8').write(json.dumps(d, ensure_ascii=False, indent=1) + '\n')
    ex = []
    for b in blocks: ex += series(*b)
    add(grade, {topic: ex})

def B(words):
    """«стекл[я]ный» → задание «стекл_ный», ответ «я»."""
    import re
    out = []
    for w in words:
        m = re.search(r'\[([^\]]*)\]', w)
        out.append(f"{re.sub(r'\[[^\]]*\]', '_', w)} = {m.group(1)}")
    return out
def YN(pairs):
    """[(утверждение, True/False)] → «утверждение = да/нет»."""
    return [f"{a} = {'да' if v else 'нет'}" for a, v in pairs]
