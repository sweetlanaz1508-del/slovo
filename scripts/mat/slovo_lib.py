# Общие функции для авторских материалов SLOVO (составлены Claude). Используют скрипты author_gNN.py
import json
SRC = 'Авторское SLOVO (составлено Claude 05.12.2026); норма — «Правила русской орфографии и пунктуации»; ждёт проверки преподавателем'
LV = {'basic': 'базовый', 'advanced': 'усложнённый', 'olympiad': 'олимпиадный'}
META = {'sourceType': 'slovo-original', 'verificationStatus': 'author-draft-needs-teacher-check', 'publishable': True, 'verbatim': False}
def R(title, text, example='', trick=''):
    r = {'title': title, 'text': text, 'example': example, 'src': SRC, **META}
    if trick: r['trick'] = trick
    return r
def E(kind, lvl, instr, items, answers):
    assert len(items) == len(answers), kind
    return {'kind': kind, 'level': LV[lvl], 'levelId': lvl, 'instr': instr, 'items': items, 'answers': answers, 'src': SRC, **META}
def apply(grade, T):
    f = f'content/materials/grade-{grade:02d}.json'
    d = json.load(open(f, encoding='utf-8'))
    for t in d['topics']:
        if t['n'] in T:
            rules, ex = T[t['n']]
            t['rules'] = [r for r in t.get('rules', []) if r.get('sourceType') != 'slovo-original'] + rules
            t['exercises'] = [e for e in t.get('exercises', []) if e.get('sourceType') != 'slovo-original'] + ex
    d['status'] = 'Авторские материалы SLOVO (составлены Claude) ждут проверки преподавателем; черновики ИИ без сверки убраны.'
    json.dump(d, open(f, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f, 'правил', sum(len(x.get('rules', [])) for x in d['topics']), 'упражнений', sum(len(x.get('exercises', [])) for x in d['topics']))

def add(grade, T):
    """Добавляет упражнения к темам, не трогая уже имеющиеся (повторный запуск не плодит дубли)."""
    f = f'content/materials/grade-{grade:02d}.json'
    d = json.load(open(f, encoding='utf-8'))
    have = {t['n'] for t in d['topics']}
    for n in T:
        if n not in have: print('ТЕМЫ НЕТ', grade, n)
    for t in d['topics']:
        if t['n'] in T:
            seen = {(e['kind'], e['instr']) for e in t.get('exercises', [])}
            t.setdefault('exercises', []).extend(e for e in T[t['n']] if (e['kind'], e['instr']) not in seen)
    json.dump(d, open(f, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f, 'упражнений', sum(len(x.get('exercises', [])) for x in d['topics']))


# ---------- теги ----------
FORM = [('диктант', 'диктант'), ('тест', 'тест'), ('повторение', 'повторение'), ('практика', 'практика'), ('редактирование', 'редактирование'), ('исправь', 'редактирование'), ('найди ошибку', 'редактирование'), ('текст', 'работа с текстом'), ('план', 'работа с текстом'), ('сжатие', 'работа с текстом'), ('заголовок', 'работа с текстом'), ('рассужд', 'работа с текстом'), ('сочинен', 'работа с текстом'), ('позиция', 'работа с текстом'), ('списывание', 'списывание'), ('разбор', 'разбор'), ('фишка', 'фишка'), ('средства выразительности', 'анализ текста'), ('речевые ошибки', 'речевые нормы'), ('грамматические ошибки', 'речевые нормы'), ('серия', 'тренажёр'), ('выбери', 'тест'), ('вставь', 'практика'), ('расставь', 'практика'), ('допиши', 'практика'), ('поставь', 'практика'), ('определи', 'практика')]
STAGES = [('открытие правила', 'Наблюдение', 'эвристическая беседа'), ('самооценк', 'Рефлексия', 'лист самооценки'), ('комментированное', 'Тренажёр', 'комментированное письмо'), ('предупредительный', 'Тренажёр', 'предупредительный диктант'), ('верно или неверно', 'Анализ ошибок', 'ловец ошибок'), ('найди и исправь', 'Анализ ошибок', 'ловец ошибок'), ('исправь', 'Анализ ошибок', 'ловец ошибок'), ('редактирование', 'Анализ ошибок', 'ловец ошибок'), ('активное припоминание', 'Повторение', 'активное припоминание'), ('смешанная практика', 'Смешанная практика', 'чередование тем'), ('повторение', 'Повторение', 'интервальное повторение'), ('контрольный диктант', 'Контроль', 'объяснительный диктант'), ('выборочный диктант', 'Тренажёр', 'выборочный диктант'), ('диктант с пропусками', 'Тренажёр', 'зрительный диктант'), ('диктант', 'Тренажёр', 'диктант по памяти'), ('тест', 'Контроль', 'мини-тест'), ('разбор', 'Образец', 'разбор по алгоритму'), ('сжат', 'Применение', 'работа с текстом'), ('изложение', 'Применение', 'работа с текстом'), ('план', 'Применение', 'работа с текстом'), ('заголовок', 'Применение', 'работа с текстом'), ('типы речи', 'Применение', 'работа с текстом'), ('тема', 'Применение', 'работа с текстом'), ('позиция', 'Применение', 'работа с текстом'), ('рассужд', 'Творческое', 'рассуждение по схеме'), ('сочинен', 'Творческое', 'рассуждение по схеме')]
def stage_of(kind):
    k = kind.lower()
    for key, st, me in STAGES:
        if key in k: return st, me
    return 'Тренажёр', 'тренажёр с ключом'
LVTAG = {'basic': 'база', 'advanced': 'усложнённый', 'olympiad': 'олимпиада'}
def tag_all():
    """Расставляет теги всем авторским заданиям и правилам: уровень, формат, класс, тема, экзамен."""
    import os
    for g in range(1, 12):
        f = f'content/materials/grade-{g:02d}.json'
        d = json.load(open(f, encoding='utf-8'))
        cur = json.load(open(f'content/curriculum/grade-{g:02d}.json', encoding='utf-8'))
        title = {t['n']: t['title'] for t in cur.get('topics', cur)}
        for t in d['topics']:
            base = [f'{g} класс', title.get(t['n'], '')]
            for e in t.get('exercises', []):
                if e.get('sourceType') != 'slovo-original': continue
                tg = [LVTAG.get(e.get('levelId'), '')] + base
                k = e['kind'].lower()
                tg += sorted({v for key, v in FORM if key in k}) or ['упражнение']
                if e.get('levelId') in ('advanced', 'olympiad'):
                    if g == 9: tg.append('ОГЭ')
                    if g >= 10: tg.append('ЕГЭ')
                if e.get('levelId') == 'olympiad': tg.append('повышенной сложности')
                st, me = stage_of(e['kind']); e['stage'] = st; e['method'] = me; tg += [st, me]
                e['tags'] = [x for i, x in enumerate(tg) if x and x not in tg[:i]]
            for r in t.get('rules', []):
                if r.get('sourceType') != 'slovo-original': continue
                tg = ['правило'] + base + (['фишка'] if r.get('trick') else [])
                r['tags'] = [x for i, x in enumerate(tg) if x and x not in tg[:i]]
        json.dump(d, open(f, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

def fill(grade, T):
    """T[n] = ([правила], [упражнения]) — дописывает в тему, не дублируя."""
    f = f'content/materials/grade-{grade:02d}.json'
    d = json.load(open(f, encoding='utf-8'))
    have = {t['n'] for t in d['topics']}
    for n in T:
        if n not in have: print('ТЕМЫ НЕТ', grade, n)
    for t in d['topics']:
        if t['n'] in T:
            rules, ex = T[t['n']]
            sr = {r['title'] for r in t.get('rules', [])}
            se = {(e['kind'], e['instr']) for e in t.get('exercises', [])}
            t.setdefault('rules', []).extend(r for r in rules if r['title'] not in sr)
            t.setdefault('exercises', []).extend(e for e in ex if (e['kind'], e['instr']) not in se)
    json.dump(d, open(f, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
