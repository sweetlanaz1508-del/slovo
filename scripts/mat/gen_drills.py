# Генератор тренажёров: из проверенных списков строит серии упражнений разных форматов.
import sys, random; sys.path.insert(0, 'scripts/mat')
from slovo_lib import E, fill, tag_all
from tricks import apply_tricks
import gen_data as D
SW = ['стол', 'книга', 'парта', 'ручка', 'лампа', 'мышь', 'сон', 'шар']   # нейтральные слова для выборочного диктанта
def chunks(lst, n):
    return [lst[i:i + n] for i in range(0, len(lst), n) if len(lst[i:i + n]) >= 3]
def mask(word, idx): return word[:idx] + '_' + word[idx + 1:]
VPAIR = {'а': 'о', 'о': 'а', 'е': 'и', 'и': 'е'}
CPAIR = dict(zip('бпвфгкдтжшзс', 'пбфвкгтджшсз'))
def series(name, idx, lvl, instr, items, answers, grade, topic, out):
    out.setdefault((grade, topic), []).append(E(f'{name} (серия {idx})', lvl, instr, items, answers))
def build(spec):
    out = {}
    for ds, places in spec:
        for grade, topic, kinds in places:
            run(ds, grade, topic, kinds, out)
    return out
def run(ds, grade, topic, kinds, out):
    rnd = random.Random(f'{ds}-{grade}-{topic}')
    if ds == 'vowel':
        data = D.VOWEL[:]; rnd.shuffle(data)
        for k, ch in enumerate(chunks(data, 6), 1):
            if 'fill' in kinds: series('Вставь безударную гласную', k, 'basic', 'Вставь пропущенную букву и подбери проверочное слово.', [mask(w, i) for w, c, i in ch], [f'{w} ({c})' for w, c, i in ch], grade, topic, out)
            if 'choose' in kinds: series('Выбери верное написание', k, 'basic', 'Выбери верное написание.', [f'{w[:i] + VPAIR[w[i]] + w[i+1:]} / {w}' for w, c, i in ch], [w for w, c, i in ch], grade, topic, out)
            if 'error' in kinds: series('Найди и исправь ошибку', k, 'advanced', 'Каждое слово написано с ошибкой. Исправь и подбери проверочное слово.', [w[:i] + VPAIR[w[i]] + w[i+1:] for w, c, i in ch], [f'{w} ({c})' for w, c, i in ch], grade, topic, out)
            if 'select' in kinds:
                mix = ch[:3] + [(x, '', 0) for x in rnd.sample(SW, 3)]; rnd.shuffle(mix)
                series('Выборочный диктант', k, 'advanced', 'Выпиши слова с безударной гласной в корне, которую нужно проверять.', [w for w, c, i in mix], [f'выписать ({c})' if c else 'не выписывать (гласная ударная)' for w, c, i in mix], grade, topic, out)
    elif ds == 'paired':
        data = D.PAIRED[:]; rnd.shuffle(data)
        for k, ch in enumerate(chunks(data, 6), 1):
            if 'fill' in kinds: series('Парные согласные на конце слова', k, 'basic', 'Допиши букву на конце слова и подбери проверочное слово.', [w[:-1] + '_' for w, c in ch], [f'{w} ({c})' for w, c in ch], grade, topic, out)
            if 'choose' in kinds: series('Выбери верное написание', k, 'basic', 'Выбери верное написание на конце слова.', [f'{w[:-1] + CPAIR[w[-1]]} / {w}' for w, c in ch], [w for w, c in ch], grade, topic, out)
            if 'error' in kinds: series('Найди и исправь ошибку', k, 'advanced', 'Каждое слово написано с ошибкой. Исправь и объясни проверкой.', [w[:-1] + CPAIR[w[-1]] for w, c in ch], [f'{w} ({c})' for w, c in ch], grade, topic, out)
    elif ds == 'silent':
        data = D.SILENT
        for k, ch in enumerate(chunks(data, 5), 1):
            def m(w, l):
                return w.replace(l, '_', 1)
            if 'fill' in kinds: series('Непроизносимые согласные', k, 'basic', 'Допиши пропущенную согласную и подбери проверочное слово.', [m(w, l) for w, c, l in ch], [f'{w} ({c})' for w, c, l in ch], grade, topic, out)
            if 'error' in kinds: series('Найди и исправь ошибку', k, 'advanced', 'В слове лишняя или пропущена буква. Исправь по проверочному слову.', [w.replace(l, '', 1) for w, c, l in ch], [f'{w} ({c})' for w, c, l in ch], grade, topic, out)
    elif ds == 'zhi':
        data = D.ZHI[:]
        data = [x for i, x in enumerate(data) if x not in data[:i]]
        for k, ch in enumerate(chunks(data, 6), 1):
            def zm(w, c):
                j = w.index(c); return w[:j + 1] + '_' + w[j + 2:]
            if 'fill' in kinds: series('Жи–ши, ча–ща, чу–щу', k, 'basic', 'Допиши пропущенную букву.', [zm(w, c) for w, c in ch], [w for w, c in ch], grade, topic, out)
            if 'select' in kinds: series('Выборочный диктант', k, 'advanced', 'Выпиши слова с сочетаниями жи–ши, ча–ща, чу–щу.', [w for w, c in ch[:4]] + SW[:2], ['выписать'] * len(ch[:4]) + ['не выписывать'] * 2, grade, topic, out)
    elif ds == 'soft':
        data = D.SOFT[:]; rnd.shuffle(data)
        for k, ch in enumerate(chunks(data, 5), 1):
            if 'fill' in kinds: series('Ь после шипящих', k, 'basic', 'Поставь ь, если нужно, определи род.', [w if not b else w[:-1] + '_' for w, b, r in ch], [f'{w} ({r} род, {"ь пишется" if b else "ь не пишется"})' for w, b, r in ch], grade, topic, out)
    elif ds == 'pre':
        data = D.PRE[:]; rnd.shuffle(data)
        for k, ch in enumerate(chunks(data, 6), 1):
            if 'fill' in kinds: series('Пре- или при-', k, 'basic', 'Допиши пропущенную букву и объясни значение приставки.', [w[:2] + '_' + w[3:] for w, p, v in ch], [f'{w} ({v})' for w, p, v in ch], grade, topic, out)
            if 'choose' in kinds: series('Выбери верное написание', k, 'advanced', 'Выбери верное написание.', [f'{("пре" if p == "при" else "при") + w[3:]} / {w}' for w, p, v in ch], [w for w, p, v in ch], grade, topic, out)
    elif ds == 'zs':
        data = D.ZS[:]; rnd.shuffle(data)
        for k, ch in enumerate(chunks(data, 5), 1):
            def zmk(w):
                for pre in ('без', 'бес', 'воз', 'вос', 'раз', 'рас', 'из', 'ис'):
                    if w.startswith(pre): return pre[:-1] + '_' + w[len(pre):]
            if 'fill' in kinds: series('Приставки на з и с', k, 'basic', 'Допиши з или с и объясни выбор.', [zmk(w) for w, c, e in ch], [f'{w} ({e})' for w, c, e in ch], grade, topic, out)
    elif ds == 'conj':
        data = D.CONJ[:]; rnd.shuffle(data)
        for k, ch in enumerate(chunks(data, 7), 1):
            if 'fill' in kinds: series('Определи спряжение', k, 'advanced', 'Определи спряжение глагола (I или II).', [w for w, c in ch], [f'{c} спряжение' for w, c in ch], grade, topic, out)
    elif ds == 'tsya':
        data = D.TSYA[:]; rnd.shuffle(data)
        for k, ch in enumerate(chunks(data, 5), 1):
            if 'fill' in kinds: series('-тся и -ться', k, 'basic', 'Допиши окончание и задай вопрос.', [w for w, a, q in ch], [w.replace('_', a) + f' ({q})' for w, a, q in ch], grade, topic, out)
    elif ds == 'nn':
        data = D.NN[:]; rnd.shuffle(data)
        for k, ch in enumerate(chunks(data, 5), 1):
            if 'fill' in kinds: series('Н и НН', k, 'advanced', 'Допиши н или нн и объясни.', [w for w, a, r in ch], [w.replace('_', a, 1) + f' ({r})' if False else f'{a} ({r})' for w, a, r in ch], grade, topic, out)
    elif ds == 'stress':
        data = D.STRESS[:]; rnd.shuffle(data)
        for k, ch in enumerate(chunks(data, 6), 1):
            if 'fill' in kinds: series('Поставь ударение', k, 'basic', 'Поставь ударение (ударная гласная — заглавная).', [w for w, a in ch], [a for w, a in ch], grade, topic, out)
            if 'choose' in kinds: series('Выбери верное ударение', k, 'advanced', 'Выбери слово с верным ударением.', [f'{a.swapcase() if False else w} — {a}' for w, a in ch], [a for w, a in ch], grade, topic, out)
    elif ds == 'alt':
        data = D.ALT[:]; rnd.shuffle(data)
        for k, ch in enumerate(chunks(data, 5), 1):
            if 'fill' in kinds: series('Чередующиеся гласные', k, 'advanced', 'Допиши пропущенную гласную и объясни.', [w for w, a, r in ch], [f'{w.replace("_", a)} ({r})' for w, a, r in ch], grade, topic, out)
    elif ds == 'ne':
        data = D.NE[:]; rnd.shuffle(data)
        for k, ch in enumerate(chunks(data, 5), 1):
            if 'fill' in kinds: series('Не слитно или раздельно', k, 'advanced', 'Определи, как пишется слово или выражение (слитно / раздельно), и объясни.', [w.replace('не ', '(не) ', 1) if w.startswith('не ') else '(не)' + w[2:] for w, a, r in ch], [f'{w} — {a} ({r})' for w, a, r in ch], grade, topic, out)
    elif ds == 'sep':
        data = D.SEP[:]
        for k, ch in enumerate(chunks(data, 4), 1):
            if 'fill' in kinds: series('Разделительные ь и ъ', k, 'basic', 'Вставь ь или ъ.', [w for w, a in ch], [w.replace('_', a) for w, a in ch], grade, topic, out)
    elif ds == 'alpha':
        W = ['арбуз','берёза','ваза','гриб','дом','ель','ёж','жук','зима','игла','кот','лиса','мама','нос','окно','парта','рыба','сад','тетрадь','утка','флаг','хлеб','цветок','чайка','шарф','щука','яблоко','ёлка','ива','лук']
        key = lambda w: [('абвгдеёжзийклмнопрстуфхцчшщъыьэюя'.index(c)) for c in w]
        for k in range(5):
            items, ans = [], []
            for _ in range(5):
                tri = rnd.sample(W, 3); items.append(', '.join(tri)); ans.append(', '.join(sorted(tri, key=key)))
            series('Алфавитный порядок', k + 1, 'basic', 'Расставь слова по алфавиту.', items, ans, grade, topic, out)
    elif ds.startswith('pairs:'):
        name, instr, lvl, size, entries = D.PAIRS[ds[6:]]
        data = entries[:]; rnd.shuffle(data)
        for k, ch in enumerate(chunks(data, size), 1):
            series(name, k, lvl, instr, [a for a, b in ch], [b for a, b in ch], grade, topic, out)
    elif ds.startswith('punct:'):
        data = D.PUNCT[ds[6:]][:]; rnd.shuffle(data)
        for k, ch in enumerate(chunks(data, 4), 1):
            series('Расставь знаки препинания', k, 'advanced' if grade >= 7 else 'basic', 'Спиши и расставь знаки препинания.', [a for a, b in ch], [b for a, b in ch], grade, topic, out)
            if grade >= 8 and len(ch) >= 4:
                series('Практика: найди границы частей', k, 'olympiad', 'Поставь знаки и объясни, почему здесь нужна запятая (или нет).', [a for a, b in ch], [b for a, b in ch], grade, topic, out)

SPEC2 = [
 ('pairs:paronyms', [(6, 4, []), (10, 6, [])]),
 ('pairs:phras', [(4, 4, []), (5, 7, []), (10, 6, [])]),
 ('pairs:syn', [(2, 7, []), (3, 3, []), (5, 7, [])]),
 ('pairs:ant', [(2, 7, []), (3, 3, []), (5, 7, [])]),
 ('pairs:union', [(7, 14, [])]),
 ('pairs:gender', [(3, 6, []), (5, 10, []), (10, 8, [])]),
 ('pairs:decl', [(4, 7, []), (5, 10, [])]),
 ('pairs:case', [(3, 6, []), (5, 10, []), (6, 6, [])]),
 ('pairs:dict', [(2, 11, []), (3, 11, []), (4, 14, [])]),
 ('pairs:base', [(3, 10, []), (8, 9, [])]),
 ('pairs:onecomp', [(8, 11, [])]),
 ('pairs:subcl', [(9, 9, [])]),
 ('pairs:partic', [(7, 9, [])]),
 ('pairs:gerund', [(7, 10, [])]),
]
SPEC3 = [
 ('alpha', [(1, 4, []), (2, 5, []), (3, 1, [])]),
 ('pairs:syll', [(1, 3, []), (2, 5, [])]),
 ('pairs:pos', [(2, 9, []), (3, 5, []), (4, 6, []), (5, 9, [])]),
 ('pairs:caps', [(1, 5, []), (2, 11, [])]),
 ('pairs:tropes', [(6, 4, []), (7, 3, []), (9, 4, []), (10, 6, []), (11, 3, []), (11, 14, [])]),
 ('pairs:plain', [(10, 3, []), (11, 1, [])]),
 ('pairs:gramerr', [(10, 8, []), (11, 4, []), (11, 5, [])]),
]
SPEC = [
 ('vowel', [(2, 11, ['fill', 'choose']), (3, 11, ['fill', 'choose', 'error', 'select']), (4, 14, ['fill', 'error', 'select']), (5, 6, ['fill', 'choose', 'error', 'select'])]),
 ('paired', [(2, 2, ['fill', 'choose']), (2, 11, ['fill', 'error']), (3, 11, ['fill', 'choose', 'error']), (3, 2, ['fill', 'choose']), (5, 5, ['fill', 'choose', 'error']), (5, 6, ['fill', 'error'])]),
 ('silent', [(4, 14, ['fill', 'error']), (5, 6, ['fill', 'error'])]),
 ('zhi', [(1, 5, ['fill', 'select']), (2, 11, ['fill', 'select']), (5, 6, ['fill'])]),
 ('soft', [(5, 10, ['fill']), (6, 6, ['fill'])]),
 ('pre', [(5, 8, ['fill', 'choose']), (6, 5, ['fill', 'choose']), (10, 9, ['fill', 'choose'])]),
 ('zs', [(5, 8, ['fill']), (10, 9, ['fill'])]),
 ('conj', [(4, 10, ['fill']), (5, 12, ['fill'])]),
 ('tsya', [(3, 9, ['fill']), (4, 10, ['fill']), (5, 12, ['fill']), (6, 10, ['fill'])]),
 ('nn', [(6, 7, ['fill']), (7, 9, ['fill']), (10, 8, ['fill'])]),
 ('stress', [(2, 6, ['fill']), (4, 3, ['fill', 'choose']), (5, 5, ['fill', 'choose']), (10, 5, ['fill', 'choose'])]),
 ('alt', [(5, 6, ['fill']), (6, 5, ['fill']), (10, 9, ['fill'])]),
 ('ne', [(5, 12, ['fill']), (6, 6, ['fill']), (7, 11, ['fill'])]),
 ('sep', [(2, 4, ['fill']), (5, 6, ['fill'])]),
 ('punct:спп', [(9, 8, []), (9, 9, []), (11, 11, [])]),
 ('punct:однородные', [(3, 12, []), (4, 12, []), (8, 12, []), (11, 10, [])]),
 ('punct:обращение', [(5, 13, [])]),
 ('punct:вводные', [(8, 14, [])]),
 ('punct:обособление', [(8, 13, []), (7, 9, [])]),
 ('punct:ссп', [(9, 7, []), (11, 11, [])]),
 ('punct:речь', [(5, 13, []), (9, 13, []), (11, 12, [])]),
]
if __name__ == '__main__':
    res = build(SPEC + SPEC2 + SPEC3)
    by = {}
    for (g, t), exs in res.items(): by.setdefault(g, {})[t] = exs
    n = 0
    for g, T in by.items():
        fill(g, {t: ([], exs) for t, exs in T.items()}); n += sum(len(x) for x in T.values())
    tag_all(); apply_tricks(); tag_all()
    print('создано упражнений', n)
