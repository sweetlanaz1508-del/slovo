#!/usr/bin/env python3 -I
"""Разбивает текст методического документа (Markdown из Dropbox Paper) на фрагменты пакета импорта SLOVO.
Текст не переписывается. Статусы проверки пакет передать не может: платформа ставит pending/unverified."""
import json, re, sys

def kind_role(title):
    t = title.lower()
    if re.search(r'ключ', t): return 'assessment', 'assessment'
    if re.search(r'диагност|критерии|рубрик|оцениван', t): return 'assessment', 'assessment'
    if re.search(r'контрастн|пример', t): return 'example', 'example'
    if re.search(r'практик|упражнен|тренировоч|задани|карточк|банк', t): return 'exercise', 'practice'
    if re.search(r'объяснен|алгоритм|правил|микрошаг|памятк', t): return 'rule', 'explain'
    if re.search(r'нормативн|источник|реестр|кодификатор|трассировк', t): return 'reference', 'reference'
    return 'methodology', 'methodology'

def split_paper(text, module_re, default_module, skip=lambda module, title: False):
    heads = list(re.finditer(r'^(#{1,4}) +(.*)$', text, re.M))
    out, module, mtitle = [], default_module, default_module
    for i, h in enumerate(heads):
        title = h.group(2).strip()
        end = heads[i + 1].start() if i + 1 < len(heads) else len(text)
        body = text[h.end():end].strip('\n').strip()
        m = re.search(module_re, title) if len(h.group(1)) <= 2 else None
        if m:
            module, mtitle = m.group(1), title
            if len(body) < 40: continue
            title_f = 'Вводная часть'
        else:
            title_f = title or 'Без названия'
        if skip(module, title_f): continue
        if len(body) < 20: continue
        out.append({'module': module, 'moduleTitle': mtitle, 'title': title_f, 'content': body})
    return out

def package(frags, source, grade_min, grade_max, subject, base_tags=('DRAFT',), skill=lambda m: m):
    res = []
    for f in frags:
        k, r = kind_role(f['title'])
        content = f['content'].replace('\r\n', '\n')
        parts = [content[i:i + 28000] for i in range(0, len(content), 28000)] or ['']
        for n, c in enumerate(parts):
            res.append({'kind': k, 'role': r, 'title': f"{f['module']} · {f['title']}"[:480] + (f' (ч. {n+1})' if len(parts) > 1 else ''),
                        'content': c, 'subject': subject, 'gradeMin': grade_min, 'gradeMax': grade_max,
                        'section': f['title'][:480], 'topic': f['moduleTitle'][:480], 'skillName': skill(f['module'])[:190],
                        'tags': [*base_tags, f['module'][:70]]})
    return {'schemaVersion': 1, 'source': source, 'fragments': res}
