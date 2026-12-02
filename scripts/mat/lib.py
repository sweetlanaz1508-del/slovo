import json, os
ROOT = '/home/claude/slovo-v2/content/materials/'
RS = 'Пересказ ИИ по традиции школьного курса (Розенталь; учебники класса) — сверить с изданием'
ES = 'Составлено ИИ'
def R(title, text, example=''):
    return {"title": title, "text": text, "example": example, "src": RS, "verbatim": False}
def X(kind, level, instr, pairs):
    return {"kind": kind, "level": level, "instr": instr, "items": [a for a, b in pairs], "answers": [b for a, b in pairs], "src": ES, "verbatim": False}
def save(grade, n, rules, exs):
    f = ROOT + 'grade-%02d.json' % grade
    d = json.load(open(f, encoding='utf8')) if os.path.exists(f) else {"grade": grade, "status": "Черновик ИИ: правила изложены по традиции школьного курса (Розенталь, советские учебники), упражнения составлены ИИ; не сверено с первоисточником.", "topics": []}
    d['topics'] = [t for t in d['topics'] if t['n'] != n] + [{"n": n, "rules": rules, "exercises": exs}]
    d['topics'].sort(key=lambda t: t['n'])
    json.dump(d, open(f, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
