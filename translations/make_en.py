"""Rigenera translations/en.json da _en_source.py (completa le chiavi abbreviate con i testi italiani presenti nel sito)."""
import json, sys, os
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, here)
import _en_source as S
old = json.load(open(os.path.join(here, 'en.json'), encoding='utf-8')) if os.path.exists(os.path.join(here, 'en.json')) else {'html': {}, 'js': {}}
missing = json.load(open(os.path.join(here, 'missing-en.json'), encoding='utf-8')) if os.path.exists(os.path.join(here, 'missing-en.json')) else {}
html = dict(old.get('html', {}))
for k in S.KEEP:
    html[k] = k
for pre, tr in S.HTML.items():
    html[pre] = tr
    if len(pre) >= 12:
        for m in missing:
            if m != pre and m.startswith(pre) and m not in S.HTML:
                html[m] = tr
js = dict(old.get('js', {}))
js.update(getattr(S, 'JS', {}))
json.dump({'html': html, 'js': js}, open(os.path.join(here, 'en.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('voci html:', len(html), '| js:', len(js))
