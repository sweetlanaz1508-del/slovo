# Методические форматы: комментированное письмо, «верно/неверно» (ловец ошибок), предупредительный диктант,
# активное припоминание по правилам, смешанная практика (чередование тем). Всё строится из проверенных данных.
import sys, json, random; sys.path.insert(0, 'scripts/mat')
from slovo_lib import E, fill, tag_all
from tricks import apply_tricks
import gen_data as D
from gen_drills import chunks, mask, VPAIR, CPAIR
def comment_vowel(w, c, i): return f'Пишу «{w}»: безударная гласная; проверяю словом «{c}» — в нём гласная ударная; пишу «{w[i]}».'
def comment_paired(w, c): return f'Пишу «{w}»: на конце слышу [{CPAIR[w[-1]]}]; проверяю: «{c}» — слышу «{w[-1]}»; значит, пишу «{w[-1]}».'
def comment_pre(w, p, v): return f'Пишу «{w}»: приставка значит «{v}», поэтому {p}-.'
def comment_zs(w, c, e): return f'Пишу «{w}»: после приставки {e}, поэтому «{c}».'
def comment_conj(w, c): return f'Глагол «{w}»: {c} спряжение.'
out = {}
def put(g, t, e): out.setdefault((g, t), []).append(e)
def build_series():
    PLACES = {
     'vowel': [(2, 11), (3, 11), (4, 14), (5, 6)],
     'paired': [(2, 2), (3, 11), (5, 5)],
     'pre': [(5, 8), (6, 5), (10, 9)],
     'zs': [(5, 8), (10, 9)],
    }
    for g, t in PLACES['vowel']:
        data = D.VOWEL[:]; random.Random(f'cv{g}').shuffle(data)
        for k, ch in enumerate(chunks(data, 4), 1):
            put(g, t, E(f'Комментированное письмо (серия {k})', 'basic', 'Пиши слово и комментируй вслух по образцу: «Пишу… ; проверяю словом… ; пишу букву…».', [mask(w, i) for w, c, i in ch], [comment_vowel(w, c, i) for w, c, i in ch]))
        for k, ch in enumerate(chunks(data, 5), 1):
            items, ans = [], []
            for n, (w, c, i) in enumerate(ch):
                if n % 2 == 0: items.append(f'{w[:i] + VPAIR[w[i]] + w[i+1:]}'); ans.append(f'Неверно. Правильно: «{w}» (проверка: {c}).')
                else: items.append(w); ans.append('Верно.')
            put(g, t, E(f'Верно или неверно? (серия {k})', 'advanced', 'Определи, верно ли написано слово. Если неверно — исправь и назови проверочное слово.', items, ans))
        for k, ch in enumerate(chunks(data, 5), 1):
            put(g, t, E(f'Предупредительный диктант (серия {k})', 'basic', 'Перед записью найди «опасное место» в слове и объясни, как проверить. Затем запиши слово.', [w for w, c, i in ch], [f'Опасное место — «{w[i]}» (безударная гласная); проверка: {c}.' for w, c, i in ch]))
    for g, t in PLACES['paired']:
        data = D.PAIRED[:]; random.Random(f'cp{g}{t}').shuffle(data)
        for k, ch in enumerate(chunks(data, 4), 1):
            put(g, t, E(f'Комментированное письмо: парные согласные (серия {k})', 'basic', 'Пиши слово и комментируй вслух: «Пишу…; слышу…; проверяю…; пишу…».', [w[:-1] + '_' for w, c in ch], [comment_paired(w, c) for w, c in ch]))
        for k, ch in enumerate(chunks(data, 5), 1):
            items, ans = [], []
            for n, (w, c) in enumerate(ch):
                if n % 2 == 0: items.append(w[:-1] + CPAIR[w[-1]]); ans.append(f'Неверно. Правильно: «{w}» (проверка: {c}).')
                else: items.append(w); ans.append('Верно.')
            put(g, t, E(f'Верно или неверно: парные согласные (серия {k})', 'advanced', 'Определи, верно ли написано слово. Если неверно — исправь и назови проверочное слово.', items, ans))
    for g, t in PLACES['pre']:
        data = D.PRE[:]; random.Random(f'cpre{g}').shuffle(data)
        for k, ch in enumerate(chunks(data, 4), 1):
            put(g, t, E(f'Комментированное письмо: пре- и при- (серия {k})', 'advanced', 'Пиши слово и комментируй: значение приставки → буква.', [w[:2] + '_' + w[3:] for w, p, v in ch], [comment_pre(w, p, v) for w, p, v in ch]))
    for g, t in PLACES['zs']:
        data = D.ZS[:]; random.Random(f'czs{g}').shuffle(data)
        def zmk(w):
            for pre in ('без', 'бес', 'воз', 'вос', 'раз', 'рас', 'из', 'ис'):
                if w.startswith(pre): return pre[:-1] + '_' + w[len(pre):]
        for k, ch in enumerate(chunks(data, 4), 1):
            put(g, t, E(f'Комментированное письмо: приставки на з и с (серия {k})', 'advanced', 'Пиши слово и комментируй: что идёт после приставки → буква.', [zmk(w) for w, c, e in ch], [comment_zs(w, c, e) for w, c, e in ch]))
    # активное припоминание: вопросы по правилам темы (из текстов правил)
    for g in range(1, 12):
        d = json.load(open(f'content/materials/grade-{g:02d}.json', encoding='utf-8'))
        for t in d['topics']:
            rules = [r for r in t.get('rules', []) if r.get('sourceType') == 'slovo-original' and len(r['text']) <= 300]
            for k, ch in enumerate(chunks(rules, 4), 1):
                put(g, t['n'], E(f'Активное припоминание (серия {k})', 'basic' if g <= 6 else 'advanced', 'Закрой правила и расскажи по памяти. Затем сверь с ответом.', [f'Расскажи правило: «{r["title"]}»' for r in ch], [r['text'] + (f' Фишка: {r["trick"]}' if r.get('trick') else '') for r in ch]))
build_series()
# смешанная практика: чередование разных тем класса
def mixed():
    for g in range(1, 12):
        d = json.load(open(f'content/materials/grade-{g:02d}.json', encoding='utf-8'))
        pool = []
        for t in d['topics']:
            for e in t.get('exercises', []):
                if e.get('sourceType') != 'slovo-original' or e['levelId'] not in ('basic', 'advanced') or e['items'].__len__() < 3: continue
                if any(w in e['kind'].lower() for w in ('диктант', 'изложение', 'сочинение', 'разбор', 'рассужд', 'текст', 'план', 'памят', 'припоминание', 'сжат')): continue
                for it, an in zip(e['items'], e['answers']):
                    if len(it) <= 120 and len(an) <= 140: pool.append((t['n'], e['instr'].split('.')[0].strip(), it, an))
        if not pool: continue
        by = {}
        for p in pool: by.setdefault(p[0], []).append(p)
        topics = sorted(by, key=lambda n: -len(by[n]))
        if len(topics) < 3: continue
        host = topics[0]
        rnd = random.Random(f'mix{g}')
        for k in range(1, 4):
            chosen = []
            for tn in rnd.sample(topics, min(6, len(topics))):
                chosen.append(rnd.choice(by[tn]))
            rnd.shuffle(chosen)
            put(g, host, E(f'Смешанная практика (серия {k})', 'advanced', 'Чередование тем: у каждого задания своя инструкция в скобках. Выполни и проверь по ключу.', [f'({i}) {it}' for tn, i, it, an in chosen], [an for tn, i, it, an in chosen]))
mixed()
by = {}
for (g, t), exs in out.items(): by.setdefault(g, {})[t] = exs
for g, T in by.items(): fill(g, {t: ([], exs) for t, exs in T.items()})
tag_all(); apply_tricks(); tag_all()
print('создано', sum(len(v) for v in out.values()))
