# Общие функции для авторских материалов SLOVO (составлены Claude). Используют скрипты author_gNN.py
import json
SRC = 'Авторское SLOVO (составлено Claude 05.12.2026); норма — «Правила русской орфографии и пунктуации»; ждёт проверки преподавателем'
LV = {'basic': 'базовый', 'advanced': 'усложнённый', 'olympiad': 'олимпиадный'}
META = {'sourceType': 'slovo-original', 'verificationStatus': 'author-draft-needs-teacher-check', 'publishable': True, 'verbatim': False}
def R(title, text, example=''):
    return {'title': title, 'text': text, 'example': example, 'src': SRC, **META}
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
