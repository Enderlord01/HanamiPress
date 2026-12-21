#!/usr/bin/env python3
"""Genera le versioni tradotte del sito a partire dalle pagine italiane.

Uso (dalla cartella del sito):
    python3 tools/build_lang.py            # genera /en/ e i18n/en.js
    python3 tools/build_lang.py --check    # elenca i testi senza traduzione (non scrive niente)

Le pagine italiane restano la fonte: non si modificano le pagine in /en/ a mano.
I testi tradotti stanno in translations/<lingua>.json:
    "html": { "testo italiano": "english text", ... }   testi e attributi delle pagine
    "js":   { "testo italiano": "english text", ... }   messaggi scritti dai file .js
Un testo senza traduzione resta in italiano e viene segnalato. Per lasciare un testo
identico (nomi, marchi) basta una voce con lo stesso valore.
"""
import json, os, re, sys, glob
from bs4 import BeautifulSoup, NavigableString, Comment, Doctype, Declaration

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://hanamipress.xyz'
LANGS = ['en', 'fr']
SKIP_DIRS = {'tools', 'test0626', 'img', 'translations', 'i18n', 'node_modules'} | set(LANGS)
ASSET_EXT = re.compile(r'\.(css|js|png|jpe?g|gif|webp|svg|ico|webm|mp4|woff2?|json|txt|xml)$', re.I)
TEXT_ATTRS = ('title', 'aria-label', 'alt', 'placeholder')
META_NAMES = {'description', 'og:title', 'og:description', 'twitter:title', 'twitter:description'}
MONTHS = {
    'en': {'gennaio': 'January', 'febbraio': 'February', 'marzo': 'March', 'aprile': 'April', 'maggio': 'May',
           'giugno': 'June', 'luglio': 'July', 'agosto': 'August', 'settembre': 'September',
           'ottobre': 'October', 'novembre': 'November', 'dicembre': 'December'},
    'fr': {'gennaio': 'janvier', 'febbraio': 'février', 'marzo': 'mars', 'aprile': 'avril', 'maggio': 'mai',
           'giugno': 'juin', 'luglio': 'juillet', 'agosto': 'août', 'settembre': 'septembre',
           'ottobre': 'octobre', 'novembre': 'novembre', 'dicembre': 'décembre'},
}


# Regole per i testi che seguono sempre lo stesso schema (descrizioni delle foto, titoli delle pagine)
RULES = {'en': [
    (r'^(.+) — foto (\d+)$', r'\1 — photo \2'),
    (r'^(.+) — fronte$', r'\1 — front'),
    (r'^(.+) — retro$', r'\1 — back'),
    (r'^(.+) — interni( \d+)?$', r'\1 — inside pages\2'),
    (r'^(.+) di (.+) — Hanami Press$', r'\1 by \2 — Hanami Press'),
    (r'^Instagram di (.+?)\.?$', r'Instagram of \1'),
], 'fr': [
    (r'^(.+) — foto (\d+)$', r'\1 — photo \2'),
    (r'^(.+) — fronte$', r'\1 — recto'),
    (r'^(.+) — retro$', r'\1 — verso'),
    (r'^(.+) — interni( \d+)?$', r'\1 — pages intérieures\2'),
    (r'^(.+) di (.+) — Hanami Press$', r'\1 de \2 — Hanami Press'),
    (r'^Instagram di (.+?)\.?$', r'Instagram de \1'),
]}


def collapse(s):
    return re.sub(r'\s+', ' ', s).strip()


def has_letters(s):
    return re.search(r'[A-Za-zÀ-ÿ]', s) is not None


def date_auto(s, lang):
    """'20 Dicembre 2026' -> '20 December 2026' (solo se contiene un mese)."""
    months = MONTHS.get(lang)
    if not months:
        return None
    low = s.lower()
    if not any(m in low for m in months):
        return None
    if re.search(r'[a-z]{4,}', re.sub('|'.join(months), '', low)):
        return None  # c'e' altro testo oltre alla data
    return re.sub('|'.join(months), lambda m: months[m.group(0).lower()], s, flags=re.I)


def page_sources():
    out = []
    for dirpath, dirs, files in os.walk(ROOT):
        rel = os.path.relpath(dirpath, ROOT)
        top = rel.split(os.sep)[0]
        if rel != '.' and (top in SKIP_DIRS or top.startswith('.')):
            dirs[:] = []
            continue
        for f in files:
            if f.endswith('.html'):
                out.append(os.path.normpath(os.path.join(rel, f)))
    return sorted(out)


def url_path(src):
    """index.html -> '/', catalogo.html -> '/catalogo.html'"""
    p = '/' + src.replace(os.sep, '/')
    return '/' if p == '/index.html' else p


def lang_path(src, lang):
    return '/' + lang + url_path(src) if url_path(src) != '/' else '/' + lang + '/'


def fix_url(u, lang, src):
    if not u or u.startswith(('#', 'mailto:', 'tel:', 'http:', 'https:', '//', 'data:', 'javascript:')):
        return u
    m = re.match(r'([^?#]*)(.*)', u)
    path, rest = m.group(1), m.group(2)
    if not path.startswith('/'):  # relativo: lo rendo assoluto dalla radice
        base = os.path.dirname(src)
        path = '/' + os.path.normpath(os.path.join(base, path)).replace(os.sep, '/')
    if path == '/' or path == '/index.html':
        return '/' + lang + '/' + rest
    if path.endswith('.html'):
        return '/' + lang + path + rest
    return path + rest


class Translator:
    def __init__(self, lang, table):
        self.lang, self.t, self.missing = lang, table, {}
        self.src = ''

    def lookup(self, key):
        if key in self.t:
            return self.t[key]
        for pat, rep in RULES.get(self.lang, []):
            m = re.match(pat, key)
            if m:
                return re.sub(pat, rep, key)
        d = date_auto(key, self.lang)
        if d:
            return d
        return None

    def note_missing(self, key):
        if has_letters(key):
            self.missing.setdefault(key, set()).add(self.src)

    def apply(self, soup):
        # 1) elementi con testo misto (testo + tag in linea) tradotti come un blocco
        done = set()
        for el in soup.find_all(True):
            if el.name in ('script', 'style', 'svg') or id(el) in done:
                continue
            if any(id(p) in done for p in el.parents):
                continue
            kids = [c for c in el.children if not isinstance(c, Comment)]
            has_text = any(isinstance(c, NavigableString) and c.strip() for c in kids)
            has_tag = any(getattr(c, 'name', None) for c in kids)
            if has_text and has_tag:
                key = collapse(el.decode_contents())
                tr = self.t.get(key)
                if tr is not None:
                    el.clear()
                    frag = BeautifulSoup(tr, 'html.parser')
                    for c in list(frag.contents):
                        el.append(c)
                    done.add(id(el))
                    for d in el.find_all(True):
                        done.add(id(d))
        # 2) testi singoli
        for node in list(soup.find_all(string=True)):
            if isinstance(node, (Comment, Doctype, Declaration)) or node.parent.name in ('script', 'style'):
                continue
            if any(id(p) in done for p in [node.parent, *node.parent.parents]):
                continue
            raw = str(node)
            key = collapse(raw)
            if not key or not has_letters(key):
                continue
            tr = self.lookup(key)
            # plurale nel ticker e nei link; i tag delle card restano "Zine" (un solo pezzo)
            if key == 'Zine' and (node.parent.name == 'a' or node.find_parent(class_=['ticker-track', 'products-header'])):
                tr = 'Zines'
            if tr is None:
                self.note_missing(key)
                continue
            lead = raw[:len(raw) - len(raw.lstrip())]
            trail = raw[len(raw.rstrip()):]
            node.replace_with(NavigableString(lead + tr + trail))
        # 3) attributi
        for el in soup.find_all(True):
            for a in TEXT_ATTRS:
                if el.has_attr(a):
                    self._attr(el, a)
            if el.name == 'meta' and (el.get('name') in META_NAMES or el.get('property') in META_NAMES) and el.has_attr('content'):
                self._attr(el, 'content')

    def _attr(self, el, a):
        key = collapse(el[a])
        if not key or not has_letters(key):
            return
        tr = self.lookup(key)
        if tr is None:
            self.note_missing(key)
        else:
            el[a] = tr


def add_head_links(soup, src, lang_here):
    """hreflang + canonical (idempotente)."""
    head = soup.head
    for t in head.find_all('link', rel=lambda r: r and ('alternate' in r or 'canonical' in r)):
        if t.get('hreflang') or 'canonical' in (t.get('rel') or []):
            t.decompose()
    urls = {'it': SITE + url_path(src)}
    for l in LANGS:
        urls[l] = SITE + lang_path(src, l)
    def link(**kw):
        tag = soup.new_tag('link', **kw)
        head.append(tag)
        head.append(NavigableString('\n'))
    link(rel='canonical', href=urls[lang_here])
    for l, u in urls.items():
        link(rel='alternate', hreflang=l, href=u)
    link(rel='alternate', hreflang='x-default', href=urls['it'])


def ensure_script(soup, src_url, first=False):
    head = soup.head
    if head.find('script', src=src_url):
        return
    tag = soup.new_tag('script', src=src_url)
    if first:
        cs = head.find('meta', charset=True)
        if cs is not None:
            cs.insert_after(tag)
        else:
            head.insert(0, tag)
    else:
        head.append(tag)
        head.append(NavigableString('\n'))


def load_table(lang):
    p = os.path.join(ROOT, 'translations', lang + '.json')
    return json.load(open(p, encoding='utf-8')) if os.path.exists(p) else {'html': {}, 'js': {}}


def write_js(lang, table):
    os.makedirs(os.path.join(ROOT, 'i18n'), exist_ok=True)
    body = json.dumps(table.get('js', {}), ensure_ascii=False, indent=1)
    open(os.path.join(ROOT, 'i18n', lang + '.js'), 'w', encoding='utf-8').write(
        '/* Generato da tools/build_lang.py: non modificare a mano */\nwindow.HANAMI_T = ' + body + ';\n')


def main():
    check = '--check' in sys.argv
    sources = page_sources()
    for lang in LANGS:
        all_missing = {}
        table = load_table(lang)
        for src in sources:
            html = open(os.path.join(ROOT, src), encoding='utf-8').read()
            soup = BeautifulSoup(html, 'html.parser')
            tr = Translator(lang, table.get('html', {}))
            tr.src = src
            tr.apply(soup)
            for k, v in tr.missing.items():
                all_missing.setdefault(k, set()).update(v)
            if check:
                continue
            for el in soup.find_all(True):
                for a in ('href', 'src', 'action'):
                    if el.has_attr(a):
                        el[a] = fix_url(el[a], lang, src)
            soup.html['lang'] = lang
            add_head_links(soup, src, lang)
            ensure_script(soup, '/i18n/%s.js' % lang, first=True)
            ensure_script(soup, '/lang.js')
            out = os.path.join(ROOT, lang, src)
            os.makedirs(os.path.dirname(out), exist_ok=True)
            open(out, 'w', encoding='utf-8').write(soup.decode(formatter='minimal'))
        if not check:
            write_js(lang, table)
        miss = {k: sorted(v) for k, v in sorted(all_missing.items())}
        json.dump(miss, open(os.path.join(ROOT, 'translations', 'missing-%s.json' % lang), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        print(lang, '| pagine:', len(sources), '| testi senza traduzione:', len(miss))
    if not check:
        # pagine italiane: aggiungo solo hreflang e lang.js, senza toccare il resto del file
        for src in sources:
            p = os.path.join(ROOT, src)
            html = open(p, encoding='utf-8').read()
            add = ''
            if 'hreflang=' not in html:
                urls = {'it': SITE + url_path(src)}
                for l in LANGS:
                    urls[l] = SITE + lang_path(src, l)
                add += '  <link rel="canonical" href="%s">\n' % urls['it']
                for l, u in urls.items():
                    add += '  <link rel="alternate" hreflang="%s" href="%s">\n' % (l, u)
                add += '  <link rel="alternate" hreflang="x-default" href="%s">\n' % urls['it']
            else:
                for l in LANGS:
                    if 'hreflang="%s"' % l not in html:
                        line = '  <link rel="alternate" hreflang="%s" href="%s">\n' % (l, SITE + lang_path(src, l))
                        html = html.replace('  <link rel="alternate" hreflang="x-default"', line + '  <link rel="alternate" hreflang="x-default"', 1)
                        open(p, 'w', encoding='utf-8').write(html)
            if '/lang.js' not in html:
                add += '  <script src="/lang.js"></script>\n'
            if add:
                html = html.replace('</head>', add + '</head>', 1)
                open(p, 'w', encoding='utf-8').write(html)


if __name__ == '__main__':
    main()
