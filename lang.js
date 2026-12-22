/* Lingue del sito: italiano (/) e inglese (/en/).
   - t(testo)        traduce i testi scritti dai file .js (dizionario in /i18n/<lingua>.js)
   - tDate(data)     traduce i mesi nelle date
   - langHref(path)  porta un link interno nella lingua della pagina
   - banner "vuoi vedere il sito in ..." in base alla lingua del browser (solo la prima volta)
   - link per cambiare lingua nel footer
   Le pagine inglesi sono generate da tools/build_lang.py. */
(function () {
  'use strict';
  var KEY = 'hanami_lang';
  var LANGS = { it: 'Italiano', en: 'English', fr: 'Français' };
  var here = (document.documentElement.lang || 'it').toLowerCase();

  window.HANAMI_LANG = here;
  window.t = function (s) {
    var d = window.HANAMI_T;
    return (d && Object.prototype.hasOwnProperty.call(d, s)) ? d[s] : s;
  };

  var MONTHS_EN = { gennaio: 'January', febbraio: 'February', marzo: 'March', aprile: 'April', maggio: 'May', giugno: 'June',
    luglio: 'July', agosto: 'August', settembre: 'September', ottobre: 'October', novembre: 'November', dicembre: 'December' };
  var MONTHS_FR = { gennaio: 'janvier', febbraio: 'février', marzo: 'mars', aprile: 'avril', maggio: 'mai', giugno: 'juin',
    luglio: 'juillet', agosto: 'août', settembre: 'septembre', ottobre: 'octobre', novembre: 'novembre', dicembre: 'décembre' };
  window.tDate = function (s) {
    var months = here === 'en' ? MONTHS_EN : here === 'fr' ? MONTHS_FR : null;
    if (!months) return s;
    return String(s).replace(/[A-Za-zÀ-ÿ]+/g, function (w) { return months[w.toLowerCase()] || w; });
  };

  function prefix(lang) { return lang === 'it' ? '' : '/' + lang; }
  // link interno (/catalogo.html, /prodotti/x.html, /) nella lingua della pagina
  window.langHref = function (path) {
    if (here === 'it') return path;
    if (path === '/' || path === '/index.html') return '/' + here + '/';
    return /\.html($|[?#])/.test(path) ? '/' + here + path : path;
  };

  // stessa pagina nell'altra lingua
  function urlFor(lang) {
    var p = location.pathname;
    var m = p.match(/^\/(en|fr)(\/.*)?$/);
    var base = m ? (m[2] || '/') : p;          // percorso senza prefisso lingua
    if (base === '/index.html') base = '/';
    var out = lang === 'it' ? base : '/' + lang + (base === '/' ? '/' : base);
    return out + location.search + location.hash;
  }

  function getPref() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function setPref(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }

  // lingua del browser: italiano -> it, francese -> fr, tutto il resto -> en
  function browserLang() {
    var l = ((navigator.languages && navigator.languages[0]) || navigator.language || 'it').toLowerCase();
    return l.indexOf('it') === 0 ? 'it' : l.indexOf('fr') === 0 ? 'fr' : 'en';
  }

  // scelta gia' fatta in passato: se la pagina e' nell'altra lingua, ci si porta nella lingua scelta
  var pref = getPref();
  if (pref && LANGS[pref] && pref !== here && !/[?&]nolang/.test(location.search)) {
    location.replace(urlFor(pref));
    return;
  }

  // nel footer: pulsanti IT / EN / FR (accanto al tema nelle home)
  function footerLink() {
    if (document.querySelector('.lang-switch')) return;
    var box = document.createElement('div');
    box.className = 'lang-switch';
    box.setAttribute('role', 'group');
    Object.keys(LANGS).forEach(function (code) {
      var a = document.createElement('a');
      a.className = 'lang-btn';
      a.href = urlFor(code);
      a.textContent = code.toUpperCase();
      a.title = LANGS[code];
      a.setAttribute('hreflang', code);
      a.setAttribute('lang', code);
      if (code === here) a.setAttribute('aria-current', 'true');
      a.addEventListener('click', function () { setPref(code); });
      box.appendChild(a);
    });
    var theme = document.getElementById('theme-trigger');
    var legal = document.querySelector('.footer-legal');
    if (theme && theme.parentNode) theme.parentNode.insertBefore(box, theme.nextSibling);
    else if (legal) legal.appendChild(box);
  }

  var TEXT = {
    en: { q: 'Would you like to view the site in English?', yes: 'Yes, English', no: 'No, thanks' },
    it: { q: 'Vuoi vedere il sito in italiano?', yes: 'Sì, italiano', no: 'No, grazie' },
    fr: { q: 'Souhaitez-vous voir le site en français ?', yes: 'Oui, en français', no: 'Non, merci' }
  };

  function showBanner() {
    if (getPref() || document.getElementById('lang-banner')) return;
    var want = browserLang();
    if (want === here) return;               // la pagina e' gia' nella lingua del browser
    var tx = TEXT[want];
    var b = document.createElement('div');
    b.id = 'lang-banner';
    b.className = 'cookie-banner lang-banner';
    b.setAttribute('role', 'dialog');
    b.setAttribute('aria-label', 'Language');
    b.setAttribute('lang', want);
    b.innerHTML = '<p class="cookie-banner-text"></p>' +
      '<div class="cookie-banner-actions">' +
      '<button type="button" class="cookie-banner-btn cookie-banner-btn--outline" data-no></button>' +
      '<button type="button" class="cookie-banner-btn cookie-banner-btn--filled" data-yes></button></div>';
    b.querySelector('p').textContent = tx.q;
    b.querySelector('[data-no]').textContent = tx.no;
    b.querySelector('[data-yes]').textContent = tx.yes;
    b.querySelector('[data-no]').addEventListener('click', function () {
      setPref(here); b.classList.remove('is-visible');
      setTimeout(function () { b.remove(); }, 350);
    });
    b.querySelector('[data-yes]').addEventListener('click', function () {
      setPref(want); location.href = urlFor(want);
    });
    document.body.appendChild(b);
    requestAnimationFrame(function () { b.classList.add('is-visible'); });
  }

  document.addEventListener('DOMContentLoaded', function () {
    setTimeout(footerLink, 0);
    // prima il banner dei cookie, poi quello della lingua
    var consent = null;
    try { consent = localStorage.getItem('hanami_cookie_consent_v2'); } catch (e) {}
    if (consent) showBanner();
    else document.addEventListener('hanami:consent', function () { setTimeout(showBanner, 400); }, { once: true });
  });
})();
