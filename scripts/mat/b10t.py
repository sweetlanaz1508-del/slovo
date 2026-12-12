exec(open('scripts/mat/bulk.py', encoding='utf-8').read())
exec(open('scripts/mat/textbank2.py', encoding='utf-8').read())
def q(t): return '«' + ' '.join(t['s']) + '»'
def numbered(ss): return '«' + ' '.join(f'({i+1}) {x}' for i, x in enumerate(ss)) + '»'
def opts(correct, wrong, k):
    o = wrong[:]; pos = k % 3; o.insert(pos, correct)
    return ' '.join(f'{i+1}) {x}' for i, x in enumerate(o)) + f' = {pos+1}'
def build():
    typ, tema, odd, link, style, feat, slip = [], [], [], [], [], [], []
    for k, t in enumerate(BANK):
        if 'type' in t: typ.append(f"Тип речи: {q(t)} = {t['type']}")
        tema.append(f"Выбери верную формулировку темы: {q(t)} {opts(t['tema'][0], t['tema'][1:], k)}")
        o = ODD[k % len(ODD)]; pos = 1 + (k % max(1, len(t['s']) - 1))
        ss = t['s'][:pos] + [o] + t['s'][pos:]
        odd.append(f"Найди лишнее предложение: {numbered(ss)} = {pos+1}")
        if 'link' in t:
            i, m = t['link']
            link.append(f"Как связаны предложения {i} и {i+1}: {q(t)} = {m}")
        style.append(f"Стиль текста: {q(t)} = {t['style']}")
        others = [v for s_, v in FEATURE.items() if s_ != t['style']]
        feat.append(f"Какой признак подтверждает стиль: {q(t)} {opts(FEATURE[t['style']], [others[k % 4], others[(k + 1) % 4]], k + 1)}")
        if 'slip' in t:
            i, w, sent = t['slip']
            ss = t['s'][:i - 1] + [sent] + t['s'][i:]
            slip.append(f"Какое слово или сочетание нарушает стиль: {numbered(ss)} = {w}")
    return typ, tema, odd, link, style, feat, slip
typ, tema, odd, link, style, feat, slip = build()
G = 10
put(G, 12,
 ('Тип речи по тексту', 'Определи тип речи текста: описание, повествование или рассуждение.', typ),
 ('Тема текста', 'Выбери верную формулировку темы. Напиши номер.', tema),
 ('Лишнее предложение', 'Одно предложение не связано с темой текста. Напиши его номер.', odd),
 ('Способ связи предложений', 'Определи, как связаны предложения: повтор слова, местоимение, союз.', link))
G = 11
put(G, 13,
 ('Определи стиль текста', 'Определи стиль текста: научный, публицистический, официально-деловой, разговорный или художественный.', style),
 ('Признак стиля', 'Какой признак подтверждает стиль текста? Напиши номер.', feat),
 ('Слово, нарушающее стиль', 'В тексте есть слово, нарушающее стиль. Выпиши его.', slip))
