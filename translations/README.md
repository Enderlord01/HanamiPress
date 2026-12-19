# Traduzioni

Le pagine italiane (`*.html`, `prodotti/*.html`) sono la **fonte**. Le pagine inglesi in `en/` e `i18n/en.js` sono **generate**: non modificarle a mano.

Dopo ogni modifica alle pagine italiane (o ai testi dei file .js):

    python3 tools/build_lang.py --check   # elenca in translations/missing-en.json i testi senza traduzione
    # aggiungi le traduzioni in translations/_en_source.py e _fr_source.py  (HTML = testi delle pagine, JS = testi dei file .js)
    python3 translations/make_lang.py en   # aggiorna translations/en.json (idem: fr)
    python3 tools/build_lang.py           # rigenera en/ e i18n/en.js

Un testo senza traduzione resta in italiano nella pagina inglese. Nomi propri e titoli (`KEEP`) restano uguali.
Per aggiungere una lingua: aggiungi il codice in `LANGS` di `tools/build_lang.py`, crea `translations/<lingua>.json`
aggiungi `_<lingua>_source.py`, e aggiorna `lang.js` (nomi delle lingue, testi del banner, mesi) e il checkout (LOCALES).
