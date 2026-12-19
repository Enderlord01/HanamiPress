"""Rigenera translations/<lingua>.json da _<lingua>_source.py.
Uso: python3 translations/make_lang.py en   (oppure fr)
Le chiavi abbreviate (inizio di un testo lungo) vengono completate con i testi italiani presenti nel sito."""
import json, sys, os, importlib
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, here)
lang = sys.argv[1]
S = importlib.import_module('_%s_source' % lang)
path = os.path.join(here, lang + '.json')
old = json.load(open(path, encoding='utf-8')) if os.path.exists(path) else {'html': {}, 'js': {}}
mp = os.path.join(here, 'missing-%s.json' % lang)
missing = json.load(open(mp, encoding='utf-8')) if os.path.exists(mp) else {}
# i testi italiani: dal file inglese (che e' completo) per completare le chiavi abbreviate
ref = json.load(open(os.path.join(here, 'en.json'), encoding='utf-8'))['html'] if os.path.exists(os.path.join(here, 'en.json')) else {}
universe = set(missing) | set(ref)
html = dict(old.get('html', {}))
for k in getattr(S, 'KEEP', []):
    html[k] = k
for pre, tr in S.HTML.items():
    html[pre] = tr
    if len(pre) >= 12:
        for m in universe:
            if m != pre and m.startswith(pre) and m not in S.HTML:
                html[m] = tr
js = dict(old.get('js', {}))
js.update(getattr(S, 'JS', {}))
json.dump({'html': html, 'js': js}, open(path, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(lang, 'voci html:', len(html), '| js:', len(js))
