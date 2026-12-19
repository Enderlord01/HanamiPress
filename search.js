/* Cerca: la lente nell'header sostituisce il ticker con un campo di ricerca.
   I prodotti vengono letti da /catalogo.html (unica lista da mantenere). */
(function () {
  'use strict';
  var trigger = document.getElementById('search-trigger');
  if (!trigger) return;

  var bar, input, results, products = null, loading = null;

  function norm(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  }

  function load() {
    if (products) return Promise.resolve(products);
    if (loading) return loading;
    loading = fetch(langHref('/catalogo.html')).then(function (r) { return r.text(); }).then(function (html) {
      var doc = new DOMParser().parseFromString(html, 'text/html');
      products = Array.prototype.map.call(doc.querySelectorAll('.product-card'), function (c) {
        var q = function (s) { var e = c.querySelector(s); return e ? e.textContent.trim() : ''; };
        var a = c.querySelector('.product-link');
        var img = c.querySelector('.img-default');
        return {
          name: q('.product-name'), tag: q('.product-tag'), author: q('.product-author'),
          price: q('.product-price'), href: a ? a.getAttribute('href') : '',
          img: img ? img.getAttribute('src') : ''
        };
      }).filter(function (p) { return p.name; });
      return products;
    }).catch(function () { loading = null; products = []; return products; });
    return loading;
  }

  function build() {
    bar = document.createElement('div');
    bar.className = 'search-bar';
    bar.setAttribute('role', 'search');
    bar.innerHTML =
      '<input type="search" class="search-input" placeholder="' + t('Cerca…') + '" aria-label="' + t('Cerca nel sito') + '" autocomplete="off" spellcheck="false">' +
      '<button type="button" class="search-close" aria-label="' + t('Chiudi ricerca') + '"><svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button>' +
      '<div class="search-results" hidden></div>';
    input = bar.querySelector('.search-input');
    results = bar.querySelector('.search-results');
    bar.querySelector('.search-close').addEventListener('click', close);
    input.addEventListener('input', render);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        var first = results.querySelector('a');
        if (first) location.href = first.getAttribute('href');
      }
    });
  }

  function render() {
    var q = norm(input.value).trim();
    results.innerHTML = '';
    if (!q) { results.hidden = true; return; }
    load().then(function (list) {
      if (norm(input.value).trim() !== q) return;
      var words = q.split(/\s+/);
      var found = list.filter(function (p) {
        var hay = norm(p.name + ' ' + p.author + ' ' + p.tag);
        return words.every(function (w) { return hay.indexOf(w) !== -1; });
      });
      results.innerHTML = '';
      if (!found.length) {
        var none = document.createElement('p');
        none.className = 'search-empty';
        none.textContent = t('Nessun risultato');
        results.appendChild(none);
      }
      found.forEach(function (p) {
        var a = document.createElement(p.href ? 'a' : 'div');
        a.className = 'search-item';
        if (p.href) a.href = p.href;
        var im = document.createElement('img');
        if (p.img) { im.src = p.img; } else { im.style.visibility = 'hidden'; }
        im.alt = ''; im.loading = 'lazy';
        var t = document.createElement('span');
        t.className = 'search-item-name'; t.textContent = p.name;
        var m = document.createElement('span');
        m.className = 'search-item-meta';
        m.textContent = [p.author, p.tag, p.price].filter(Boolean).join(' · ');
        var box = document.createElement('span');
        box.className = 'search-item-text';
        box.appendChild(t); box.appendChild(m);
        a.appendChild(im); a.appendChild(box);
        results.appendChild(a);
      });
      results.hidden = false;
    });
  }

  function open() {
    if (!bar) build();
    var header = document.querySelector('.site-header');
    header.parentNode.insertBefore(bar, header.nextSibling);
    bar.style.top = header.getBoundingClientRect().height + 'px';
    trigger.setAttribute('aria-expanded', 'true');
    load();
    input.focus();
  }

  function close() {
    if (!bar || !bar.parentNode) return;
    bar.parentNode.removeChild(bar);
    input.value = ''; results.hidden = true; results.innerHTML = '';
    trigger.setAttribute('aria-expanded', 'false');
    trigger.focus();
  }

  window.addEventListener('resize', function () {
    var header = document.querySelector('.site-header');
    if (bar && bar.parentNode && header) bar.style.top = header.getBoundingClientRect().height + 'px';
  });

  trigger.addEventListener('click', function () {
    if (bar && bar.parentNode) close(); else open();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && bar && bar.parentNode) close();
  });
})();
